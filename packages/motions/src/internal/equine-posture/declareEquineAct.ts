import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

/**
 * State an act between two square stands.
 *
 * @param props The horse and the act's phases; what else they hold is dropped.
 * @param keys The postures from the end of the entry to the start of the exit,
 *   each with its share of the hold instead of a time.
 * @returns The keyed postures.
 */
export function declareEquineAct(
  props: IAutoMovieMotionEquine.IPhases,
  keys: readonly (Omit<IAutoMovieMotionLegged.IPoseKey, "time"> & {
    share: number;
  })[],
): IAutoMovieMotionMovementLeggedPose {
  const held: number = props.start + props.entry;
  return {
    type: "leggedPose",
    entity: props.entity,
    table: props.table,
    body: props.body,
    ground: props.ground,
    keys: [
      { time: props.start, posture: "stand", stop: true },
      ...keys.map(
        ({ share, ...key }): IAutoMovieMotionLegged.IPoseKey => ({
          ...key,
          time: held + share * props.hold,
        }),
      ),
      { time: held + props.hold + props.exit, posture: "stand", stop: true },
    ],
  };
}
