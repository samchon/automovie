import { AutoMovieEngineKinematics } from "@automovie/engine";

/**
 * A bone's abduction range, when its rig constrains it.
 */
export type IAbduction = NonNullable<
  NonNullable<
    ReturnType<typeof AutoMovieEngineKinematics.getConstraint>
  >["abduction"]
>;
