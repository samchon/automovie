import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";
import { drawHumanEarHollow } from "./drawHumanEarHollow";
import { traceHumanEar } from "./traceHumanEar";

/** Finest cell as shares of the plate breadth and helix width (0.8 mm on the reference ear), bounded so small and large ears stay resolved without excess triangles. */
const DETAIL_WIDE: number = 0.8 / 34.6;
const DETAIL_HELIX: number = 0.8 / 3.1;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.6, 1.0];
/**
 * Draw the left ear in sketches round the middle of its concha. They widen over
 * the floor, rise along the wall, run over the antihelix and the scapha, turn
 * round the helix and come back behind the auricle and the concha into the
 * head. So the whole ear is one skin.
 */
export function drawHumanEar(
  ear: IHumanEar,
  knots: number = 0,
  report?: (note: IAutoMovieConstructionDiagnostic) => void,
): Readonly<Record<"ear" | "earHollow", AutoMovieGeometryLoftAssembly.ISketch>> {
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
  const [back, up] = ear.middle;
  const atMiddle: number = ear.head(back, up);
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
    );
    if (ear.requestedEdge) {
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
  const columns: readonly (readonly AutoMovieVector3Tuple[])[] = traced.map(
    ({ section }) => section,
  );
  // The middle keeps under the rims as the ring round it does. Without that it would stand over the ring as a tip.
  const middle: number = traced.reduce((sum, { middleHeight }) => sum + middleHeight, 0) /
    traced.length;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(
      DETAIL_BOUNDS[1],
      Math.min(DETAIL_WIDE * ear.wide, DETAIL_HELIX * ear.helix),
    ),
  );
  return {
    ear: {
      detail,
      rows: columns[0]!.map((_, k) =>
        columns.map((column) => ear.place(column[k]!)),
      ),
      start: ear.place([back, up, middle]),
      end: ear.place(
        V.scale(
          columns.reduce(
            (sum, column) => V.add(sum, column.at(-1)!),
            [0, 0, 0] as AutoMovieVector3Tuple,
          ),
          1 / columns.length,
        ),
      ),
    },
    earHollow: drawHumanEarHollow(ear, traced),
  };
}

/** Points of a sketch round the ear. */
const POINTS: number = 72;
