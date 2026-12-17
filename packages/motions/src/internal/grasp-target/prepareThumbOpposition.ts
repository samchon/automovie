import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A thumb blocked even in retroposition can turn at the saddle joint before
 * curling. Try a single free axis before coupling spread and axial rotation.
 * Each direction ends at the individual's projected range boundary. Refine
 * only a bracket with an actual contact, retaining its verified end even
 * when a change of obstacle makes contact nonmonotone along that ray.
 */
export function prepareThumbOpposition(
  body: IAutoMovieMotionHumanBody,
  chain: IAutoMovieCurlChainUntilContact.IChain,
): (
  close: (start: IAutoMovieJointPose, contact: number) => IContact | undefined,
  sphere?: boolean,
) => IContact | undefined {
  const bone = chain.bones[0]!;
  const range = AutoMovieCoreKinematics.getConstraint(
    bone,
    body.bones[AutoMovieCoreBoneIndex[bone]]?.constraint ?? null,
  );
  const flexion = range?.flexion?.min;
  if (flexion === undefined) return () => undefined;
  // A contact bracket one joint resolution wide sweeps at most this arc,
  // even if the whole thumb is straight when its tip reaches the handle.
  let length = AutoMovieCoreVector3.length(chain.tip);
  for (let i = 1; i < chain.bones.length; ++i)
    length += AutoMovieCoreVector3.distance(
      body.rest[AutoMovieCoreBoneIndex[chain.bones[i - 1]!]]!,
      body.rest[AutoMovieCoreBoneIndex[chain.bones[i]!]]!,
    );
  const arc = length * AutoMovieCoreRomTolerance * Math.PI / 180;
  const clamp = AutoMovieCoreKinematics.prepareClampJointToSkeletonOf(
    bone,
    body.skeleton,
  );
  const spread = range?.abduction;
  const twist = range?.twist;
  const turns = twist ? [twist.min, twist.max] : [];
  const directions: [number, number][] = [];
  for (const angle of turns) directions.push([0, angle]);
  if (spread)
    for (const angle of [spread.min, spread.max]) {
      directions.push([angle, 0]);
      for (const turn of turns) directions.push([angle, turn]);
    }
  // The final pad, rather than the whole extended digit, sets the
  // resolution for seating a thumb already curled around a ball.
  const padArc = AutoMovieCoreVector3.length(chain.tip) * AutoMovieCoreRomTolerance * Math.PI /
    180;
  return (close, sphere = false) => {
    for (const [abduction, twist] of directions) {
      const extent = Math.max(Math.abs(abduction), Math.abs(twist));
      if (extent === 0) continue;
      const read = (fraction: number): IContact | undefined => {
        const result = close(
          clamp({
            bone,
            flexion: sphere ? 0 : flexion,
            abduction: fraction * abduction,
            twist: fraction * twist,
          }),
          sphere ? padArc : arc,
        );
        if (!result) return undefined;
        const at = result.joints[bone]!;
        const projected = clamp({
          bone,
          flexion: at[0],
          abduction: at[1],
          twist: at[2],
        });
        return Math.max(
          Math.abs((projected.flexion ?? 0) - at[0]),
          Math.abs((projected.abduction ?? 0) - at[1]),
          Math.abs((projected.twist ?? 0) - at[2]),
        ) <= AutoMovieCoreRomTolerance ? result : undefined;
      };
      // A twist to the range boundary can carry the pad past a curved
      // surface. Bracket the inner side from the middle of the same arc.
      let hi = 1;
      let contact = read(hi);
      if (!contact && sphere) {
        hi = 0.5;
        contact = read(hi);
      }
      if (!contact) continue;
      let lo = 0;
      while ((hi - lo) * extent > AutoMovieCoreRomTolerance) {
        const mid = (lo + hi) / 2;
        const nearer = read(mid);
        if (nearer) {
          hi = mid;
          contact = nearer;
        } else lo = mid;
      }
      return contact;
    }
    return undefined;
  };
}

interface IContact {
  joints: IAutoMovieMotionHumanPosture["joints"];
  gap: number;
}
