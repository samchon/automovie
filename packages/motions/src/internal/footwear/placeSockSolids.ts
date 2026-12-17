import type { AutoMovieCorePhysicsGjkTypes } from "@automovie/core";

import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockFaceScreen } from "./ISockFaceScreen";
import type { ISockObservedSolid } from "./ISockObservedSolid";

/**
 * Place and admit each screened limb solid once over a sock passage.
 *
 * A solid is placed at a displayed second only when a screened face reaches
 * it there, however many faces and intervals do.
 *
 * @param observed Every displayed second's limb solids, by probe.
 * @param screens Every interval's screened faces.
 * @returns The admitted solids by displayed second, then by probe.
 */
export function placeSockSolids(
  probes: readonly ISockFaceProbe[],
  observed: readonly (readonly ISockObservedSolid[])[],
  screens: readonly ISockFaceScreen[],
  admit: AutoMovieCorePhysicsGjkTypes.IAdmittedQueries["admit"],
): (AutoMovieCorePhysicsGjkTypes.IAdmittedSolid | undefined)[][] {
  const reached: boolean[][] = observed.map((solids): boolean[] =>
    solids.map((): boolean => false),
  );
  for (const { pairs } of screens)
    for (const { probe, observation } of pairs)
      reached[observation]![probe] = true;
  return observed.map(
    (
      solids,
      observation,
    ): (AutoMovieCorePhysicsGjkTypes.IAdmittedSolid | undefined)[] =>
      solids.map((limb, probe) =>
        reached[observation]![probe]
          ? admit(probes[probe]!.placeSolid(limb.pose))
          : undefined,
      ),
  );
}
