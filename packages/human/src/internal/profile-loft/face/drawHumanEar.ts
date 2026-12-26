import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";
import { drawHumanEarHollow } from "./drawHumanEarHollow";
import { traceHumanEar } from "./traceHumanEar";

/** Finest cell as shares of the plate breadth and helix width (0.8 mm on the reference ear), bounded so small and large ears stay resolved without excess triangles. */
const DETAIL_WIDE: number = 0.8 / 34.6;
const DETAIL_HELIX: number = 0.8 / 3.1;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [0.6, 1.0];
/** Points of a sketch round the ear. */
const POINTS: number = 72;

/**
 * Draw the left ear in sketches round the middle of its concha. They widen over
 * the floor, rise along the wall, run over the antihelix and the scapha, turn
 * round the helix and come back behind the auricle and the concha into the
 * head. So the whole ear is one skin.
 */
export function drawHumanEar(ear: IHumanEar): Readonly<Record<"ear" | "earHollow", AutoMovieGeometryLoftAssembly.ISketch>> {
  const traced = Array.from({ length: POINTS }, (_, i) => traceHumanEar(ear, i / POINTS, POINTS));
  const columns: readonly (readonly AutoMovieVector3Tuple[])[] = traced.map(({ section }) => section);
  const [back, up] = ear.middle;
  // The middle keeps under the rims as the ring round it does. Without that it would stand over the ring as a tip.
  const middle: number = traced.reduce((sum, { middleHeight }) => sum + middleHeight, 0) / traced.length;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], Math.min(DETAIL_WIDE * ear.wide, DETAIL_HELIX * ear.helix)),
  );
  return {
    ear: {
      detail,
      rows: columns[0]!.map((_, k) => columns.map((column) => ear.place(column[k]!))),
      start: ear.place([back, up, middle]),
      end: ear.place(V.scale(columns.reduce((sum, column) => V.add(sum, column.at(-1)!), [0, 0, 0] as AutoMovieVector3Tuple), 1 / columns.length)),
    },
    earHollow: drawHumanEarHollow(ear, traced),
  };
}
