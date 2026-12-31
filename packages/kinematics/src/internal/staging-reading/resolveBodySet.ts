import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieBodySet,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import { bodyLayout } from "./bodyLayout";
import { findBody } from "./findBody";

/**
 * Find the solids of a group.
 *
 * @param other The group on the other side, whose bodies an empty list leaves out.
 */
export function resolveBodySet(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { bodies: ids, only, carried = true }: IAutoMovieBodySet,
  other: IAutoMovieBodySet | undefined,
): IAutoMovieResolvedSet {
  const { report, bodies } = reading;
  const named: readonly string[] = ids.length > 0
    ? Array.from(new Set(ids))
    : Array.from(bodies.keys()).filter(
        (id: string): boolean => other?.bodies.includes(id) !== true,
      );
  const numbers: readonly number[] = named.map(
    (id: string): number =>
      findBody(report, bodies, [...segments, "bodies", ids.indexOf(id)], id),
  );
  const parts: readonly { readonly links: Set<number>; readonly solids: Set<number> }[] = numbers.map(
    (body: number) => ({
      links: new Set(only === undefined && body >= 0
        ? (reading.rigs[body]?.links ?? []).map(
            (_, link: number): number => link,
          )
        : []),
      solids: new Set(),
    }),
  );
  /** How many solids stand before those of each link, by body. */
  const before: Map<number, readonly number[]> = new Map();
  const firstOf = (
    own: number,
    { rig }: AutoMovieGeometryRigReadingOperations.IRigLayout,
    link: number,
  ): number => {
    let firsts: readonly number[] | undefined = before.get(own);
    if (firsts === undefined) {
      let sum: number = 0;
      firsts =
        rig.links.map(({ solids }): number => (sum += solids.length) - solids.length);
      before.set(own, firsts);
    }
    return firsts[link]!;
  };
  only?.forEach(({ body: id, part }, index: number): void => {
    const own: number = named.indexOf(id);
    if (own < 0)
      return AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "only", index, "body"], id, "a body of this group", named);
    const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = numbers[own]! < 0 ? null : bodyLayout(reading, numbers[own]!);
    if (layout === null) return;
    const frame = layout.names.frames.get(part);
    const solid = layout.names.solids.get(part);
    if (frame?.kind === "link")
      parts[own]!.links.add(layout.places[frame.index]!);
    else if (solid !== undefined)
      parts[own]!.solids.add(firstOf(own, layout, solid.link) + solid.index);
    else AutoMovieGeometryRigReadingOperations.refuseName(report, [...segments, "only", index, "part"], part, `a link or a solid of "${id}"`, [
      ...layout.rig.links.map((link): string => link.id), ...layout.names.solids.keys(),
    ]);
  });
  return {
    carried,
    parts: parts.map(
      ({ links, solids }, index: number): IAutoMovieResolvedSet.IPart => ({
        body: numbers[index]!,
        links: Int32Array.from(links),
        solids: Int32Array.from(solids),
      }),
    ),
  };
}
