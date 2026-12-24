import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { delayedSecond } from "../frame-reading/delayedSecond";
import { findTrack } from "../frame-reading/findTrack";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameWay } from "./IFrameWay";
import type { IRateGround } from "./IRateGround";
import { aimedRates } from "./aimedRates";
import { betweenRates } from "./betweenRates";
import { curveRates } from "./curveRates";
import { firstLaid } from "./firstLaid";
import { frameWay } from "./frameWay";
import { massRates } from "./massRates";
import { projectedRates } from "./projectedRates";
import { shiftRates } from "./shiftRates";
import { wayRates } from "./wayRates";

/**
 * Bound any frame over an interval, or say what is missing.
 *
 * Frames that it is made of are bounded first. One that stays where it was does not move,
 * and how far away it is has no bound here. One with a delay moves as its frame did before. One of another movement and one on a loose part follow
 * their own curves.
 */
export function frameRates(
  ground: IRateGround,
  frame: IAutoMovieResolvedFrame,
): IFrameRates | string {
  const { staging, pieces, tracks, interval, common, from } = ground;
  if (frame.type === "loose")
    return track(frame, `The frame follows a loose part of ${staging.bodies[frame.body]!.id}, and where that leads it is not given.`);
  if (frame.type === "fixed") {
    const way: IFrameWay | string = frameWay(staging, pieces, frame, interval);
    return typeof way === "string"
      ? way
      : wayRates(staging, pieces, interval, way, common, from);
  }

  const { rule } = frame;
  if (rule.type === "mass") return massRates(ground, frame.bodies);
  if (rule.type === "held")
    return { place: Float64Array.of(Infinity, 0, 0, 0, 0), turn: Float64Array.of(1, 0, 0, 0, 0) };
  if (rule.type === "delayed") {
    const [start, end] = [interval.start, interval.end].map((second) =>
      delayedSecond(frame, second, "right", -Infinity, firstLaid(pieces)),
    );
    const before: IFrameRates | string = frameRates(
      {
        ...ground,
        relations: null,
        interval: { start: start!.second, end: end!.second },
      },
      frame.of[0]!,
    );
    // Until its bodies have moved for that long, it waits where they began.
    return typeof before === "string" || start!.second < end!.second
      ? before
      : { place: Float64Array.of(before.place[0]!, 0, 0, 0, 0), turn: Float64Array.of(1, 0, 0, 0, 0) };
  }
  if (rule.type === "base")
    return track(frame, "The frame belongs to another movement, and where it is there is not given.");
  if (rule.type === "offset" && rule.scatter !== undefined)
    return `The frame is found by the rule "${rule.type}", whose rates have no bound here.`;
  const inner: IFrameRates[] = [];
  for (const one of frame.of) {
    const rates: IFrameRates | string = frameRates(ground, one);
    if (typeof rates === "string") return rates;
    inner.push(rates);
  }
  if (rule.type === "between")
    return betweenRates(ground, frame, inner, rule.members.map((
    { weight },
  ): number => weight));
  if (rule.type === "projected")
    return projectedRates(ground, frame, inner[0]!, (
    one,
  ) => frameRates(ground, one));
  if (rule.type === "aimed")
    return aimedRates(ground, frame.of, [inner[0]!, inner[1]!], rule);
  const shift: IAutoMovieVector3 = {
    x: rule.shift?.x ?? 0,
    y: rule.shift?.y ?? 0,
    z: rule.shift?.z ?? 0,
  };
  const away: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryVector3.add(rule.by.position, shift),
  );
  return shiftRates(inner[0]!, Float64Array.of(away, 0, 0, 0, 0));

  /** Bound a frame by the curves that it has itself. */
  function track(
    own: AutoMovieKinematicsFrameReading.ITrack["frame"],
    missing: string,
  ): IFrameRates | string {
    const found: AutoMovieKinematicsFrameReading.ITrack | undefined = findTrack(
      tracks,
      own,
      interval,
    );
    if (found === undefined) return missing;
    return curveRates(found.place, found.attitude, from, interval) ??
      "The frame passes from one piece of its own curve into the next one inside the interval.";
  }
}
