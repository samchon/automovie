import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { ringCoordinates } from "./ringCoordinates";

/**
 * Open with some coordinates all others that the couplings of their rigs move with them.
 *
 * A pose keeps its couplings. One that stays known would so hold those that are open at the value
 * that belongs to its own: a crank could not turn while its slide stands. The coordinate that a latch
 * locks is let go by where the other one is, and does not take it along.
 *
 * @param isClosed Whether something else decides a coordinate, so that it stays known.
 */
export function openTied(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
  isClosed: (body: number, coordinate: number) => boolean,
): readonly IAutoMovieResolvedPart.IUnknown[] {
  return open.map((unknown): IAutoMovieResolvedPart.IUnknown => {
    const { body, coordinates } = unknown;
    const { rig } = bodies[body]!;
    const all: Set<number> = new Set(coordinates);
    const ties: readonly (readonly number[])[] = rig.couplings.map((coupling) =>
      tiedBy(rig, coupling).filter(
        (one) => rig.coordinates[one]!.least < rig.coordinates[one]!.most && !isClosed(body, one),
      ),
    );
    for (let size: number = -1; size < all.size; ) {
      size = all.size;
      for (const tie of ties)
        if (tie.some((one) => all.has(one)))
          for (const one of tie) all.add(one);
    }
    return all.size === coordinates.length
      ? unknown
      : { ...unknown, coordinates: Int32Array.from(all).sort() };
  });
}

/** The coordinates that a coupling moves together. */
function tiedBy(
  rig: IAutoMovieResolvedRig,
  coupling: IAutoMovieResolvedRig.ICoupling,
): readonly number[] {
  switch (coupling.type) {
    case "sum":
      return AutoMovieGeometryRigRoomOperations.coordinatesOf(coupling);
    case "table":
    case "rod":
      return [coupling.leader, coupling.follower];
    case "swing":
      return [coupling.ball, coupling.ball + 1, coupling.follower];
    case "loop":
      return ringCoordinates(rig, coupling);
    case "latch":
      return [];
  }
}
