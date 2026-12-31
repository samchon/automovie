import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { MEASURE } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { SPORT_COLORS } from "../sport-implements/SPORT_COLORS";
import { VAULTING_POLE_SERIES } from "../sport-implements/VAULTING_POLE_SERIES";
import { roundGrip } from "./roundGrip";

/** The longest straight link of a bent pole, metres. */
const LINK = 0.2;

/**
 * A round pole that stands on its plant end and bends between that end and the upper hand.
 *
 * What stands above the upper hand stays with the highest link, and each hand goes with the
 * link that it holds at rest.
 *
 * @reference Linthorne 2000, Sports Engineering 3:205-218, "Flexible-pole model": a fibreglass
 *   pole breaks once its ends come nearer than about 60 percent of its length, which an even
 *   arc reaches at 190 degrees.
 */
export function declareVaultingPolePart(
  input: AutoMovieArchetypeVaultingPole.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    length = VAULTING_POLE_SERIES[input.series ?? "235"].length,
    hold = 0.1,
    spacing = 0.45,
    handLength = 0.1,
    diameter = 0.03,
    massKg = 1.5,
    turn = 190,
  } = input;
  const top: IStandingBodies.Measure = MEASURE.less(length, hold);
  const upper: IStandingBodies.Measure = MEASURE.less(top, MEASURE.times(0.5, handLength));
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const pole = declareStandingBodies({
    base: "pole",
    bodies: {
      pole: {
        solids: {
          rod: {
            material: "composite",
            color: input.colors?.pole ?? SPORT_COLORS.vaultingPole.pole,
            weight: { type: "allocated" },
            shape: roundRod(length, radius),
            drawing: APPARATUS_DRESSES.grip,
            sites: {
              tip: { turn: PART_FRAMES.Y_TO_NEG_Y, surface: { type: "round", radius } },
              topGrip: roundGrip([0, upper, 0], handLength, radius),
              lowerGrip: roundGrip([0, MEASURE.less(upper, spacing), 0], handLength, radius),
              shaftGrip: roundGrip([0, MEASURE.times(0.5, length), 0], length, radius),
            },
          },
        },
      },
    },
    totalKg: massKg,
  });
  const bends: NonNullable<IAutoMoviePartAssembly["bends"]> = [{
      form: "free",
      part: "pole/rod",
      bend: {
        id: "bend",
        about: { x: 1, y: 0, z: 0 },
        held: "last",
        length: top,
        turn,
        turnPerLink: true,
        ...(input.links === undefined ? {} : { links: input.links }),
        longest: LINK,
        halvings: 5,
      },
  }];
  if (input.links === undefined) return { ...pole, bends };
  return {
    ...pole,
    groups: [{
      index: "link",
      count: {
        name: "links", value: input.links, least: 1,
        reason: "A vaulting pole has at least one link.",
      },
      atSecond: { bends },
    }],
  };
}
