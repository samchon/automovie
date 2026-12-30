import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagedState,
} from "@automovie/interface";

import { sameRigStructure } from "../staging-opening/sameRigStructure";

/**
 * The closed loops of joints that hold nothing any more when a leg begins, by the id of their body.
 *
 * They are those that were open when the body began and those that let go in the legs before.
 *
 * @param state The state at the end of the leg before, or `null` at the first one.
 * @returns The numbers of the couplings, rising. A body whose loops all hold has no entry.
 */
export function openedOf(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  state: IAutoMovieStagedState | null,
): ReadonlyMap<string, readonly number[]> {
  return new Map(
    bodies.flatMap(({ id, rig, start }) => {
      const sample = state?.bodies.find(
        (one) => one.id === id && one.rig.digest === rig.digest && sameRigStructure(one.rig, rig),
      )?.sample;
      const open: ReadonlySet<number> = new Set([
        ...(start?.loose?.opened ?? []),
        ...(sample?.type === "present" ? (sample.opened ?? []) : []),
      ]);
      return open.size === 0
        ? []
        : [[id, [...open].sort((a, b) => a - b)] as const];
    }),
  );
}
