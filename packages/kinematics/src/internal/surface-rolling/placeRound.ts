import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { poseBody } from "../least-work/poseBody";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { relateFrames } from "../motion-measuring/relateFrames";
import type { IRollingPair } from "./IRollingPair";

/** See the round side of a pair from its flat side at a second of a movement in pieces, or say what is missing. */
export function placeRound(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { flat, round }: Pick<IRollingPair, "flat" | "round">,
  second: number,
  side: AutoMovieCompilerSide,
): ITrackEnd | string {
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = staging.bodies.map((): null => null);
  const fixed: readonly IAutoMovieResolvedFrameFixed[] = [flat, round].map((frame): IAutoMovieResolvedFrameFixed => anchorFrame(frame)!);
  for (const body of new Set(fixed.map((frame): number => frame.body))) {
    if (body < 0) continue;
    const pose: IAutoMovieResolvedPose.IBody | string = poseBody(staging, pieces, body, second, side, seen);
    if (typeof pose === "string") return pose;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[body]!.rig, pose,
      want: { links: Int32Array.from(new Set(fixed.filter((frame) => frame.body === body).map(({ link }) => link))), velocities: true },
    });
    if (!swept.success) return swept.errors[0]!.reason;
    links[body] = swept.value;
  }
  const placed = AutoMovieKinematicsFrameReading.place({ bodies: staging.bodies, relations: [], loose: [], frames: fixed, links, bases: null, kept: [] });
  return placed.success ? relateFrames(placed.value[0]!, placed.value[1]!) : placed.errors[0]!.reason;
}
