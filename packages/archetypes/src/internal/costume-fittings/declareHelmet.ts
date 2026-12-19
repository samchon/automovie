import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieModelElement,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";
import { DIFFERENCE } from "../model-laws/DIFFERENCE";
import { HALF } from "../model-laws/HALF";
import { TWICE } from "../model-laws/TWICE";
import { ARMOUR_PLATE } from "./ARMOUR_PLATE";
import { HELMET_COVER } from "./HELMET_COVER";
import type { IArmourShell } from "./IArmourShell";

/** Degrees one facet of a bowl spans, along and round it. */
const FACET: number = 22.5;

/** Facets round the head. */
const FACETS: number = 16;

/**
 * The bowl's height over its rise: the courses end 45 degrees below the widest
 * level, sqrt(1/2) of the bowl's rise under it.
 */
const COURSED: number = 1 + Math.SQRT1_2;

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
      : AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { head: 1 } },
              { factor: 1, powers: { pad: 1 } },
              { factor: 1, powers: { thickness: 1 } },
            ],
          },
          { head: measure.headRadius, pad, thickness },
        );
  const radii =
    ball === undefined
      ? {
          x: AutoMovieCoreModelCompiler.derive(HALF, { a: width }),
          y: AutoMovieCoreModelCompiler.derive(
            { terms: [{ factor: 1, powers: { height: { power: 1, per: COURSED } } }] },
            { height },
          ),
          z: AutoMovieCoreModelCompiler.derive(HALF, { a: depth }),
        }
      : { x: ball, y: ball, z: ball };
  const cover = HELMET_COVER[model];
  /** The facets an arc of degrees spans. */
  const facets = (span: { from: number; to: number }): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { arc: { power: 1, per: FACET } } }] },
      {
        arc: AutoMovieCoreModelCompiler.derive(DIFFERENCE, {
          a: span.to,
          b: span.from,
        }),
      },
    );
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
      latitudes: facets(latitude),
      longitudes: arc === null ? FACETS : facets(arc),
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
              parent: {
                part: null,
                offset: {
                  y: AutoMovieCoreModelCompiler.derive(HALF, { a: height }),
                },
              },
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
            height: AutoMovieCoreModelCompiler.derive(
              { terms: [{ factor: COURSED, powers: { ball: 1 } }] },
              { ball },
            ),
            width: AutoMovieCoreModelCompiler.derive(TWICE, { a: ball }),
            depth: AutoMovieCoreModelCompiler.derive(TWICE, { a: ball }),
          },
  };
}
