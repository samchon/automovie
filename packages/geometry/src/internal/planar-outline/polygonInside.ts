import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { placeInRing } from "./placeInRing";
import { pointOnSegment } from "./pointOnSegment";
import { segmentsMeet } from "./segmentsMeet";

export function polygonInside(
  inner: readonly IAutoMovieVector2[],
  outer: readonly IAutoMovieVector2[],
): boolean {
  const rounding: number = planarRounding([...inner, ...outer], "x", "y");
  if (
    inner.some(
      (point: IAutoMovieVector2): boolean =>
        placeInRing(point, outer, rounding) < 0,
    )
  )
    return false;
  for (let index: number = 0; index < inner.length; ++index) {
    const from: IAutoMovieVector2 = inner[index]!;
    const to: IAutoMovieVector2 = inner[(index + 1) % inner.length]!;
    const axis: "x" | "y" =
      Math.abs(to.x - from.x) >= Math.abs(to.y - from.y) ? "x" : "y";
    const delta: number = to[axis] - from[axis];
    const contacts: number[] = [0, 1];
    for (let other: number = 0; other < outer.length; ++other) {
      if (
        segmentsMeet(
          from,
          to,
          outer[other]!,
          outer[(other + 1) % outer.length]!,
          rounding,
        ) === "cross"
      )
        return false;
      const point: IAutoMovieVector2 = outer[other]!;
      if (delta !== 0 && pointOnSegment(point, from, to, rounding)) {
        const parameter: number = (point[axis] - from[axis]) / delta;
        if (parameter > 0 && parameter < 1) contacts.push(parameter);
      }
    }
    contacts.sort((left: number, right: number): number => left - right);
    for (let contact: number = 1; contact < contacts.length; ++contact) {
      if (contacts[contact] === contacts[contact - 1]) continue;
      const parameter: number =
        (contacts[contact]! + contacts[contact - 1]!) / 2;
      if (
        placeInRing(
          {
            x: from.x + parameter * (to.x - from.x),
            y: from.y + parameter * (to.y - from.y),
          },
          outer,
          rounding,
        ) < 0
      )
        return false;
    }
  }
  return true;
}
