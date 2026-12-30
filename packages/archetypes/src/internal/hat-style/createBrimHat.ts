import type {
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { roundSize } from "../authored-measures/roundSize";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { WORN_PROP_DRAW_BANDS } from "../wearable-geometry/WORN_PROP_DRAW_BANDS";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { HAT_BUILD } from "./HAT_BUILD";
import { HAT_COLORS } from "./HAT_COLORS";
import { hatPinch } from "./hatPinch";
import { hatSeat } from "./hatSeat";
import { hatStyleChoice } from "./hatStyleChoice";

/** A felt hat standing on its round brim, the crown toward `+Y`. */
export function createBrimHat(
  params: AutoMovieArchetypeHat.IBrimHat,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHat.Affordance, Dimension> {
  const build = { ...HAT_BUILD.brimHat, ...params.build };
  const bands: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    params.sizes === "specimen" ? {} : WORN_PROP_DRAW_BANDS.hat;
  const head = roundSize<Dimension>(
    "depth",
    "headRound",
    WORN_PROP_DRAW_UNITS,
    params,
    {
      bands: bands.headRound === undefined ? {} : { headRound: bands.headRound },
    },
  );
  /** The brim gives the hat's width, unless the author states the width. */
  const byBrim =
    params.width === undefined &&
    (params.brim !== undefined || bands.brim !== undefined);
  /** Coefficients of the crown diameter, in the size the author gives. */
  type Factor = IAutoMovieModelDeclaration.IExpression<never>;
  const across = (factor: Factor): Partial<Record<Dimension, Factor>> => {
    const terms: Partial<Record<Dimension, Factor>> = {};
    for (const [size, share] of Object.entries(head.across))
      terms[size as Dimension] = scaled<never>(factor, share);
    return terms;
  };
  const height = quantity("height");
  const thickness = quantity("thickness");
  const rim = scaled(0.5, quantity("width"));
  const crown = scaled(0.5, quantity("depth"));
  const inside = difference(crown, thickness);
  const top = scaled(scaled<never>(0.5, build.taper), quantity("depth"));
  const seat = difference(height, thickness);
  const inset = difference(rim, build.pinch);
  const lip = scaled(0.5, thickness);
  const { hat: color } = { ...HAT_COLORS.brimHat, ...params.colors };
  const look = { color, surface: "fabric" } as const;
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
      bands: {
        ...head.bands,
        ...(byBrim && bands.brim !== undefined ? { brim: bands.brim } : {}),
      },
      limits: {
        ...authoredLimits<Dimension>(WORN_PROP_DRAW_UNITS, {
          ...(byBrim ? {} : { width: "The brim has a width." }),
          ...(byBrim && bands.brim === undefined
            ? { brim: "The brim stands out of the crown." }
            : {}),
          thickness: "The felt has a thickness.",
          mass: "A hat has a weight.",
        }),
        ...head.limits,
      },
      laws: {
        ...head.laws,
        ...(byBrim
          ? { width: sum(quantity<Dimension>("depth"), scaled(2, quantity<Dimension>("brim"))) }
          : { brim: scaled(0.5, difference(quantity<Dimension>("width"), quantity("depth"))) }),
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
        ...head.constraints,
        ...(params.width !== undefined && params.brim !== undefined
          ? [{
              terms: { width: 0.5, ...across(-0.5) },
              minimum: params.brim,
              maximum: params.brim,
              reason: "The brim extends equally on both sides of the crown.",
            }]
          : []),
        ...(byBrim || bands.brim === undefined
          ? []
          : [
              {
                terms: { width: 0.5, ...across(-0.5) },
                minimum: "value" in bands.brim ? bands.brim.value : bands.brim.minimum,
                maximum: "value" in bands.brim ? bands.brim.value : bands.brim.maximum,
                reason: bands.brim.source,
              },
            ]),
        {
          terms: byBrim ? { brim: 2 } : { width: 1, ...across(-1) },
          minimum: scaled<never>(2, build.pinch),
          reason: "Leave a pinch on each side of the brim.",
        },
        {
          terms: { height: 1, thickness: -2 },
          minimum: 0,
          reason: "The crown wall lies between brim and top.",
        },
        {
          terms: { ...across({ operator: "min", left: 1, right: build.taper }), thickness: -2 },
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
        "grip",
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
      ...hatSeat(inside, build.taper),
    ]),
    physics: {
      mass: quantity("mass"),
      material: "felt",
      acoustic: "soft",
    },
  };
}
type Dimension = AutoMovieArchetypeHat.Dimension;

type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;
