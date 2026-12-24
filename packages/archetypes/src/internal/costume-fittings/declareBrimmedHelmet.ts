import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import type { IArmourShell } from "./IArmourShell";
import { armourPadding } from "./armourPadding";

/** The fitted crown clears the padded head and keeps the record's brim depth. */
export function declareBrimmedHelmet(
  fitted: boolean,
  build: AutoMovieArchetypeArmour.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeArmour.Colored, string>>,
): IArmourShell {
  const plate = { color: colors.plate, surface: "steel" } as const;
  const thickness = { dimension: "thickness" } as const;
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const ball = { dimension: "shellRadius" } as const;
  const bowl = (size: IArmourShell.Length): IArmourShell.Length =>
    ({ operator: "*", left: build.crown, right: size });
  const under = (radius: IArmourShell.Length): IArmourShell.Length =>
    ({ operator: "-", left: radius, right: thickness });
  const radii = fitted
    ? { x: ball, y: ball, z: ball }
    : { x: bowl(width), y: under(height), z: bowl(depth) };
  const base = { x: under(radii.x), z: under(radii.z) };
  const halfDepth = { operator: "*", left: 0.5, right: depth } as const;
  return {
    parts: [
      {
        id: "bowl",
        ...plate,
        shape: {
          type: "dome",
          radii,
          wall: thickness,
          latitude: { from: 0, to: 90 },
          latitudes: 4,
          longitudes: 16,
          touch: fitted ? "face" : "vertex",
        },
      },
      ...(fitted ? [armourPadding(build, colors.padding)] : []),
      {
        id: "brim",
        ...plate,
        shape: fitted
          ? {
              type: "tube",
              segments: 16,
              radii: "face",
              stations: [
                { y: 0, outer: halfDepth, inner: base.x },
                { y: thickness, outer: halfDepth, inner: base.x },
              ],
            }
          : {
              type: "loft",
              closed: true,
              outer: [0, thickness].map((y) => ({
                y,
                radius: {
                  x: { operator: "*" as const, left: 0.5, right: width },
                  z: halfDepth,
                },
                segments: 16,
              })),
              inner: [0, thickness].map((y) => ({
                y,
                radius: base,
                segments: 16,
              })),
            },
      },
    ],
    connections: [
      ...(fitted
        ? []
        : [
            {
              parent: {
                part: null,
                offset: {
                  y: { operator: "*", left: 0.5, right: height },
                },
              },
              child: { part: "bowl", align: { y: "max" } },
            } as const,
          ]),
      ...(fitted
        ? [{ parent: { part: "bowl" }, child: { part: "padding" } }]
        : []),
      {
        parent: { part: "bowl", align: { y: "min" } },
        child: { part: "brim", align: { y: "max" } },
      },
    ],
  };
}
