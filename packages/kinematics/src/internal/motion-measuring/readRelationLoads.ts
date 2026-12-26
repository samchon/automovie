import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { prepareRelationLoads } from "./prepareRelationLoads";

/** Read the load of each relation of a motion at one second, in their order. */
export function readRelationLoads(
  props: AutoMovieKinematicsLoadReading.IProps,
): readonly (AutoMovieKinematicsLoadReading.Load | null)[] {
  return prepareRelationLoads(props, "instant").read(props.second, props.side);
}
