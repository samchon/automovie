import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IStated } from "./IStated";
import { ringCoordinates } from "./ringCoordinates";

/**
 * Tell which freedoms some bases state.
 *
 * A coordinate that any key of a base names is stated over the whole time of that base,
 * because the base gives it a value between its keys too. So is one that couplings give from what is
 * stated, as the movement of the bases lays it.
 */
export function statedBy(
  staging: IAutoMovieResolvedStaging,
  bases: readonly number[],
): IStated {
  const roots: Set<number> = new Set();
  const coordinates: Map<number, Set<number>> = new Map();
  for (const number of bases) {
    const { statement, bodies, coordinates: uses } = staging.statements[number]!;
    if (statement.type !== "base") continue;
    const body: number = bodies[0]!;
    if (statement.root !== undefined) roots.add(body);
    const named: Set<number> = coordinates.get(body) ?? new Set();
    coordinates.set(body, named);
    // The values of the keys are the first coordinates that a base names.
    const count: number = statement.keys.reduce(
      (sum, key) => sum + key.values.length,
      0,
    );
    for (const use of uses.slice(0, count))
      for (
      const coordinate of
      use.coordinates
    )
      named.add(coordinate);
  }
  for (const [body, named] of coordinates)
    if (named.size > 0) addGiven(staging.bodies[body]!.rig, named);
  return (body, freedom) => (freedom === "root"
    ? roots.has(body)
    : (coordinates.get(body)?.has(freedom) ?? false));
}

/** Add what the couplings of a rig give from some coordinates. One that is given may lead the next. */
function addGiven(rig: IAutoMovieResolvedRig, named: Set<number>): void {
  const { followersOf, leadersOf } = AutoMovieGeometryRigRoomOperations;
  for (let size: number = -1; size < named.size; ) {
    size = named.size;
    for (const coupling of rig.couplings) {
      for (const follower of followersOf(coupling))
        if (leadersOf(coupling, follower).every((one) => named.has(one)))
          named.add(follower);
      if (coupling.type !== "loop") continue;
      const ring: readonly number[] = ringCoordinates(rig, coupling);
      const left: readonly number[] = ring.filter(
        (one) => !named.has(one) && rig.coordinates[one]!.least < rig.coordinates[one]!.most,
      );
      // A closed ring in a plane gives its last two.
      if (left.length === 2 && ring.some((one) => named.has(one)))
        for (const one of left) named.add(one);
    }
  }
}
