import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { targetSeconds } from "./targetSeconds";

/** Prepare to list the seconds at which a statement states a target, each statement once. */
export function prepareTargets(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "wanted">,
): (statement: number) => readonly number[] {
  const known: Map<number, readonly number[]> = new Map();
  return (statement) => {
    let seconds: readonly number[] | undefined = known.get(statement);
    if (seconds === undefined) {
      seconds =
        targetSeconds(props, props.staging.statements[statement]!, statement);
      known.set(statement, seconds);
    }
    return seconds;
  };
}
