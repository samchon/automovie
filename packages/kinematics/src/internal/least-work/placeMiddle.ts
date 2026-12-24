import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { readTracks } from "../frame-reading/readTracks";
import type { IRateGround } from "./IRateGround";
import { frameLeaves } from "./frameLeaves";
import { massCentres } from "./massCentres";
import { poseBody } from "./poseBody";
import { readsMass } from "./readsMass";

/** Place frames in the world half way through an interval, or say what is missing. */
export function placeMiddle(
  { staging, pieces, tracks, relations, interval }: IRateGround,
  frames: readonly IAutoMovieResolvedFrame[],
): readonly IAutoMovieRigidTransform[] | string {
  const second: number = (interval.start + interval.end) / 2;
  const mass: boolean = frames.some(readsMass);
  const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = staging.bodies.map(
    (): null => null,
  );
  const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
  for (
    const { body } of
    frames.flatMap((frame) => frameLeaves(staging, relations, frame))
  ) {
    if (body < 0 || links[body] !== null) continue;
    const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
      staging,
      pieces,
      body,
      second,
      "right",
      seen,
    );
    if (typeof pose === "string") return pose;
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[body]!.rig,
      pose,
      want: { mass: mass && massCentres(staging, body) !== null },
    });
    if (!swept.success) return swept.errors[0]!.reason;
    links[body] = swept.value;
  }
  const placed = AutoMovieKinematicsFrameReading.place({
    bodies: staging.bodies,
    relations: relations ?? [],
    loose: [],
    frames,
    links,
    bases: null,
    kept: readTracks(tracks, frames, second, "right"),
    tolerance: staging.staging.tolerance.distance,
  });
  return placed.success
    ? placed.value.map(({ at }): IAutoMovieRigidTransform => at)
    : placed.errors[0]!.reason;
}
