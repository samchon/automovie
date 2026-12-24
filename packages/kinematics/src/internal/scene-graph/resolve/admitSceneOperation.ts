import { constraintResult } from "../../rig/constraintResult";

/** Preserve each operation's arguments and report a refused scene input. */
export function admitSceneOperation<Args extends unknown[], T>(
  operation: (...args: Args) => T,
) {
  return (...args: Args) => constraintResult("$input", () =>
    operation(...args),
  );
}
