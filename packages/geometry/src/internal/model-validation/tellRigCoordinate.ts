import type {
  IAutoMovieRigCoordinate,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/** Tell that the rig of a model has no coordinate of this name. */
export function tellRigCoordinate(
  name: IAutoMovieRigCoordinate,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const { of, axis } = name;
  collector.push(
    "type",
    path,
    `the rig of this model has no coordinate "${axis === undefined ? of : `${of}.${axis}`}"`,
    name,
  );
}
