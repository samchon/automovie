import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import type { IArmourShell } from "./IArmourShell";
import { armourFacets } from "./armourFacets";

/** A helmet's lining: the author's pad between the plate and the wearer's head. */
export function armourPadding(
  build: AutoMovieArchetypeArmour.IBuild,
  color: string,
): IArmourShell.Part {
  const inside: IArmourShell.Length = {
    operator: "-",
    left: { dimension: "shellRadius" },
    right: { dimension: "thickness" },
  };
  const latitude = { from: 0, to: 90 } as const;
  return {
    id: "padding",
    color,
    surface: "felt",
    density: build.lining,
    shape: {
      type: "dome",
      radii: { x: inside, y: inside, z: inside },
      wall: { dimension: "pad" },
      latitude,
      latitudes: armourFacets(build.facet, latitude),
      longitudes: armourFacets(build.facet, null),
      touch: "face",
    },
  };
}
