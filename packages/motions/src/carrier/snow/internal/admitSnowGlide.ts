import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../../law/internal/HumanBound";

/*
 * Admit the selected alpine edge transfer before planning the
 * glide. An edge transfer occurs strictly inside the glide, counters by at most
 * 35 degrees, and switches to the opposite cant. Each edge stays within 45
 * degrees, and each pivot coordinate stays within one metre of the foot
 * origin.
 * Parameter duration: The authored glide duration in seconds.
 * Parameter transfer: The requested edge transfer, if present.
 * When an edge transfer
 * lies outside its allowed range.
 */
export function admitSnowGlide(
  duration: number,
  transfer: IAutoMovieMotionHumanSurface.ISkiEdgeTransfer,
): void {
  HumanBound.within("edgeTransfer.at", transfer.at, 0, duration, "s", "both");
  HumanBound.within("edgeTransfer.counter", transfer.counter, 0, 35, "deg");
  for (const [name, edge] of [
    ["first", transfer.first],
    ["next", transfer.next],
  ] as const) {
    HumanBound.within(
      `edgeTransfer.${name}.degrees`,
      edge.degrees,
      -45,
      45,
      "deg",
    );
    for (const side of SIDES) {
      const pivot: IAutoMovieVector3 = edge.pivots[side];
      HumanBound.within(
        `edgeTransfer.${name}.pivots.${side}.x`,
        pivot.x,
        -1,
        1,
        "m",
      );
      HumanBound.within(
        `edgeTransfer.${name}.pivots.${side}.y`,
        pivot.y,
        -1,
        1,
        "m",
      );
      HumanBound.within(
        `edgeTransfer.${name}.pivots.${side}.z`,
        pivot.z,
        -1,
        1,
        "m",
      );
    }
  }
  if (transfer.first.degrees * transfer.next.degrees >= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "edgeTransfer.next.degrees",
      value: transfer.next.degrees,
      feasible: null,
      reason: "the new ski edges must have the opposite sign",
      fix: "select the other pair of ski edges with the opposite cant",
    });
}

/*
 * The tagged technique of a snow glide, read where the selected snow law
 * plans. Untagged glides predate the tag; the type gives each technique the
 * other's parameters as `never`, so its own parameter tells them apart.
 */
export function normalizeSnowGlide(
  input: IAutoMovieMotionHumanSurface.ISnowGlideParams,
): IAutoMovieMotionHumanSurface.SnowGlide {
  if (input.type !== undefined) return input;
  if (input.edgeTransfer !== undefined) return { ...input, type: "alpine" };
  if (input.nordic !== undefined) return { ...input, type: "nordic" };
  return { ...input, type: "plain" };
}

/*
 * Both feet checked against each set of ski edges.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
