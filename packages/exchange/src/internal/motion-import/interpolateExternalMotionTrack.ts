import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IExternalTrackGapFillInput } from "./IExternalTrackGapFillInput";
import type { IExternalTrackGapFillResult } from "./IExternalTrackGapFillResult";

/**
 * Fill missing frames in an imported external mocap/video rigid track using
 * piecewise shortest-arc SLERP for rotations and linear interpolation for
 * translations, holding the nearest endpoint pose across leading/trailing gaps.
 *
 * When zero frames are valid, emits identity rotations and zero translations.
 * When `smoothingWindow > 1`, applies an optional local boxcar average (SLERP
 * midpoint chain for rotations, arithmetic mean for translations). Strictly for
 * noisy external capture imports — never for deterministic authored animations.
 *
 * Ported from google/GNM commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/prediction/fitter/initialization/pnp.py:188-287`,
 * `interpolate_and_smooth_trajectories`, Apache-2.0).
 */
export function interpolateExternalMotionTrack(
  input: IExternalTrackGapFillInput,
): IExternalTrackGapFillResult {
  const { rotations, translations, validMask, smoothingWindow = 1 } = input;
  const frameCount: number = validMask.length;
  if (rotations.length !== frameCount || translations.length !== frameCount)
    throw new RangeError(
      `Track lengths must match validMask length ${frameCount} (got ${rotations.length} rotations, ${translations.length} translations).`,
    );
  if (!Number.isInteger(smoothingWindow) || smoothingWindow < 1)
    throw new RangeError(
      `smoothingWindow must be an integer >= 1, got ${smoothingWindow}.`,
    );
  if (frameCount === 0) return { rotations: [], translations: [] };

  const validIndices: number[] = [];
  for (let f: number = 0; f < frameCount; ++f) {
    if (validMask[f]) validIndices.push(f);
  }

  const outRotations: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
    frameCount,
  );
  const outTranslations: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    frameCount,
  );

  if (validIndices.length === 0) {
    for (let f: number = 0; f < frameCount; ++f) {
      outRotations[f] = AutoMovieGeometryQuaternion.identity();
      outTranslations[f] = { x: 0, y: 0, z: 0 };
    }
  } else if (validIndices.length === 1) {
    const idx: number = validIndices[0]!;
    const rot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      rotations[idx]!,
    );
    const trans: IAutoMovieVector3 = translations[idx]!;
    for (let f: number = 0; f < frameCount; ++f) {
      outRotations[f] = { ...rot };
      outTranslations[f] = { ...trans };
    }
  } else {
    const firstValid: number = validIndices[0]!;
    const lastValid: number = validIndices[validIndices.length - 1]!;
    const firstRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      rotations[firstValid]!,
    );
    const lastRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      rotations[lastValid]!,
    );
    const firstTrans: IAutoMovieVector3 = translations[firstValid]!;
    const lastTrans: IAutoMovieVector3 = translations[lastValid]!;

    for (let f: number = 0; f < firstValid; ++f) {
      outRotations[f] = { ...firstRot };
      outTranslations[f] = { ...firstTrans };
    }
    for (let f: number = lastValid + 1; f < frameCount; ++f) {
      outRotations[f] = { ...lastRot };
      outTranslations[f] = { ...lastTrans };
    }

    for (let seg: number = 0; seg < validIndices.length - 1; ++seg) {
      const startFrame: number = validIndices[seg]!;
      const endFrame: number = validIndices[seg + 1]!;
      const r0: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
        rotations[startFrame]!,
      );
      const r1: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
        rotations[endFrame]!,
      );
      const t0: IAutoMovieVector3 = translations[startFrame]!;
      const t1: IAutoMovieVector3 = translations[endFrame]!;
      const slerp = AutoMovieGeometryQuaternion.prepareSlerp(r0, r1);
      const span: number = endFrame - startFrame;
      outRotations[startFrame] = { ...r0 };
      outTranslations[startFrame] = { ...t0 };
      for (let f: number = startFrame + 1; f < endFrame; ++f) {
        const u: number = (f - startFrame) / span;
        outRotations[f] = slerp(u);
        outTranslations[f] = {
          x: t0.x + (t1.x - t0.x) * u,
          y: t0.y + (t1.y - t0.y) * u,
          z: t0.z + (t1.z - t0.z) * u,
        };
      }
    }
    outRotations[lastValid] = { ...lastRot };
    outTranslations[lastValid] = { ...lastTrans };
  }

  if (smoothingWindow === 1)
    return { rotations: outRotations, translations: outTranslations };

  const halfLeft: number = Math.floor((smoothingWindow - 1) / 2);
  const halfRight: number = Math.floor(smoothingWindow / 2) + 1;
  const smoothedRotations: IAutoMovieQuaternion[] =
    new Array<IAutoMovieQuaternion>(frameCount);
  const smoothedTranslations: IAutoMovieVector3[] =
    new Array<IAutoMovieVector3>(frameCount);

  for (let f: number = 0; f < frameCount; ++f) {
    const start: number = Math.max(0, f - halfLeft);
    const end: number = Math.min(frameCount, f + halfRight);
    const count: number = end - start;
    let tx: number = 0;
    let ty: number = 0;
    let tz: number = 0;
    // Hemisphere-aligned quaternion average (chordal L2 mean on S^3 for small windows).
    const ref: IAutoMovieQuaternion = outRotations[start]!;
    let qx: number = 0;
    let qy: number = 0;
    let qz: number = 0;
    let qw: number = 0;
    for (let k: number = start; k < end; ++k) {
      const tr: IAutoMovieVector3 = outTranslations[k]!;
      tx += tr.x;
      ty += tr.y;
      tz += tr.z;
      const q: IAutoMovieQuaternion = outRotations[k]!;
      const sign: number = AutoMovieGeometryQuaternion.dot(ref, q) < 0 ? -1 : 1;
      qx += sign * q.x;
      qy += sign * q.y;
      qz += sign * q.z;
      qw += sign * q.w;
    }
    smoothedTranslations[f] = { x: tx / count, y: ty / count, z: tz / count };
    smoothedRotations[f] = AutoMovieGeometryQuaternion.normalize({
      x: qx,
      y: qy,
      z: qz,
      w: qw,
    });
  }

  return { rotations: smoothedRotations, translations: smoothedTranslations };
}
