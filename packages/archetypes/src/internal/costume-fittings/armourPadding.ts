import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import type { IArmourShell } from "./IArmourShell";

/** A helmet's lining: the author's pad between the plate and the wearer's head. */
export function armourPadding(
  build: AutoMovieArchetypeArmour.IBuild,
): IArmourShell.Part {
  const inside: IArmourShell.Length = {
    operator: "-",
    left: { dimension: "shellRadius" },
    right: { dimension: "thickness" },
  };
  return {
    id: "padding",
    color: build.paddingColor,
    surface: "felt",
    density: build.lining,
    shape: {
      type: "dome",
      radii: { x: inside, y: inside, z: inside },
      wall: { dimension: "pad" },
      latitude: { from: 0, to: 90 },
      latitudes: 4,
      longitudes: 16,
      touch: "face",
    },
  };
}
