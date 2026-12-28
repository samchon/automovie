import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { DIGITS } from "./DIGITS";
import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";
import type { IHumanoidSurfaceProfile } from "./IHumanoidSurfaceProfile";
import type { IHumanoidSurfaceRayTools } from "./IHumanoidSurfaceRayTools";
import type { IHumanoidSurfaceSegment } from "./IHumanoidSurfaceSegment";
import { humanoidDigitBones } from "./humanoidDigitBones";
import { resolveHumanoidSurfaceMirrored } from "./resolveHumanoidSurfaceMirrored";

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
 * T-pose. A last bone whose closing axis is not stated takes the palm's side, which is down.
 */
export function humanoidDigitSurfaces(
  rays: Pick<IHumanoidSurfaceRayTools, "at" | "local" | "surface">,
  profile: IHumanoidSurfaceProfile,
  missing?: (region: string, error: unknown) => void,
  mirrored?: ReadonlySet<string>,
): Partial<
  Record<string, IHumanoidSurfaceFrame>
> {
  const out: Partial<
    Record<string, IHumanoidSurfaceFrame>
  > = {};
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const segmentBones: ReadonlySet<string> = new Set(
    profile.segments.map((x: IHumanoidSurfaceSegment): string => x.bone),
  );
  const palmarByDigit: Map<string, IAutoMovieVector3> = new Map();
  const palmarOf = (
    distal: string,
    along: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const unit: IAutoMovieVector3 = normalize(along);
    const hinge: IAutoMovieVector3 | undefined = profile.closing?.get(distal);
    const closing: IAutoMovieVector3 | undefined =
      hinge &&
      cross(
        AutoMovieGeometryQuaternion.rotateVector(
          rays.at(distal).rotation,
          hinge,
        ),
        unit,
      );
    return normalize(
      closing !== undefined && length(closing) > 0
        ? closing
        : subtract(down, scale(unit, dot(down, unit))),
    );
  };
  // Trace the left side first (preserving call order) so symmetric right digits mirror it
  // directly without building right-hand convex hulls or repeating surface raycasts.
  for (const [side, Side] of [
    ["left", "Left"],
    ["right", "Right"],
  ] as const) {
    for (const digit of DIGITS) {
      const name: string = digit.toLowerCase();
      const tipName: string = `${name}Tip${Side}`;
      const padName: string = `${name}Pad${Side}`;
      try {
        const [, before, distal] = humanoidDigitBones(`${side}${digit}`);
        const joint: IAutoMovieVector3 = rays.at(distal).position;
        const along: IAutoMovieVector3 = subtract(
          joint,
          rays.at(before).position,
        );

        // The phalanx's own colliders, or the hand's when the profile gives
        // the phalanx none.
        const phalanx: string = segmentBones.has(distal)
          ? distal
          : `${side}Hand`;
        // A returned frame also needs its own carrier bounds to measure its extent.
        if (missing && phalanx !== distal)
          throw new Error(`Missing surface bounds on ${distal}.`);
        const palmar: IAutoMovieVector3 = palmarOf(distal, along);
        if (side === "left") {
          palmarByDigit.set(digit, palmar);
        } else if (
          mirrored?.has(before) &&
          mirrored.has(distal) &&
          mirrored.has(phalanx)
        ) {
          const leftTip = out[`${name}TipLeft`];
          const leftPad = out[`${name}PadLeft`];
          const leftPalmar = palmarByDigit.get(digit);
          if (
            leftTip !== undefined &&
            leftPad !== undefined &&
            leftPalmar !== undefined &&
            Math.abs(palmar.x + leftPalmar.x) <= 1e-6 &&
            Math.abs(palmar.y - leftPalmar.y) <= 1e-6 &&
            Math.abs(palmar.z - leftPalmar.z) <= 1e-6
          ) {
            out[tipName] = resolveHumanoidSurfaceMirrored(leftTip);
            out[padName] = resolveHumanoidSurfaceMirrored(leftPad);
            continue;
          }
        }
        const tip: IHumanoidSurfaceRayTools.ISurfacePoint = rays.surface(
          phalanx,
          joint,
          along,
        );
        out[tipName] = rays.local(
          distal,
          tip.point,
          tip.normal,
        );

        // The pad: from the phalanx's middle toward the side it closes to.
        const pad: IHumanoidSurfaceRayTools.ISurfacePoint = rays.surface(
          phalanx,
          prepareLerp(joint, tip.point)(0.5),
          palmar,
        );
        out[padName] = rays.local(
          distal,
          pad.point,
          pad.normal,
        );
      } catch (error) {
        if (!missing) throw error;
        if (!out[tipName]) missing(tipName, error);
        missing(padName, error);
      }
    }
  }
  return out;
}
