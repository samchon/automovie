import type {
  IAutoMovieBodySet,
  IAutoMovieResolvedSet,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { bodyLayout } from "./bodyLayout";
import { findBody } from "./findBody";
import { refuseName } from "./refuseName";

/**
 * Find the solids of a group.
 *
 * @param other The group on the other side, whose bodies an empty list leaves out.
 */
export function resolveBodySet(
  reading: IReading,
  segments: ReadingPath,
  { bodies: ids, only, carried = true }: IAutoMovieBodySet,
  other: IAutoMovieBodySet | undefined,
): IAutoMovieResolvedSet {
  const { report, bodies } = reading;
  const named: readonly string[] = ids.length > 0
    ? ids
    : Array.from(bodies.keys()).filter(
        (id: string): boolean => other?.bodies.includes(id) !== true,
      );
  const numbers: readonly number[] = named.map(
    (id: string, index: number): number =>
      findBody(report, bodies, [...segments, "bodies", index], id),
  );
  const parts: readonly { readonly links: number[]; readonly solids: number[] }[] = numbers.map(
    (body: number) => ({
      links: only === undefined && body >= 0
        ? (reading.rigs[body]?.links ?? []).map(
            (_, link: number): number => link,
          )
        : [],
      solids: [],
    }),
  );
  only?.forEach(({ body: id, part }, index: number): void => {
    const own: number = named.indexOf(id);
    if (own < 0)
      return refuseName(report, [...segments, "only", index, "body"], id, "a body of this group", named);
    const layout: IRigLayout | null = numbers[own]! < 0 ? null : bodyLayout(reading, numbers[own]!);
    if (layout === null) return;
    const frame = layout.names.frames.get(part);
    const solid = layout.names.solids.get(part);
    if (frame?.kind === "link")
      parts[own]!.links.push(layout.places[frame.index]!);
    else if (solid !== undefined)
      parts[own]!.solids.push(layout.rig.links.slice(0, solid.link).reduce((
        sum: number,
        { solids },
      ): number => sum + solids.length, solid.index));
    else refuseName(report, [...segments, "only", index, "part"], part, `a link or a solid of "${id}"`, [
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
