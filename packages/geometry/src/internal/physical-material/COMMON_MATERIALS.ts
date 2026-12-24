import type {
  IAutoMovieModelFriction,
  IAutoMovieModelSubstance,
} from "@automovie/interface";

/** Dry coefficients from OpenStax University Physics Volume 1, Table 6.1. */
const TABLE = "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction";
const dry = (
  against: string,
  still: number,
  kinetic: number,
): IAutoMovieModelFriction =>
  ({ against, static: still, kinetic, source: TABLE });

const material = (
  id: string, acoustic?: IAutoMovieModelSubstance["acoustic"], friction?: readonly IAutoMovieModelFriction[],
): [string, IAutoMovieModelSubstance] =>
  [
    id,
    {
      id,
      ...(acoustic === undefined ? {} : { acoustic }),
      ...(friction === undefined ? {} : { friction }),
    },
  ];

/**
 * The common materials by identifier. Each states only what is known of it: a
 * friction pair of the table once, on one of its two materials, and the struck
 * class that the acoustic contract names for it.
 */
export const COMMON_MATERIALS: Readonly<Record<string, IAutoMovieModelSubstance>> = Object.fromEntries(
  [
    material("rubber", "soft", [dry("concrete", 1, 0.7)]),
    material("wood", "wood", [dry("wood", 0.5, 0.3)]),
    material("steel", "metal", [
      dry("steel", 0.6, 0.3),
      dry("teflon", 0.04, 0.04),
      dry("ice", 0.04, 0.02),
    ]),
    material("ice", undefined, [dry("ice", 0.1, 0.03)]),
    material("glass", "glass"),
    material("plastic", "plastic"),
    material("teflon", "plastic"),
    material("foam", "soft"),
    material("fabric", "soft"),
    material("felt", "soft"),
    material("skin", "soft"),
    material("iron", "metal"),
    material("lead", "metal"),
    material("aluminium", "metal"),
    material("stone", "stone"),
    material("ceramic", "stone"),
    material("concrete", "stone"),
    material("brick", "stone"),
    material("asphalt"),
    material("composite"),
    material("food"),
    material("hoof"),
    material("leather"),
    material("paper"),
    material("sole"),
    material("wax"),
  ],
);
