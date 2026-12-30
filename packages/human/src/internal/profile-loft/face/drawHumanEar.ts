import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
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
import { sketchHumanConcha } from "./sketchHumanConcha";
import { traceHumanEar } from "./traceHumanEar";

/** Finest cell as shares of the plate breadth and helix width (0.8 mm on the reference ear), bounded so small and large ears stay resolved without excess triangles. */
const DETAIL_WIDE: number = 0.8 / 34.6;
const DETAIL_HELIX: number = 0.8 / 3.1;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.6, 1.0];
/**
 * Draw the left pinna and its cutters in one plate frame. Trace the
 * measured bowl once for the conchal cut and the skull clearance.
 *
 * @param supplied A factory provides a complete profile for each section, including the attached margin.
 */
export function drawHumanEar(
  ear: IHumanEar,
  knots: number = 0,
  report?: (note: IAutoMovieConstructionDiagnostic) => void,
  supplied: boolean = false,
  form: IHumanEarForm = HUMAN_EAR_FORM,
  half: number = ear.wide / 2,
): Readonly<Record<"ear" | "earHollow" | "helix" | "helixGroove" | "conchaBack" | "concha" | "earCanal", IHumanSkinSketch>> {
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
    const out: AutoMovieVector3Tuple = V.unit([edge[0] - back, edge[1] - up, 0]) ?? [1, 0, 0];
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
    end = V.add(end, V.scale(trace.section.at(-1)!, weight));
    if (report && ear.requestedEdge) {
      const [x, y] = ear.requestedEdge(turn);
      const delta = V.norm([trace.edge[0] - x, trace.edge[1] - y, 0]);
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
  if (report) {
    const area = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, c: AutoMovieVector3Tuple): number =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const folded = traced.findIndex(({ edge, rim }, k) => {
      const next = traced[(k + 1) % traced.length]!;
      return area(edge, next.edge, rim) <= 0 || area(rim, next.edge, next.rim) <= 0;
    });
    if (folded >= 0) report({
      node: "ear", contract: "the strip between the concha and the helix stays oriented",
      detail: `The conchal rim and outer edge fold between turns ${turns[folded]} and ${turns[(folded + 1) % turns.length]}. The measurements are retained.`,
    });
  }
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(
      DETAIL_BOUNDS[1],
      Math.min(DETAIL_WIDE * ear.wide, DETAIL_HELIX * ear.helix),
    ),
  );
  const { ear: shell, concha } = sketchHumanConcha(ear, traced, middle, end, detail);
  return {
    ear: { ...shell, half },
    earHollow: drawHumanEarHollow(ear, traced, weights),
    concha,
    ...drawHumanEarRelief(ear, turns, traced, detail, form, middle, HUMAN_SKIN_JOINS.earCut.share * half),
  };
}

/** Points of a sketch round the ear. */
const POINTS: number = 72;
