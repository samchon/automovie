import type { IArmourShell } from "./IArmourShell";

/**
 * A helmet's lining: the author's pad between the plate and the wearer's head.
 *
 * @param density The lining's density over the plate's.
 */
export function armourPadding(density: number): IArmourShell.Part {
  const inside: IArmourShell.Length = {
    operator: "-",
    left: { dimension: "shellRadius" },
    right: { dimension: "thickness" },
  };
  return {
    id: "padding",
    color: "#8a7a62",
    surface: "felt",
    density,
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
