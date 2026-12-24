import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { touching } from "../contact-surfaces/touching";
import { WORN_PROP_DRAW_BANDS } from "../wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { HAT_BUILD } from "./HAT_BUILD";
import { hatPinch } from "./hatPinch";
import { hatSeat } from "./hatSeat";
import { hatStyleChoice } from "./hatStyleChoice";

type Dimension = AutoMovieArchetypeHat.Dimension;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** One of the felt maker's ranges, on the sizes that the author states. */
const kept = (
  size: "headRound" | "brim",
  terms: Partial<Record<Dimension, number>>,
): IAutoMovieModelConstraint<Dimension>[] => {
  const band = WORN_PROP_DRAW_BANDS.hat[size];
  return band === undefined
    ? []
    : [{ terms, minimum: band.minimum, maximum: band.maximum, reason: band.source }];
};

/** A felt hat standing on its round brim, the crown toward `+Y`. */
export function createBrimHat(
  params: AutoMovieArchetypeHat.IBrimHat,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHat.Affordance, Dimension> {
  const build = { ...HAT_BUILD.brimHat, ...params.build };
  const height = quantity("height");
  const thickness = quantity("thickness");
  const rim = scaled(0.5, quantity("width"));
  const crown = scaled(0.5, quantity("depth"));
  const inside = difference(crown, thickness);
  const top = scaled(0.5 * build.taper, quantity("depth"));
  const seat = difference(height, thickness);
  const inset = difference(rim, build.pinch);
  const lip = scaled(0.5, thickness);
  const look = { color: "#3a3d42", surface: "fabric" } as const;
  /** A round of the hat at one height. */
  const round = (y: Amount, radius: Amount) => ({ y, radius, segments: 32 });
  return {
    type: "model",
    id: params.id ?? "wearable",
    location: params.location,
    name: "hat",
    draw: {
      family: "hat",
      units: WORN_PROP_DRAW_UNITS,
      seed,
      fixed: params,
      limits: authoredLimits<Dimension>(WORN_PROP_DRAW_UNITS, {
        width: "The brim has a width.",
        depth: "The crown goes round a head.",
        thickness: "The felt has a thickness.",
        mass: "A hat has a weight.",
      }),
      laws: {
        headRound: scaled(Math.PI, quantity<Dimension>("depth")),
        brim: scaled(0.5, difference(quantity<Dimension>("width"), quantity("depth"))),
      },
      choices: {
        style: hatStyleChoice(params.style, [
          "width",
          "depth",
          "height",
          "headRound",
          "brim",
          "thickness",
          "mass",
        ]),
        sizes: specimenChoice<Dimension>(
          params.sizes,
          { height: WORN_PROP_DRAW_BANDS.hat.height },
          WORN_PROP_DRAW_UNITS,
        ),
      },
      constraints: [
        ...(params.sizes === "specimen"
          ? []
          : [
              ...kept("headRound", { depth: Math.PI }),
              ...kept("brim", { width: 0.5, depth: -0.5 }),
            ]),
        {
          terms: { width: 1, depth: -1 },
          minimum: 2 * build.pinch,
          reason: "Leave a pinch on each side of the brim.",
        },
        {
          terms: { height: 1, thickness: -2 },
          minimum: 0,
          reason: "The crown wall lies between brim and top.",
        },
        {
          terms: { depth: Math.min(1, build.taper), thickness: -4 },
          minimum: 0,
          reason: "The crown wall leaves room for a head.",
        },
      ],
    },
    parts: [
      {
        id: "brim",
        shape: {
          type: "loft",
          closed: true,
          outer: [round(0, rim), round(thickness, rim)],
          inner: [round(0, inside), round(thickness, inside)],
        },
        ...look,
      },
      {
        id: "crown",
        shape: {
          type: "loft",
          closed: true,
          outer: [round(thickness, crown), round(seat, top)],
          inner: [
            round(thickness, inside),
            round(seat, difference(top, thickness)),
          ],
        },
        ...look,
      },
      {
        id: "top",
        shape: { type: "loft", outer: [round(seat, top), round(height, top)] },
        ...look,
      },
    ],
    sites: touching([
      hatPinch(
        "hold",
        {
          part: null,
          offset: { x: scaled(-1, inset), y: lip },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        thickness,
      ),
      hatPinch(
        "leftBrim",
        {
          part: null,
          offset: { x: inset, y: lip },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        thickness,
      ),
      hatPinch(
        "frontBrim",
        {
          part: null,
          offset: { y: lip, z: inset },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        thickness,
      ),
      ...hatSeat(inside),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "felt",
      acoustic: "soft",
    },
  };
}
