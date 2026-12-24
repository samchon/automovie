import type {
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IReadSource } from "./IReadSource";
import { addBodyEnds } from "./addBodyEnds";
import { solidLinks } from "./solidLinks";

/** Add the links whose solids belong to a group, and tell of which bodies the load counts too. */
export function addSetEnds(
  staging: IAutoMovieResolvedStaging,
  carried: Set<number>,
  source: IReadSource,
  set: IAutoMovieResolvedSet,
): void {
  for (const { body, links, solids } of set.parts) {
    const { rig } = staging.bodies[body]!;
    const owners: readonly number[] = rig.rig.links.flatMap(
      ({ id, solids: own }): readonly number[] => {
        const link: number = own.length > 0
          ? rig.links.findIndex((one): boolean => one.id === id)
          : -1;
        return own.map((): number => link);
      },
    );
    addBodyEnds(source, body, new Set<number>([
      ...solidLinks(rig).filter((link: number): boolean => links.includes(link)),
      ...Array.from(solids, (solid: number): number => owners[solid]!),
    ]));
    if (set.carried) carried.add(body);
  }
}
