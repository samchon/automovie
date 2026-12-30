import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";

import { traverseEnvironmentEntries } from "./traverseEnvironmentEntries";

/** Keep located faults for incomplete raw declarations read without a compiled environment. */
export function unsupportedReleases(decl: IAutoMovieEnvironmentDeclaration): string[] {
  const faults: string[] = [];
  traverseEnvironmentEntries(decl, ({ entry, path }) => {
    const content = entry.content;
    if (content.type !== "building") return;
    const buildingPath: string = path.join("/");
    for (const level of content.levels) {
      for (const face of ["floor", "ceiling"] as const)
        for (const piece of level[face]?.releases ?? [])
          if (!piece.outline?.length || (face === "ceiling" && level.open))
            faults.push(`${buildingPath}/${level.id}/${face}: Missing slab or outline for ${piece.id}.`);
    }
    for (const roof of content.roofs ?? []) {
      for (const piece of roof.releases ?? [])
        if (!piece.outline?.length || !roof.outline)
          faults.push(`${buildingPath}/roofs/${roof.id}: Missing roof or outline for ${piece.id}.`);
    }
  });
  return faults;
}
