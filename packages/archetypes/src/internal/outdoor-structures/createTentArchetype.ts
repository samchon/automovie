import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { TENT_BANDS } from "./TENT_BANDS";
import { TENT_BUILD } from "./TENT_BUILD";
import { TENT_COLORS } from "./TENT_COLORS";
import { TENT_RIDGE } from "./TENT_RIDGE";
import { TENT_UNITS } from "./TENT_UNITS";
import { declareTent } from "./declareTent";

/** Declare UNHCR's relief family tent, or one of its form in own sizes. */
export function createTentArchetype(
  params: AutoMovieArchetypeTent.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTent.Affordance, Dimension> {
  const { kind, id, location, source, cloth, build, colors, detail, ...fixed } = params;
  const frame = { ...TENT_BUILD, ...build };
  return declareTent(
    {
      family: "tent",
      units: TENT_UNITS,
      seed,
      fixed: { ...fixed, canvas: fixed.canvas ?? CANVAS, poleRadius: frame.pole },
      laws: {
        roofRun: { operator: "*", left: 0.5, right: { dimension: "width" } },
        roofRise: { operator: "-", left: { dimension: "centre" }, right: { dimension: "wall" } },
        ...TENT_RIDGE.laws,
      },
      limits: authoredLimits<Dimension>(TENT_UNITS, {
        canvas: "Every sheet has a thickness.",
      }),
      choices: {
        kind: {
          value: kind,
          options: {
            reliefFamily: {
              choices: {
                source: specimenChoice<Dimension>(
                  source,
                  TENT_BANDS.reliefFamily,
                  TENT_UNITS,
                ),
              },
            },
          },
        },
      },
      constraints: [
        {
          terms: { width: 1, cabinWidth: -1, canvas: -2 },
          minimum: 0,
          reason: "The inner tent stands between the outer tent's side walls.",
        },
        {
          terms: { base: 1, cabinLength: -1, canvas: -2 },
          minimum: 0,
          reason: "The inner tent stands between the outer tent's two ends.",
        },
        {
          terms: { centre: 1, cabinCentre: -1, canvas: -1 },
          minimum: 0,
          reason: "The inner roof hangs below the outer ridge.",
        },
        {
          terms: { wall: 1, cabinWall: -1, canvas: -1 },
          minimum: 0,
          reason: "The inner roof hangs below the outer eaves.",
        },
        {
          terms: { base: 1, ridge: -1 },
          minimum: 0,
          reason: "The vestibules lie beyond the ridge's two ends.",
        },
        // The tolerances of the drawing would let an inner tent reach into the
        // falling cloth of the vestibules. An author's own may reach as far as
        // it stays clear of them.
        ...(source === "specimen"
          ? []
          : [
              {
                terms: { ridge: 1, cabinLength: -1 },
                minimum: 0,
                reason: "The inner tent stands under the outer ridge.",
              },
            ]),
      ],
    },
    location,
    id,
    cloth,
    frame,
    { ...TENT_COLORS, ...colors },
    detail,
  );
}

type Dimension = AutoMovieArchetypeTent.Dimension;

/**
 * Thickness of every sheet where its author states none, metres. Estimated: the
 * specification states 275 to 350 g a square metre and no thickness.
 */
const CANVAS: number = 0.00075;
