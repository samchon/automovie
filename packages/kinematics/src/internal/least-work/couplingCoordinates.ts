import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** List the coordinates that a coupling ties together, each once and rising. */
export function couplingCoordinates(
  { links }: IAutoMovieResolvedRig,
  coupling: IAutoMovieResolvedRig.ICoupling,
): number[] {
  if (coupling.type === "sum")
    return rising(AutoMovieGeometryRigRoomOperations.coordinatesOf(coupling));
  if (coupling.type === "table" || coupling.type === "rod")
    return rising([coupling.leader, coupling.follower]);
  if (coupling.type === "swing")
    return rising([coupling.ball, coupling.ball + 1, coupling.follower]);
  if (coupling.type === "latch") return rising([coupling.locked, coupling.by]);
  // A link above both ends carries both, so only those on one of both ways count.
  const way: Set<number> = new Set();
  for (const end of [coupling.a.link, coupling.b.link])
    for (let link: number = end; link >= 0; link = links[link]!.parent)
      if (!way.delete(link)) way.add(link);
  return rising(
    [...way].flatMap((link: number): number[] =>
      Array.from(
        { length: links[link]!.count },
        (_, slot: number): number => links[link]!.first + slot,
      ),
    ),
  );
}

function rising(numbers: Iterable<number>): number[] {
  return [...new Set(numbers)].sort((a: number, b: number): number => a - b);
}
