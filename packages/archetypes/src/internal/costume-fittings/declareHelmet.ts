import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelElement,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import { HELMET_COVER } from "./HELMET_COVER";
import type { IArmourShell } from "./IArmourShell";
import { deriveArmourSize } from "./deriveArmourSize";
import { halveArmourSize } from "./halveArmourSize";

/** Degrees one facet of a bowl spans, along and round it. */
const FACET: number = 22.5;

/** Facets round the head. */
const FACETS: number = 16;

/**
 * An open or a closed helmet: a bowl over the head and two courses below it,
 * which leave the face open as the read piece does.
 *
 * A catalogue piece fills its record's height, width and depth, and its gauge is
 * the least across its oval. A fitted one is round, its pad's inner side on the
 * head.
 *
 * @param measure The wearer's measures in metres; absent for a catalogue piece.
 */
export function declareHelmet(
  values: Readonly<Record<AutoMovieArchetypeArmour.Dimension, number>>,
  model: keyof typeof HELMET_COVER,
  measure: IAutoMovieBodyMeasure | undefined,
): IArmourShell {
  const { height, width, depth, thickness, pad } = values;
  const ball: number | undefined =
    measure === undefined
      ? undefined
      : deriveArmourSize(
          [
            { factor: 1, powers: { head: 1 } },
            { factor: 1, powers: { pad: 1 } },
            { factor: 1, powers: { thickness: 1 } },
          ],
          { head: measure.headRadius, pad, thickness },
        );
  const radii =
    ball === undefined
      ? {
          x: halveArmourSize(width),
          // The courses end 45 degrees below the widest level, sqrt(1/2) of the bowl's rise under it.
          y: deriveArmourSize(
            [{ factor: 1 / (1 + Math.SQRT1_2), powers: { height: 1 } }],
            { height },
          ),
          z: halveArmourSize(depth),
        }
      : { x: ball, y: ball, z: ball };
  const cover = HELMET_COVER[model];
  const course = (
    id: string,
    latitude: { from: number; to: number },
    arc: IAutoMovieModelShapeTube.IArc | null,
  ): IAutoMovieModelElement => ({
    id,
    ...ARMOUR_PLATE,
    shape: {
      type: "dome",
      radii,
      wall: thickness,
      latitude,
      latitudes: (latitude.to - latitude.from) / FACET,
      longitudes: arc === null ? FACETS : (arc.to - arc.from) / FACET,
      ...(arc === null ? {} : { arc }),
      touch: ball === undefined ? "vertex" : "face",
    },
  });
  return {
    parts: [
      course("bowl", { from: 0, to: 90 }, null),
      course("upper", { from: -22.5, to: 0 }, cover.upper),
      course("lower", { from: -45, to: -22.5 }, cover.lower),
    ],
    connections: [
      ...(ball === undefined
        ? [
            {
              parent: { part: null, offset: { y: halveArmourSize(height) } },
              child: { part: "bowl", align: { y: "max" } },
            } as const,
          ]
        : []),
      { parent: { part: "bowl" }, child: { part: "upper" } },
      { parent: { part: "bowl" }, child: { part: "lower" } },
    ],
    derived:
      ball === undefined
        ? {}
        : {
            height: deriveArmourSize(
              [{ factor: 1 + Math.SQRT1_2, powers: { ball: 1 } }],
              { ball },
            ),
            width: deriveArmourSize([{ factor: 2, powers: { ball: 1 } }], {
              ball,
            }),
            depth: deriveArmourSize([{ factor: 2, powers: { ball: 1 } }], {
              ball,
            }),
          },
  };
}
