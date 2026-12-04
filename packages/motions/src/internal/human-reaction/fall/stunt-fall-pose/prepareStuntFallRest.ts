import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  prepareHumanColliderMinima,
} from "../../../collider-placement/bounds/prepareHumanColliderMinima";
import {
  prepareHumanCollidersPlaced,
} from "../../../../posture/internal/prepareHumanCollidersPlaced";
import { placeStuntFallOnto } from "./placeStuntFallOnto";
import { prepareAtOrigin } from "./prepareAtOrigin";
import { projectShape } from "./projectShape";
import { shapeFrame } from "./shapeFrame";

/**
 * Prepare to rest a posture, a blend of keys among them, on a surface point:
 * its hips over the point and its own lowest collider surface on it, read from
 * one resolve of the posture itself, so a blend of two resting keys does not
 * dip into the surface between them.
 *
 * On a sloped surface, named by its normal, the body rests on the plane
 * through the point: its collider surface reaching furthest against the
 * normal touches the plane, so a body lying along a flight of stairs rests
 * its back on the nosings and not its heels a leg further down.
 *
 * Bind the body and collider-bone request for changing floor poses. Read each
 * sample's own articulation and its exact minimum on the given plane.
 * Parameter body: The canonical motion body.
 * Returns: The reader of the posture moved, by the posture (its root
 * anywhere), the surface point under the hips (world metres) and the
 * surface's upward unit normal (level, `+Y`, when absent).
 */
export function prepareStuntFallRest(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  surface: IAutoMovieVector3,
  normal?: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  const colliders: readonly AutoMovieHumanoidBone[] = body.colliders.bones;
  const requested: readonly AutoMovieHumanoidBone[] = colliders.includes(
    "hips",
  )
    ? colliders
    : [...colliders, "hips"];
  const frames: ReturnType<typeof prepareAtOrigin> = prepareAtOrigin(
    body,
    requested,
  );
  const places: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(body, colliders);
  const lowestY: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body);
  return (posture, surface, normal): IAutoMovieMotionHumanPosture => {
    const bones: IAutoMovieResolvedBones = frames(posture);
    const hips: IAutoMovieVector3 =
      bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    if (normal === undefined)
      return placeStuntFallOnto(posture, surface, hips, lowestY(bones)[0]!);
    const x: number = surface.x - hips.x;
    const z: number = surface.z - hips.z;
    const y: number =
      (AutoMovieEngineVector3.dot(surface, normal) -
        supportAlong(places(bones), normal) -
        x * normal.x -
        z * normal.z) /
      normal.y;
    return { ...posture, root: { x, y, z } };
  };
}

/*
 * The least projection of a resolved body's collider surfaces on a unit normal,
 * metres: how far the body reaches against it.
 */
function supportAlong(
  placed: ReturnType<ReturnType<typeof prepareHumanCollidersPlaced>>,
  normal: IAutoMovieVector3,
): number {
  let least: number = Infinity;
  for (const { pose, shapes } of placed)
    for (const shape of shapes)
      least = Math.min(least, projectShape(shapeFrame(pose, shape), normal));
  return least;
}
