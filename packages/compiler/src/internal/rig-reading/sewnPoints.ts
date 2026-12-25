import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Number the points of a worn cloth, one for all particles that something keeps together.
 *
 * The stitches of a piece that lies on another one and a closure that is shut each join two
 * particles, which lie apart by no more than the thickness of the cloth. As one point they
 * need no force that holds them. Without either each particle is its own point.
 *
 * @param shut Ids of the closures that are shut.
 * @returns The point of each particle.
 */
export function sewnPoints(
  { closures = [], masses, overlays = [], particles }: Pick<IAutoMovieGarmentTopology, "closures" | "masses" | "overlays" | "particles">,
  shut: readonly string[],
): readonly number[] {
  const joins: readonly (readonly [number, number])[] = [
    ...overlays.flatMap(({ above, below }) => above.map((
      row,
      index,
    ): readonly [number, number] => [row, below[index]!])),
    ...closures.filter(({ id }) => shut.includes(id)).map((
      { left, right },
    ): readonly [number, number] => [left, right]),
  ];
  const least: readonly number[] = AutoMovieGeometryDisjointSetOperations.labelDisjointSet(
    masses.length,
    joins.map(([one, other]): readonly [number, number] => [
      particles[one]!,
      particles[other]!,
    ]),
  );
  const numbers: Map<number, number> = new Map();
  return least.map((particle) => {
    const point: number = numbers.get(particle) ?? numbers.size;
    numbers.set(particle, point);
    return point;
  });
}
