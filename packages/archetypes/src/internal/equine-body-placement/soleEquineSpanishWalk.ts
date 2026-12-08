import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { endEquineBar } from "./endEquineBar";
import { radiusEquineBar } from "./radiusEquineBar";
import { startEquineBar } from "./startEquineBar";

/**
 * A terminal bar's lowest point above the floor under a placement: the lower
 * end's height less the radius projected on the floor plane.
 * @param part The terminal bar, with a transform.
 * @param placement The model's world placement.
 * @returns The clearance, metres; negative below the floor.
 */
export function soleEquineSpanishWalk(
  part: IAutoMovieModelPart,
  placement: IAutoMovieTransform,
): number {
  const top: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    placement,
    startEquineBar(part),
  );
  const bottom: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    placement,
    endEquineBar(part),
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(bottom, top),
  );
  return (
    Math.min(top.y, bottom.y) - radiusEquineBar(part) * Math.hypot(axis.x, axis.z)
  );
}
