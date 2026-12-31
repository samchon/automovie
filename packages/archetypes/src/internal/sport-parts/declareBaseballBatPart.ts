import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBaseballBat } from "../../models/sport/equipment/AutoMovieArchetypeBaseballBat";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { BASEBALL_BAT_COLORS } from "../stage-prop-geometry/BASEBALL_BAT_COLORS";
import { CLUB_BUILD_MODELS } from "../stage-prop-geometry/CLUB_BUILD_MODELS";
import { CLUB_REFERENCE } from "../stage-prop-geometry/CLUB_REFERENCE";
import { batBarrelForm } from "./batBarrelForm";
import { dressOf } from "./dressOf";
import { roundGrip } from "./roundGrip";

type Measure = IStandingBodies.Measure;

/**
 * A wooden bat that stands on its knob: the slender handle, a taper that widens to the barrel,
 * and the barrel, which may narrow again to its tip.
 *
 * Both hands hold the handle from the top of the knob, one above the other, and never reach
 * the taper.
 */
export function declareBaseballBatPart(
  input: AutoMovieArchetypeBaseballBat.IPartParams = {},
): IAutoMoviePartAssembly {
  const model = CLUB_BUILD_MODELS.bat[input.model ?? "s154"];
  const {
    length = model.length,
    diameter = 0.065,
    handleDiameter = 0.024,
    barrelLength, knobDiameter, knobLength, sweet, tipLength,
    // Estimated: the slender part of a bat ends near three tenths of it.
    handleLength = MEASURE.times(0.3, length),
    tipDiameter = diameter,
    hands = MEASURE.less(handleLength, knobLength),
    massKg = model.mass,
  } = { ...CLUB_REFERENCE.bat, ...input };
  const slim: Measure = MEASURE.times(0.5, handleDiameter);
  const thick: Measure = MEASURE.times(0.5, diameter);
  const tip: Measure = MEASURE.times(0.5, tipDiameter);
  const barrel: Measure = MEASURE.less(length, barrelLength);
  const wood = {
    material: "wood",
    color: input.colors?.wood ?? BASEBALL_BAT_COLORS.wood,
    weight: { type: "allocated" },
  } as const;
  /** A run of both hands' part of the handle, by shares of it. */
  const held = (middle: number, share: number): IStandingBodies.ISite =>
    roundGrip([0, MEASURE.plus(knobLength, MEASURE.times(middle, hands)), 0], MEASURE.times(share, hands), slim);
  return declareStandingBodies({
    base: "bat",
    bodies: {
      bat: {
        solids: {
          knob: {
            ...wood,
            shape: roundRod(knobLength, MEASURE.times(0.5, knobDiameter)),
            drawing: dressOf(SPORT_DRESSES.baseballBat, "knob"),
          },
          handle: {
            ...wood,
            shape: roundRod(MEASURE.less(handleLength, knobLength), slim),
            at: [0, knobLength, 0],
            drawing: dressOf(SPORT_DRESSES.baseballBat, "handle"),
          },
          taper: {
            ...wood,
            shape: roundRod(MEASURE.less(barrel, handleLength), slim, thick),
            at: [0, handleLength, 0],
          },
          barrel: {
            ...wood,
            shape: {
              type: "tube",
              stations: [
                { y: barrel, outer: thick },
                { y: MEASURE.less(length, tipLength), outer: thick },
                { y: length, outer: tip },
              ],
            },
            drawing: batBarrelForm<string>({ length, barrelLength, tipLength, thick, tip }),
          },
        },
        sites: {
          grip: held(0.5, 1),
          primaryGrip: held(0.75, 0.5),
          supportGrip: held(0.25, 0.5),
          face: {
            at: [0, MEASURE.less(length, sweet), thick],
            turn: PART_FRAMES.Y_TO_POS_Z,
            surface: { type: "point" },
          },
        },
      },
    },
    totalKg: massKg,
  });
}
