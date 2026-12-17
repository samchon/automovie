import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanCurveResult } from "../prepared-tracks/prepareHumanCurveResult";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";

/**
 * Key the root and the joints through the fitted postures. A key on a
 * flight's arc keys the root at the arc's rate, a root-only key (a flight's
 * apex) keys the root's place alone, and a key aloft keys all but the root's
 * place.
 */
export function prepareHumanKeyedSupportTracks(
  keys: readonly IKey[],
  end: number,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedTrack[], IAutoMovieMotionError, null> {
  // A flight prescribes the root velocity on the adjoining support.
  // Admit it before encoding so the caller can locate a refused rate.
  const position: AutoMovieCoreMotionKeyCurve.IVectorKey[] = keys.filter((
    key: IKey,
  ): boolean => key.aloft !== true).map(
    (
      { time, type, root, flown }: IKey,
    ): AutoMovieCoreMotionKeyCurve.IVectorKey =>
      flown !== undefined
        ? {
            time,
            type: "velocity",
            value: flown.position,
            velocity: flown.velocity,
          }
        : { time, type, value: root.position },
  );
  const read: ReturnType<typeof prepareHumanCurveResult> = prepareHumanCurveResult(
    {
      type: "vector",
      keys: position,
    },
    undefined,
    true,
  );
  if (!read.success) return read;
  const posed: readonly IKey[] = keys.filter(
    (key: IKey): boolean => key.rootOnly !== true,
  );
  const bones: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  for (const { posture } of posed)
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[])
      bones.add(bone);
  const value: IAutoMovieMotionHumanPreparedTrack[] = [
    prepareHumanRootTrack({
      start: 0, end,
      position,
      rotation: posed.map(
        (
          { time, type, root }: IKey,
        ): AutoMovieCoreMotionKeyCurve.IRotationKey =>
          ({ time, type, value: root.rotation }),
      ),
    }, read.value),
  ];
  let warnings: IAutoMovieMotionError[] | undefined;
  for (const bone of bones) {
    const angles: AutoMovieCoreMotionKeyCurve.IVectorKey[] = posed.map(
      (
        { time, type, posture }: IKey,
      ): AutoMovieCoreMotionKeyCurve.IVectorKey => {
        const [x, y, z] = posture.joints[bone] ?? [0, 0, 0];
        return { time, type, value: { x, y, z } };
      },
    );
    const curve: ReturnType<typeof prepareHumanCurveResult> = prepareHumanCurveResult(
      {
        type: "vector",
        keys: angles,
      },
    );
    if (!curve.success) return withContactWarnings(curve, read, { warnings });
    if (curve.warnings !== undefined) (warnings ??= []).push(...curve.warnings);
    value.push(
      prepareHumanJointTrack(
        {
          bone,
          start: 0,
          end,
          blend: "replace",
          angles,
        },
        curve.value,
      ),
    );
  }
  return warnings === undefined
    ? { ...read, value }
    : { ...read, value, warnings: [...(read.warnings ?? []), ...warnings] };
}
