import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import type { IArmourShell } from "./IArmourShell";

/**
 * A cabasset's bowl as a share of its brim's width and depth, a coarse authoring
 * choice, not a museum measurement.
 */
const BOWL: number = 3 / 4;

/**
 * A brimmed helmet: a bowl over the head and a level brim under its base.
 *
 * A catalogue piece fills its record's height, width and depth. A fitted one has
 * a round bowl, its pad's inner side on the head, and a round brim as broad as
 * the record is deep.
 *
 * @param measure The wearer's measures in metres; absent for a catalogue piece.
 */
export function declareBrimmedHelmet(
  values: Readonly<Record<AutoMovieArchetypeArmour.Dimension, number>>,
  measure: IAutoMovieBodyMeasure | undefined,
): IArmourShell {
  const { height, width, depth, thickness, pad } = values;
  const fitted: boolean = measure !== undefined;
  const ball: number | undefined =
    measure === undefined
      ? undefined
      : measure.headRadius + pad + thickness;
  const radii =
    ball === undefined
      ? {
          x: (BOWL / 2) * width,
          y: height - thickness,
          z: (BOWL / 2) * depth,
        }
      : { x: ball, y: ball, z: ball };
  const under = (radius: number): number => radius - thickness;
  const base = { x: under(radii.x), z: under(radii.z) };
  return {
    parts: [
      {
        id: "bowl",
        ...ARMOUR_PLATE,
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
      {
        id: "brim",
        ...ARMOUR_PLATE,
        shape: fitted
          ? {
              type: "tube",
              segments: 16,
              radii: "face",
              stations: [
                { y: 0, outer: 0.5 * depth, inner: base.x },
                { y: thickness, outer: 0.5 * depth, inner: base.x },
              ],
            }
          : {
              type: "loft",
              closed: true,
              outer: [0, thickness].map((y) => ({
                y,
                radius: {
                  x: 0.5 * width,
                  z: 0.5 * depth,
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
              parent: { part: null, offset: { y: 0.5 * height } },
              child: { part: "bowl", align: { y: "max" } },
            } as const,
          ]),
      {
        parent: { part: "bowl", align: { y: "min" } },
        child: { part: "brim", align: { y: "max" } },
      },
    ],
    derived: fitted
      ? {
          height: radii.y + thickness,
          width: depth,
        }
      : {},
  };
}
