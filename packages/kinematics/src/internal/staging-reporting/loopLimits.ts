import type {
  IAutoMovieDirection,
  IAutoMovieDirections,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { sourceMeasure } from "../motion-measuring/sourceMeasure";
import { sourceOpen } from "../motion-measuring/sourceOpen";
import type { IAskedLimit } from "./IAskedLimit";
import type { ISourceQuestion } from "./ISourceQuestion";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";

const DIRECTIONS: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];

/** The directions that two frames of one rig keep between them. One that is not stated is held at 0. */
export function loopLimits(
  context: IMeasureContext,
  number: number,
  part: string,
  { a, b, hold }: IAutoMovieResolvedRig.ILoop,
): readonly IAskedLimit[] {
  const { angle, distance } = context.staging.staging.tolerance;
  const frame = (
    { link, transform }: IAutoMovieResolvedRig.IFixed,
  ): IAutoMovieResolvedFrameFixed => ({
    type: "fixed",
    body: number,
    link,
    site: -1,
    transform,
  });
  return DIRECTIONS.flatMap((direction) => {
    const stated: IAutoMovieDirection | undefined = hold[direction];
    if (stated?.type === "open") return [];
    const reader: IMeasureReader = { type: "direction", from: frame(a), to: frame(b), direction, surfaces: -1 };
    const [unit, own] = direction.startsWith("turn") ? (["deg", angle] as const) : (["m", distance] as const);
    const [least, most]: readonly [number, number] | readonly [null, null] = readBounds(stated);
    const ask = (
      interval: Parameters<IAskedLimit["ask"]>[0],
    ): readonly ISourceQuestion[] => {
      // A rig has no clock, so a value that needs one has no answer here.
      if (least === null || most === null)
        return [askWithin(sourceOpen(unit, `number of ${direction} of ${part}`), 0, 0, own)];
      const asked: ISourceQuestion = askWithin(sourceOpen(unit, direction), least, most, own);
      const source: IMeasureSource = sourceMeasure(context, reader, interval, asked.question, asked.resolution)!;
      return [{ ...asked, source }];
    };
    const limit: number = [least, most].find((one) => one !== null && Math.abs(one) < Infinity) ?? 0;
    return [{ ...askLimit(part, "hold", limit, unit, ask), direction }];
  });
}

function readBounds(
  stated: IAutoMovieDirection | undefined,
): readonly [number, number] | readonly [null, null] {
  if (stated === undefined) return [0, 0];
  if (stated.type === "held")
    return typeof stated.value === "number" ? [stated.value, stated.value] : [null, null];
  if (stated.type !== "bounded") return [null, null];
  const [least, most] = [stated.least ?? -Infinity, stated.most ?? Infinity];
  return typeof least === "number" && typeof most === "number"
    ? [least, most]
    : [null, null];
}
