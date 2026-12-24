import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";
import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { DIGITS } from "./DIGITS";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import { humanoidDigitBones } from "./humanoidDigitBones";

const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const prepareLerp = AutoMovieGeometryVector3.prepareLerp;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Read the tip and the pad of every finger and thumb.
 *
 * A digit's pad is the side toward which its last joint bends, so the pad of a
 * thumb faces the fingers while those of the fingers face the floor in the
 * T-pose. A last bone that states no axes takes the palm's side, which is down.
 */
export function humanoidDigitSurfaces(
  rays: Pick<IHumanoidSurfaceRayTools, "at" | "local" | "surface">,
  profile: IHumanoidSurfaceProfile,
  bones: readonly Pick<IAutoMovieBone, "bone" | "axes">[] = [],
): Partial<
  Record<AutoMovieHumanoidRegion, IAutoMovieHumanSurfaces.IFrame>
> {
  const out: Partial<
    Record<AutoMovieHumanoidRegion, IAutoMovieHumanSurfaces.IFrame>
  > = {};
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  for (const [side, Side] of [
    ["left", "Left"],
    ["right", "Right"],
  ] as const) {
    for (const digit of DIGITS) {
      const [, before, distal] = humanoidDigitBones(`${side}${digit}`);
      const joint: IAutoMovieVector3 = rays.at(distal).worldPosition;
      const along: IAutoMovieVector3 = subtract(
        joint,
        rays.at(before).worldPosition,
      );

      // The phalanx's own colliders, or the hand's when the profile gives
      // the phalanx none.
      const phalanx: AutoMovieHumanoidBone = profile.segments.some(
        (x: IHumanoidSurfaceSegment): boolean => x.bone === distal,
      )
        ? distal
        : (`${side}Hand` as AutoMovieHumanoidBone);
      const name: string = digit.toLowerCase();
      const tip: IHumanoidSurfaceRayTools.ISurfacePoint = rays.surface(
        phalanx,
        joint,
        along,
      );
      out[`${name}Tip${Side}` as AutoMovieHumanoidRegion] = rays.local(
        distal,
        tip.point,
        tip.normal,
      );

      // The pad: from the phalanx's middle toward the side it closes to.
      const unit: IAutoMovieVector3 = normalize(along);
      const hinge: IAutoMovieVector3 | undefined = bones.find(
        ({ bone }): boolean => bone === distal,
      )?.axes?.flexion;
      const closing: IAutoMovieVector3 | undefined =
        hinge &&
        cross(
          AutoMovieGeometryQuaternion.rotateVector(
            rays.at(distal).worldRotation,
            scale(hinge, AutoMovieHumanoidRestFrame[distal]?.flexion?.sign ?? 1),
          ),
          unit,
        );
      const palmar: IAutoMovieVector3 = normalize(
        closing !== undefined && length(closing) > 0
          ? closing
          : subtract(down, scale(unit, dot(down, unit))),
      );
      const pad: IHumanoidSurfaceRayTools.ISurfacePoint = rays.surface(
        phalanx,
        prepareLerp(joint, tip.point)(0.5),
        palmar,
      );
      out[`${name}Pad${Side}` as AutoMovieHumanoidRegion] = rays.local(
        distal,
        pad.point,
        pad.normal,
      );
    }
  }
  return out;
}
