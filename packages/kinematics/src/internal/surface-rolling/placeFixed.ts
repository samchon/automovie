import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlaceState } from "../least-work/IPlaceState";
import { coordinatesOnWay } from "../least-work/coordinatesOnWay";
import { poseBody } from "../least-work/poseBody";
import { wayToLink } from "../least-work/wayToLink";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { placeCarried } from "./placeCarried";
import { sweptLink } from "./sweptLink";

/** Place a frame that a link or the world carries at a second of a movement in pieces, with its velocity, or say what is missing. */
export function placeFixed(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, link, transform }: Pick<IAutoMovieResolvedFrameFixed, "body" | "link" | "transform">,
  second: number,
  side: AutoMovieCompilerSide,
  seen?: Map<number, IAutoMovieResolvedPose.IBody>,
  pieceIndex?: Parameters<typeof poseBody>[7],
): IPlaceState | string {
  const own: IPlaceState = { at: transform, velocity: REST_VELOCITY };
  if (body < 0) return own;
  const pose: IAutoMovieResolvedPose.IBody | string = poseBody(
    staging,
    pieces,
    body,
    second,
    side,
    seen ?? new Map(),
    // Bodies that others read as well are read whole.
    seen === undefined ? coordinatesOnWay(staging, pieces, [wayToLink(staging, body, link)]) : undefined,
    pieceIndex,
  );
  if (typeof pose === "string") return pose;
  const swept = AutoMovieKinematicsTreeSweep.sweep({
    rig: staging.bodies[body]!.rig,
    pose,
    want: { links: Int32Array.of(link), velocities: true },
  });
  return swept.success
    ? placeCarried(sweptLink(swept.value, link), own)
    : swept.errors[0]!.reason;
}
