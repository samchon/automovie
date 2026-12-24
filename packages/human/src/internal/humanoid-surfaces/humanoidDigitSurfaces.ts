import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaceRays,
  IAutoMovieHumanoidSurfaceReader,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DIGITS } from "./DIGITS";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import { humanoidDigitBones } from "./humanoidDigitBones";

const dot = AutoMovieGeometryVector3.dot;
const normalize = AutoMovieGeometryVector3.normalize;
const prepareLerp = AutoMovieGeometryVector3.prepareLerp;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

export function humanoidDigitSurfaces(
  rays: Pick<IAutoMovieHumanoidSurfaceReader, "at" | "local" | "surface">,
  profile: IHumanoidSurfaceProfile,
): Partial<
  Record<AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces.IFrame>
> {
  const out: Partial<
    Record<AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces.IFrame>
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
      const tip: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = rays.surface(
        phalanx,
        joint,
        along,
      );
      out[`${name}Tip${Side}` as AutoMovieHumanoidRegion] = rays.local(
        distal,
        tip.point,
        tip.normal,
      );

      // The pad: from the phalanx's middle toward the palm's side.
      const unit: IAutoMovieVector3 = normalize(along);
      const palmar: IAutoMovieVector3 = normalize(
        subtract(down, scale(unit, dot(down, unit))),
      );
      const pad: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = rays.surface(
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
