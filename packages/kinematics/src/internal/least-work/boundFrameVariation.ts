import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IFrameRates } from "./IFrameRates";
import type { IFrameWay } from "./IFrameWay";
import type { IRateGround } from "./IRateGround";
import { frameLeaves } from "./frameLeaves";
import { frameRates } from "./frameRates";
import { frameWay } from "./frameWay";
import { refuseLeastWork } from "./refuseLeastWork";
import { sharedLinks } from "./sharedLinks";
import { viewOrigin } from "./viewOrigin";
import { viewRates } from "./viewRates";

/**
 * Carry the bounds of the coordinates outward along both ways to the frames, from the
 * last link that they share.
 */
export function boundFrameVariation(props: AutoMovieKinematicsFrameVariation.IProps): IAutoMovieStagingResult<AutoMovieKinematicsFrameVariation.IVariation> {
  const found: AutoMovieKinematicsFrameVariation.IVariation | string = bothWays(props);
  if (typeof found !== "string") return { success: true, value: found };
  return refuseLeastWork("AutoMovieKinematicsFrameVariation.bound", {
    kind: "unsupported",
    value: `${props.interval.start} to ${props.interval.end} s`,
    expected: "Two frames that joints carry, and an interval inside one piece of every curve above them",
    reason: found,
    fix: "Give the curves of every body above both frames, and cut the interval at their knots.",
  });
}

function bothWays({
  staging,
  pieces,
  frame,
  in: seen,
  interval,
  relations: given,
}: AutoMovieKinematicsFrameVariation.IProps): AutoMovieKinematicsFrameVariation.IVariation | string {
  const relations: IRateGround["relations"] = given ?? null;
  const frames: readonly IAutoMovieResolvedFrame[] = seen === null ? [frame] : [seen, frame];
  // A frame that reads the world shares no link with the others, wherever it hangs.
  let common: number = 0;
  if (seen !== null && !frames.some(readsWorld)) {
    const ways: IFrameWay[] = [];
    for (const leaf of frames.flatMap((one: IAutoMovieResolvedFrame) => frameLeaves(staging, relations, one))) {
      const way: IFrameWay | string = frameWay(staging, pieces, leaf, interval);
      if (typeof way === "string") return way;
      ways.push(way);
    }
    common = sharedLinks(ways);
  }
  const leaf: IAutoMovieResolvedFrameFixed | undefined = seen === null ? undefined : frameLeaves(staging, relations, seen)[0];
  const from: IAutoMovieVector3 | string = common > 0 ? { x: 0, y: 0, z: 0 } : viewOrigin(staging, pieces, leaf, interval);
  if (typeof from === "string") return from;

  const ground: IRateGround = { staging, pieces, interval, relations, common, from };
  const asked: IFrameRates | string = frameRates(ground, frame);
  if (typeof asked === "string") return asked;
  const other: IFrameRates | string = seen === null ? { place: new Float64Array(5), turn: Float64Array.of(1, 0, 0, 0, 0) } : frameRates(ground, seen);
  if (typeof other === "string") return other;
  if (other.turn[1]! > 0 && asked.place[0]! + other.place[0]! === Infinity)
    return "A frame that stays where it was is seen from one that turns, and how far away it is has no bound here.";
  return viewRates(other, asked);
}

function readsWorld(frame: IAutoMovieResolvedFrame): boolean {
  if (frame.type !== "derived") return false;
  const { rule } = frame;
  return rule.type === "mass" || rule.type === "held" || (rule.type === "aimed" && rule.upright !== undefined) || frame.of.some(readsWorld);
}
