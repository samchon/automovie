import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import { movesLink } from "./movesLink";

/** Number of the body whose root carries a frame without any joint between them, or -1. */
export function rootOfFrame(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): number {
  const rigid = rigidFrame(frame);
  if (rigid === null || rigid.body < 0) return -1;
  const { rig } = staging.bodies[rigid.body]!;
  return rig.coordinates.some((_, coordinate) =>
    movesLink(rig, coordinate, rigid.link),
  )
    ? -1
    : rigid.body;
}
