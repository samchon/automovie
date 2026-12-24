import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { traceHumanOpeningRim } from "../skin-rig/traceHumanOpeningRim";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import { unwrapHumanFacePoint } from "./unwrapHumanFacePoint";

/**
 * Register UMA's facial landmarks to one wearer and drop them on the face.
 *
 * UMA measures its landmarks on its own head. The wearer's eye and mouth
 * heights give the scale and height of that head here. The wearer's own eye
 * centres, outer eye corners, mouth corners, vermilion borders, subnasale and
 * menton then replace the registered ones. The brow, nose root, nostril wing, chin pad and forehead
 * top stay registered, so they are approximate on an unusual face.
 *
 * A front-view landmark takes the foremost surface point behind it, as UMA's
 * `Resolve` does. The unwrapping axis lies one wrap radius behind the nose
 * root, since UMA keeps distances across the face true at that radius.
 *
 * @returns The landmarks, or null when the skin has no eyes or surface to
 *   register by.
 */
export function locateHumanFaceLandmarks(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "restBones"> &
    Partial<Pick<IAutoMovieHumanPreparedSkin, "coordinates" | "owners">> & {
    readonly mouth: Pick<
      IAutoMovieHumanOralAnatomy,
      "stomion" | "width" | "upper" | "lower" | "subnasale" | "menton"
    >;
  },
): IHumanFaceLandmarks | null {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> = buffers?.positions ??
    skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = buffers?.indices ??
    skin.bodyMesh.indices;
  const eyes: IAutoMovieResolvedBone[] = skin.restBones.filter(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === "leftEye" || bone.bone === "rightEye",
  );
  if (indices === null || eyes.length !== 2) return null;
  const corners: ArrayLike<number> = indices;
  const eyeX: number =
    500 *
      (Math.abs(eyes[0]!.worldPosition.z) +
      Math.abs(eyes[1]!.worldPosition.z));
  const eyeY: number = 500 *
    (eyes[0]!.worldPosition.y +
    eyes[1]!.worldPosition.y);
  const { stomion, width, upper, lower, subnasale, menton }: typeof skin.mouth = skin.mouth;
  const scale: number = (eyeY - stomion) / (UMA.eye[1] - UMA.mouthLine);
  if (scale <= 0) return null;

  function height(value: number): number {
    return stomion + scale * (value - UMA.mouthLine);
  }

  /** Forward place of the foremost surface point behind a front-view place. */
  function front(across: number, up: number): number | null {
    const z: number = across / 1000;
    const y: number = up / 1000;
    let best: number = -Infinity;
    for (let i: number = 0; i < corners.length; i += 3) {
      const a: number = 3 * corners[i]!;
      const b: number = 3 * corners[i + 1]!;
      const c: number = 3 * corners[i + 2]!;
      const ay: number = positions[a + 1]!;
      const by: number = positions[b + 1]!;
      const cy: number = positions[c + 1]!;
      if (
        (ay > y && by > y && cy > y) ||
        (ay < y && by < y && cy < y)
      )
        continue;
      const az: number = positions[a + 2]!;
      const bz: number = positions[b + 2]!;
      const cz: number = positions[c + 2]!;
      if (
        (az > z && bz > z && cz > z) ||
        (az < z && bz < z && cz < z)
      )
        continue;
      const uz: number = bz - az;
      const uy: number = by - ay;
      const vz: number = cz - az;
      const vy: number = cy - ay;
      const area: number = uz * vy - uy * vz;
      if (area === 0) continue;
      const pz: number = z - az;
      const py: number = y - ay;
      const s: number = (pz * vy - py * vz) / area;
      const t: number = (uz * py - uy * pz) / area;
      if (s < 0 || t < 0 || s + t > 1) continue;
      best = Math.max(
        best,
        positions[a]! + s * (positions[b]! - positions[a]!) + t * (positions[c]! - positions[a]!),
      );
    }
    return best === -Infinity ? null : best;
  }

  const root: number | null = front(0, height(UMA.noseRoot));
  if (root === null) return null;
  const radius: number = UMA.radius * scale;
  const axis: number = root - radius;

  function resolve(across: number, up: number): [number, number] {
    const x: number = front(across, up) ?? axis + radius;
    return [unwrapHumanFacePoint({ axis, radius }, x, across / 1000), up];
  }

  // Between open lids a ray passes to the back of the eye's pocket, so the
  // fissure's own rim places the eye and its outer corner.
  const { owners, coordinates }: typeof skin = skin;
  const rim: number[] = owners === undefined || coordinates === undefined
    ? []
    : [...traceHumanOpeningRim(corners, (vertex: number): boolean =>
        /^eye\.pocket(\.mirror)?$/u.test(owners[coordinates[3 * vertex]!]!)).keys()];
  let foremost: number = -Infinity;
  const lateral: [number, number] = [0, 0];
  for (const vertex of rim) {
    const x: number = positions[3 * vertex]!;
    const z: number = positions[3 * vertex + 2]!;
    const side: 0 | 1 = z < 0 ? 0 : 1;
    foremost = Math.max(foremost, x);
    lateral[side] = Math.max(lateral[side], Math.abs(unwrapHumanFacePoint({ axis, radius }, x, z)));
  }
  const open: boolean = lateral[0] > 0 && lateral[1] > 0;

  return {
    axis,
    radius,
    eye: open
      ? [unwrapHumanFacePoint({ axis, radius }, foremost, eyeX / 1000), eyeY]
      : resolve(eyeX, eyeY),
    eyeOuter: open
      ? [(lateral[0] + lateral[1]) / 2, eyeY]
      : resolve(eyeX + scale * (UMA.eyeOuter - UMA.eye[0]), eyeY),
    eyeRadius: [scale * UMA.eyeRadius[0], scale * UMA.eyeRadius[1]],
    browPeak: resolve(
      eyeX + scale * (UMA.browPeak[0] - UMA.eye[0]),
      height(UMA.browPeak[1]),
    ),
    noseRoot: [0, height(UMA.noseRoot)],
    noseWing: resolve(scale * UMA.noseWing[0], height(UMA.noseWing[1])),
    mouthCorner: resolve(width, height(UMA.mouthCorner)),
    chin: [0, height(UMA.chin)],
    foreheadTop: height(UMA.foreheadTop),
    noseBase: subnasale,
    upperLipBorder: stomion + upper,
    lowerLipBorder: stomion - lower,
    mouthLine: stomion,
    menton: menton[1],
  };
}

/**
 * UMA 3's head landmarks from `UMAWrinkleFaceLandmarks`, front-view millimetres
 * with heights in its head frame. The radius is in metres.
 */
const UMA = {
  radius: 0.09,
  eye: [35, 1857],
  eyeOuter: 50,
  eyeRadius: [16, 7],
  browPeak: [33, 1873],
  foreheadTop: 1920,
  noseRoot: 1859,
  noseWing: [17, 1813],
  mouthCorner: 1777,
  mouthLine: 1776,
  chin: 1748,
} as const;
