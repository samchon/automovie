import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { tieFreedoms } from "./tieFreedoms";

/**
 * List the coordinates that move when some others do, while those that are stated stay with
 * their statements, rising.
 *
 * A coordinate that a coupling ties to a stated one alone cannot move, and is not among them.
 *
 * @param seeds The coordinates that are to move.
 * @param stated Coordinates whose movement is stated.
 */
export function openCoordinates(
  rig: IAutoMovieResolvedRig,
  seeds: readonly number[],
  stated: ReadonlySet<number>,
): readonly number[] {
  const { coordinatesOf, followersOf, leadersOf } = AutoMovieGeometryRigRoomOperations;
  const led: readonly ILedCoordinate[] = listLedCoordinates(rig);
  /** What a sum gives whose slopes change with its coordinates. */
  const summed: readonly Pick<ILedCoordinate, "follower" | "leaders">[] = rig.couplings.flatMap(
    (coupling) =>
      coupling.type === "sum" && (coupling.tables || coupling.times)
        ? followersOf(coupling).map((follower) => ({
            follower,
            leaders: leadersOf(coupling, follower),
          }))
        : [],
  );
  const ties: readonly (readonly number[])[] = [
    ...rig.couplings.flatMap((coupling): (readonly number[])[] => (coupling.type === "sum" && coupling.least === coupling.most ? [coordinatesOf(coupling)] : [])),
    ...led.map(({ follower, leaders }): readonly number[] => [...leaders, follower]),
    ...rig.shares.filter(({ shares }): boolean => shares !== null).map((
      { coordinates },
    ): number[] => Array.from(coordinates)),
  ];
  // A part assigned zero of a shared turn cannot transmit the tread's turn.
  const fixed = new Set<number>();
  for (const { coordinates, shares } of rig.shares)
    shares?.forEach((share, index) => {
      if (share === 0) fixed.add(coordinates[index]!);
    });
  const isOpen = (coordinate: number): boolean => !stated.has(coordinate) && !fixed.has(coordinate) &&
    rig.coordinates[coordinate]!.least < rig.coordinates[coordinate]!.most;
  const found: Set<number> = new Set(seeds.filter(isOpen));
  for (const one of found)
    for (const tie of ties)
      if (tie.includes(one))
        for (const other of tie) if (isOpen(other)) found.add(other);
  const rest: Float64Array = Float64Array.from(
    rig.coordinates,
    (one): number => one.rest,
  );
  const open: readonly number[] = [...found].sort(
    (a: number, b: number): number => a - b,
  );
  const ways: readonly Float64Array[] = tieFreedoms(rig, rest, open);
  const moving: Set<number> = new Set(
    open.filter((coordinate: number): boolean =>
      ways.some((way: Float64Array): boolean => way[coordinate] !== 0),
    ),
  );
  // A follower may stand still at rest alone, as a slide does at the dead centre of its crank.
  const followed = [...led, ...summed];
  for (const one of moving)
    for (const { follower, leaders } of followed)
      if (leaders.includes(one) && found.has(follower)) moving.add(follower);
  return open.filter((coordinate: number): boolean => moving.has(coordinate));
}
