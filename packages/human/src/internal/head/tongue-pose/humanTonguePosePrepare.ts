import type {
  IAutoMovieHumanTongueMotion,
  IAutoMovieHumanTonguePose,
  IAutoMovieRigAxis,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { SKIN_SLIDES } from "../../skin-rig/SKIN_SLIDES";

/**
 * Prepare the values that a tongue pose gives the links of a prepared skin's tongue.
 *
 * A field value `v` moves each link by `|v|` times the motions of its sign;
 * the motions of every field add on each axis, and the sum is clamped to the
 * range of the axis. The floor of the rig stops the tongue where the pose is placed.
 *
 * @param skin The rig of the prepared skin.
 * @param motions What each field moves.
 * @returns The reader of a tongue pose, listing a new array of the moved axes.
 */
export function humanTonguePosePrepare(
  { rig }: Pick<IAutoMovieSkinRig, "rig">,
  motions: readonly IAutoMovieHumanTongueMotion[],
): (tongue: IAutoMovieHumanTonguePose) => readonly IAutoMovieRigPose.IValue[] {
  const terms: readonly ITerm[] = (rig.joints ?? []).flatMap(
    ({ id: of, motion }): readonly ITerm[] =>
      motion.type !== "axes"
        ? []
        : motion.axes.flatMap((axis): readonly ITerm[] => {
            const shares = motions.flatMap((one) => {
              const way: number = one.joint === of ? wayOf(one, axis.id) : 0;
              return way === 0
                ? []
                : [{ field: one.field, direction: one.direction, way }];
            });
            return shares.length > 0 ? [{ of, axis, shares }] : [];
          }),
  );
  return (tongue) => terms.flatMap(
    ({ of, axis, shares }): readonly IAutoMovieRigPose.IValue[] => {
      const way: number = shares.reduce((sum, one) => {
        const value: number = tongue[one.field] ?? 0;
        return Math.sign(value) === one.direction
          ? sum + Math.abs(value) * one.way
          : sum;
      }, 0);
      if (way === 0) return [];
      const { least, most } = axis.range ?? { least: -Infinity, most: Infinity };
      return [
        {
          coordinate: { of, axis: axis.id },
          value: Math.min(most, Math.max(least, axis.rest + way)),
        },
      ];
    },
  );
}

/** What moves one axis of a link. */
interface ITerm {
  readonly of: string;
  readonly axis: IAutoMovieRigAxis;
  readonly shares: readonly (Pick<IAutoMovieHumanTongueMotion, "field" | "direction"> & { readonly way: number })[];
}

/** How far a motion goes along an axis at full weight, degrees or metres. */
function wayOf(
  { translation, ...turns }: IAutoMovieHumanTongueMotion,
  id: string,
): number {
  if (id === "flexion" || id === "abduction" || id === "twist")
    return turns[id];
  const slide = SKIN_SLIDES.find((one) => one.id === id);
  return slide && translation ? translation[slide.axis] : 0;
}
