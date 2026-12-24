import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCandle } from "../../models/props/household/AutoMovieArchetypeCandle";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { limitWithin } from "../authored-measures/limitWithin";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";

type Dimension = AutoMovieArchetypeCandle.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Authored wick of a candle whose author states none: its length and diameter. */
const WICK = { wick: 0.006, wire: 0.002 } as const;

/** A candle standing on its base, its wick out of the wax at the top. */
export function createCandleArchetype(
  params: AutoMovieArchetypeCandle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCandle.Affordance, Dimension> {
  const length: Bind = quantity("length");
  const wick: Bind = quantity("wick");
  const diameter: Bind = quantity("diameter");
  const colors: Readonly<Record<AutoMovieArchetypeCandle.Colored, string>> = {
    ...LIGHT_COLORS.candle,
    ...params.colors,
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "candle",
    draw: {
      family: "light",
      units: LIGHT_UNITS,
      seed,
      fixed: {
        ...params,
        wick: params.wick ?? WICK.wick,
        wire: params.wire ?? WICK.wire,
      },
      limits: {
        length: authoredLimit("m", "The candle has a length."),
        diameter: authoredLimit("m", "The wax has a diameter."),
        wick: limitWithin("m", "length", "The wick stands on wax."),
        wire: limitWithin("m", "diameter", "The wick is thinner than the wax."),
        mass: authoredLimit("kg", "The candle has a mass."),
      },
      choices: {
        parts: foreignSizes(LIGHT_UNITS, [
          "length", "diameter", "wick", "wire", "mass",
        ]),
      },
    },
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: scaled(0.5, diameter),
          from: { part: null },
          to: { part: null, offset: { y: difference(length, wick) } },
        },
        color: colors.wax,
      },
      {
        id: "wick",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("wire")),
          from: { part: "shaft", align: { y: "max" } },
          to: { part: null, offset: { y: length } },
        },
        color: colors.wick,
      },
    ],
    sites: touching([
      {
        // Halfway up the candle, over all the wax that lies evenly round it.
        id: "grip",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, length) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: difference(length, scaled(2, wick)),
      },
      {
        id: "light",
        direction: "along",
        at: { part: "wick", align: { y: "max" } },
      },
    ]),
    physics: { mass: quantity("mass"), material: "wax", acoustic: "soft" },
  };
}
