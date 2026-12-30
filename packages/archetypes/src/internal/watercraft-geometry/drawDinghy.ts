import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { DINGHY_BANDS } from "./DINGHY_BANDS";
import { DINGHY_REFERENCE } from "./DINGHY_REFERENCE";
import { DINGHY_UNITS } from "./DINGHY_UNITS";

/**
 * The dinghy's sizes: the published boat's or its author's, and the estimated
 * rest.
 *
 * @reference [RS Sailing Feva Mk2 rigging guide](https://www.rssailing.com/wp-content/uploads/guides/RSFevaRiggingGuideMk2.pdf):
 *   sections 3.14 to 3.18 rigging dimensions.
 */
export function drawDinghy(
  params: AutoMovieArchetypeDinghy.IParams,
  { flat, floor, slide }: AutoMovieArchetypeDinghy.IBuild,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const fitted = params.jib !== "none";
  const { jibClewAhead: _ahead, jibClewHeight: _height, jibSwing: _swing, ...bare } = params;
  const { jibClewAhead: _x, jibClewHeight: _y, jibSwing: _angle, ...hull } = DINGHY_REFERENCE;
  return withReference<Dimension>(
    {
      family: "dinghy",
      units: DINGHY_UNITS,
      seed,
      fixed: fitted ? params : bare,
      bands: DINGHY_BANDS,
      limits: {
        mass: authoredLimit<Dimension>(
          "kg",
          "Supply the complete rigged dinghy mass in kilograms, which neither the maker's specifications nor its rigging guide gives.",
        ),
        ...(params.boom === undefined
          ? {}
          : { boom: authoredLimit<Dimension>("m", "The boom has a length.") }),
        ...(params.mastAhead === undefined
          ? {}
          : { mastAhead: authoredLimit<Dimension>("m", "The mast stands ahead of the middle.") }),
      },
      laws: {
        boom: scaled(0.64, quantity<Dimension>("length")),
        mastAhead: scaled(0.25, quantity<Dimension>("length")),
        // The mainsail is half the rectangle of its boom and luff.
        luff: {
          operator: "/",
          left: scaled(2, quantity<Dimension>("mainArea")),
          right: quantity<Dimension>("boom"),
        },
      },
      constraints: [
        {
          terms: { floorHeight: 1, floorBoard: -1, draft: 1, plank: -1, bilge: -1 },
          minimum: 0,
          reason: "The cockpit floor lies over the hull's chines.",
        },
        {
          terms: { rim: 1, floorHeight: -1 },
          minimum: 0,
          reason: "The hull's sides stand over the cockpit floor.",
        },
        {
          terms: { length: flat.fore, boardAhead: -1, boardChord: -0.5 },
          minimum: slide,
          reason: "The daggerboard's slot lies in the flat of the bottom.",
        },
        {
          terms: { mastAhead: 1, length: scaled<never>(-1, floor.fore.along), mastDiameter: -0.5 },
          minimum: 0,
          reason: "The mast stands ahead of the cockpit.",
        },
        {
          terms: { trunkTop: 1, floorHeight: -1 },
          minimum: 0,
          reason: "The daggerboard's case stands over the cockpit floor.",
        },
        ...(fitted ? [{
          terms: { length: 0.5, mastAhead: -1, jibClewAhead: -1 },
          minimum: 0,
          reason: "The jib stands between the mast and the bow.",
        }] : []),
      ],
      choices: {
        jib: { value: params.jib ?? "fitted", options: { fitted: {}, none: {} } },
      },
    },
    fitted ? DINGHY_REFERENCE : hull,
  );
}

type Dimension = AutoMovieArchetypeDinghy.Dimension;
