import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { skinReadingId } from "./skinReadingId";

/**
 * Let each driven shape of a skin read the coordinates of its rig.
 *
 * A clinical angle is read of the joint itself, or of its reading where the joint turns otherwise.
 * A shape that nothing drives takes the channel of its own name.
 */
export function weighSkinShapes(
  targets: readonly IAutoMovieMeshMorphTarget[],
  { readings = [] }: Pick<IAutoMovieSkinRig, "readings">,
): IAutoMovieMeshMorphTarget[] {
  const read: ReadonlySet<string> = new Set(readings.map(({ id }) => id));
  return targets.map((target): IAutoMovieMeshMorphTarget =>
    target.driver
      ? {
          ...target,
          weight: {
            factors: target.driver.factors.map((factor) => {
              if (factor.type === "expression")
                return { coordinate: { of: factor.target }, curve: factor.curve };
              const { bone, axis, curve } = factor;
              const id: string = skinReadingId(bone);
              return { coordinate: { of: read.has(id) ? id : bone, axis }, curve };
            }),
          },
        }
      : target,
  );
}
