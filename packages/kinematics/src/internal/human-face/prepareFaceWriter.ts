import {
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel as Channel,
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IFaceSource } from "./IFaceSource";
import type { IFaceWriter } from "./IFaceWriter";

/**
 * Bind one expression part to the film clock. The value is null when a cut
 * comes before the expression starts.
 *
 * Between two keys every channel runs on one minimum-jerk step, so a channel
 * never leaves the range of its keys. A cut multiplies the running curve by a
 * falling step as long as the part's own last ramp.
 */
export function prepareFaceWriter(
  source: IFaceSource.IExpression,
  interval: IAutoMovieMotionInterval,
): IAutoMovieResult<IFaceWriter | null, Registry.IRelative<string>, null> {
  const { row, index, part: { props } } = source;
  const { face, asymmetry, mask, priority: tier = "beat" } = props;
  const path: readonly (string | number)[] =
    [
      "performers",
      row.performer,
      "actions",
      row.action,
      "parts",
      index,
      "props",
    ];
  const stands: readonly IStand[] = face.type === "keys"
    ? face.keys
    : [
        { time: face.onset, target: face.target, weight: 0 },
        { time: face.hold, target: face.target, weight: 1 },
        { time: face.offset, target: face.target, weight: 1 },
        { time: face.end, target: face.target, weight: 0 },
      ];
  const seconds: number[] = [];
  for (const { time } of stands) {
    const second: number | undefined = row.instants.find(
      (item) => item.name === time,
    )?.filmSecond;
    if (second === undefined)
      return motionFailure("motion.face", "reference", time, "an instant of the enclosing action",
        `Action ${row.action} of ${row.performer} names no instant "${time}".`, [...path, "face"]);
    if (
      second < (seconds.at(-1) ??
      second) ||
      (face.type === "keys" &&
      second === seconds.at(-1))
    )
      return motionFailure("motion.face", "timing", time, "instants in time order",
        `The expression of ${row.action} reaches "${time}" before the instant it follows.`, [...path, "face"]);
    seconds.push(second);
  }

  const targets: Map<IAutoMovieExpressionRecipe, ReadonlyMap<Channel, number>> = new Map();
  for (const { target } of stands) {
    if (targets.has(target)) continue;
    const { weights, cycle } = Channels.flattenExpressionRecipe(target);
    if (cycle) return motionFailure("motion.face", "reference", cycle[0]!, "a recipe that does not build on itself",
      `The expression recipes ${cycle.join(" > ")} form a cycle.`, [...path, "face"]);
    targets.set(target, Channels.scaleFacialSides(weights, asymmetry));
  }
  const names: Set<Channel> = new Set();
  for (const weights of targets.values()) for (const channel of weights.keys())
    if (!mask || mask.includes(Channels.FACIAL_CHANNEL_LAYOUT[channel].region))
      names.add(channel);
  const channels: readonly Channel[] = [...names];

  // A ramp of no length keeps the shown end alone. The film's edge admits it.
  const keys: IKey[] = [];
  for (const [i, { target, weight }] of stands.entries()) {
    const second: number = seconds[i]!;
    if (second === keys.at(-1)?.second) {
      if (weight <= keys.at(-1)!.presence) continue;
      keys.pop();
    }
    const weights: ReadonlyMap<Channel, number> = targets.get(target)!;
    keys.push({
      second,
      presence: weight,
      weights: channels.map((channel) => weight * (weights.get(channel) ?? 0)),
    });
  }
  const first: IKey = keys[0]!;
  const last: IKey = keys.at(-1)!;
  if (keys.length < 2 || (first.presence > 0 &&
    first.second > interval.start) ||
      (last.presence > 0 && last.second < interval.end))
    return motionFailure("motion.face", "timing", row.action,
      "an expression that comes from nothing and goes to nothing inside the performance",
      `The expression of ${row.action} on ${row.performer} would step on or off the face.`, [...path, "face"]);

  const cut: number = row.interval.end;
  if (cut <= first.second && cut < interval.end)
    return { success: true, value: null };
  const released: boolean = cut < last.second && cut < interval.end;
  if (released && last.presence > 0)
    return motionFailure("motion.face", "timing", row.action, "a last ramp for the cut expression",
      `Action ${row.action} of ${row.performer} is cut while its expression stands to the end of the performance.`,
      [...path, "face"]);
  const ramp: number = last.second - keys[keys.length - 2]!.second;
  const stop: number = released
    ? cut
    : last.presence > 0
      ? Infinity
      : last.second;
  const end: number = released ? Math.min(last.second, cut + ramp) : stop;
  const { share } = Sampling.prepareMinimumJerk();

  function at(second: number): IFaceWriter.ISample | null {
    if (second < first.second || second > end) return null;
    let next: number = 1;
    while (next < keys.length && keys[next]!.second <= second) ++next;
    const kept: number = released ? 1 - share((second - cut) / ramp) : 1;
    const a: IKey = keys[next - 1]!;
    const b: IKey = keys[Math.min(next, keys.length - 1)]!;
    const u: number = a === b
      ? 0
      : share((second - a.second) / (b.second - a.second));
    return {
      presence: kept * (a.presence + (b.presence - a.presence) * u),
      weights: a.weights.map(
        (weight, i) => kept * (weight + (b.weights[i]! - weight) * u),
      ),
    };
  }
  return {
    success: true,
    value: {
      action: row.action,
      path,
      tier,
      channels,
      start: first.second,
      stop,
      end,
      at,
    },
  };
}

interface IStand {
  readonly time: string;
  readonly target: IAutoMovieExpressionRecipe;
  readonly weight: number;
}

interface IKey {
  readonly second: number;
  readonly presence: number;
  readonly weights: readonly number[];
}
