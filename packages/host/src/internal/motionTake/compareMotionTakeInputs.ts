import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionTake,
} from "@automovie/interface";

import { motionTakeConstraint } from "./motionTakeConstraint";

/**
 * Name every input of a saved take that is another one today: its module, its
 * files, its providers and its seeds. An input that one side lacks is `absent`
 * there.
 */
export function compareMotionTakeInputs(
  saved: Pick<IAutoMovieMotionTake, "source" | "provenance">,
  present: Pick<IAutoMovieMotionTake, "source" | "provenance">,
): IAutoMovieConstraintError[] {
  const before: Map<string, string> = listMotionTakeInputs(saved);
  const after: Map<string, string> = listMotionTakeInputs(present);
  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((subject: string): boolean => before.get(subject) !== after.get(subject))
    .map((subject: string): IAutoMovieConstraintError => {
      const was: string = before.get(subject) ?? "absent";
      const is: string = after.get(subject) ?? "absent";
      return motionTakeConstraint(
        `$artifact.${subject}`,
        is,
        `The saved input, ${was}.`,
        `take-provenance: ${subject} changed since save from ${was} to ${is}`,
        "Restore the saved input, or save a new take from the present one.",
      );
    });
}

/** Every input of a take with its identity, by the place that records it. */
function listMotionTakeInputs({
  source,
  provenance,
}: Pick<IAutoMovieMotionTake, "source" | "provenance">): Map<string, string> {
  return new Map([
    ["source.module", source.module],
    ["source.export", source.export],
    ...provenance.files.map(({ path, sha256 }): [string, string] => [
      `provenance.files[${path}].sha256`,
      sha256,
    ]),
    ...provenance.providers.map(({ id, version }): [string, string] => [
      `provenance.providers[${id}].version`,
      version,
    ]),
    ...provenance.seeds.map(({ id, value }): [string, string] => [
      `provenance.seeds[${id}].value`,
      value,
    ]),
  ]);
}
