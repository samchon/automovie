import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_EAR_FORM } from "./HUMAN_EAR_FORM";
import type { IHumanEar } from "./IHumanEar";
import type { IHumanEarForm } from "./IHumanEarForm";
import { drawHumanEarHollow } from "./drawHumanEarHollow";
import { drawHumanEarRelief } from "./drawHumanEarRelief";
import { isSimpleHumanOutline } from "./isSimpleHumanOutline";
import { sketchHumanConcha } from "./sketchHumanConcha";
import { traceHumanEar } from "./traceHumanEar";

/** Finest cell as shares of the plate breadth and helix width (0.8 mm on the reference ear), bounded so small and large ears stay resolved without excess triangles. */
const DETAIL_WIDE: number = 0.8 / 34.6;
const DETAIL_HELIX: number = 0.8 / 3.1;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.6, 1.0];

type Plate = Readonly<Record<"ear" | "earHollow", IHumanSkinSketch>>;
type Parts = Plate & Readonly<Record<"helix" | "helixGroove" | "conchaBack" | "concha" | "earCanal", IHumanSkinSketch>>;

/** Trace the complete bowl for the head grid, including its floor. */
export function drawHumanEar(
  ear: IHumanEar,
  knots: number | undefined,
  report: ((note: IAutoMovieConstructionDiagnostic) => void) | undefined,
  supplied: boolean,
  form: IHumanEarForm | undefined,
  half: number,
  drawing: "plate",
): Plate;

/**
 * Draw the left pinna and its cutters in one plate frame. Trace the
 * measured bowl once for the conchal cut and the skull clearance.
 *
 * @param supplied A factory provides a complete profile for each section, including the attached margin.
 */
export function drawHumanEar(
  ear: IHumanEar,
  knots?: number,
  report?: (note: IAutoMovieConstructionDiagnostic) => void,
  supplied?: boolean,
  form?: IHumanEarForm,
  half?: number,
): Parts;
export function drawHumanEar(
  ear: IHumanEar,
  knots: number = 0,
  report?: (note: IAutoMovieConstructionDiagnostic) => void,
  supplied: boolean = false,
  form: IHumanEarForm = HUMAN_EAR_FORM,
  half: number = ear.wide / 2,
  drawing?: "plate",
): Plate | Parts {
  // Merge the two ordered rings once. A coincident ray belongs to both.
  const turns: number[] = [];
  let i: number = 0;
  let j: number = 0;
  while (i < POINTS || j < knots) {
    const sample: number = i / POINTS;
    const knot: number = j < knots ? j / knots : 1;
    turns.push(Math.min(sample, knot));
    if (sample <= knot) ++i;
    if (knot <= sample) ++j;
  }
  let missed: number = 0;
  let worst: number = 0;
  // Integrate the piecewise linear outline in turns. Adding a knot to
  // one straight span must not pull either pole towards that span.
  const weights: number[] = turns.map((_, k) => {
    const before: number = k === 0 ? turns.at(-1)! - 1 : turns[k - 1]!;
    const after: number = turns[k + 1] ?? 1;
    return (after - before) / 2;
  });
  const [back, up] = ear.middle;
  const atMiddle: number = ear.head(back, up);
  const centre = ear.middle[2] + ear.crus(back, up);
  let middle = 0;
  let end: AutoMovieVector3Tuple = [0, 0, 0];
  // The offset limit reads the back of each section from both neighbours.
  const rays = turns.map((turn) => {
    const edge: AutoMovieVector3Tuple = ear.edge(turn);
    const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([edge[0] - back, edge[1] - up, 0]) ?? [1, 0, 0];
    return { edge, out, at: ear.behind(turn) };
  });
  const traced = turns.map((turn, index) => {
    const trace = traceHumanEar(
      ear,
      turn,
      rays[index]!,
      [rays.at(index - 1)!, rays[(index + 1) % rays.length]!],
      atMiddle,
      centre,
      supplied,
    );
    const weight: number = weights[index]!;
    middle += weight * trace.middleHeight;
    end = AutoMovieGeometrySolidVector.add(end, AutoMovieGeometrySolidVector.scale(trace.section.at(-1)!, weight));
    if (report && ear.requestedEdge) {
      const [x, y] = ear.requestedEdge(turn);
      const delta = AutoMovieGeometrySolidVector.norm([trace.edge[0] - x, trace.edge[1] - y, 0]);
      if (delta > missed) {
        missed = delta;
        worst = turn;
      }
    }
    return trace;
  });
  if (missed > 0) report?.({
    node: "ear", contract: "outline outside the concha",
    detail: `Moved the outline outward by up to ${missed} mm at turn ${worst} to fit the helix.`,
  });
  // A measured lobule can translate the concha independently of the
  // helix. A positive radius along a single ray does not rule out a fold
  // between neighbouring rays. Test the strip in the plane of the plate,
  // before bending the ear onto the skull.
  if (report || supplied) {
    const area = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, c: AutoMovieVector3Tuple): number =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const folded = traced.findIndex(({ edge, rim }, k) => {
      const next = traced[(k + 1) % traced.length]!;
      return area(edge, next.edge, rim) <= 0 || area(rim, next.edge, next.rim) <= 0;
    });
    if (folded >= 0) {
      const detail: string = `The conchal rim and outer edge fold between turns ${turns[folded]} and ${turns[(folded + 1) % turns.length]}.`;
      if (supplied) throw new RangeError(detail);
      report?.({
        node: "ear", contract: "the strip between the concha and the helix stays oriented",
        detail: detail + " The measurements are retained.",
      });
    }
    if (supplied) {
      // Two complete revolutions can have positive local strip areas.
      // Check both closed outlines and the radial order about the bowl.
      for (const name of ["base", "rim", "edge"] as const) {
        const ring = traced.map((ray) => ray[name]);
        if (!isSimpleHumanOutline(ring.map(([x, y]) => [x, y])))
          throw new RangeError(`The ${name} outline crosses itself in the ear plate.`);
        if (name === "edge") continue;
        const reversed: number = ring.findIndex((point, k) =>
          area(ear.middle, point, ring[(k + 1) % ring.length]!) <= 0);
        if (reversed >= 0)
          throw new RangeError(`The ${name} outline reverses around the bowl at turn ${turns[reversed]}.`);
      }
      if (!traced.some(({ root }) => root > 0))
        throw new RangeError("The outer edge has no attachment to the head.");
    }
  }
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(
      DETAIL_BOUNDS[1],
      Math.min(DETAIL_WIDE * ear.wide, DETAIL_HELIX * ear.helix),
    ),
  );
  const earHollow = drawHumanEarHollow(ear, traced, weights);
  if (drawing === "plate") return {
    ear: {
      detail, half,
      rows: traced[0]!.section.map((_, k) => traced.map(({ section }) => ear.place(section[k]!))),
      start: ear.place([back, up, middle]),
      end: ear.place(end),
    },
    earHollow,
  };
  const { ear: shell, concha } = sketchHumanConcha(ear, traced, middle, end, detail);
  return {
    ear: { ...shell, half },
    earHollow,
    concha,
    ...drawHumanEarRelief(ear, turns, traced, detail, form, middle, HUMAN_SKIN_JOINS.earCut.share * half, (detail) => {
      if (supplied) throw new RangeError(detail);
      report?.({ node: "earCanal", contract: "the conchal floor surrounds the meatus", detail });
    }),
  };
}

/** Points of a sketch round the ear. */
const POINTS: number = 72;
