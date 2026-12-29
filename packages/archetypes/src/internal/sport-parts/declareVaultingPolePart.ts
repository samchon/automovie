import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingPole } from "../../models/sport/equipment/AutoMovieArchetypeVaultingPole";
import { builtCount } from "../authored-measures/builtCount";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { flexingRod } from "../part-templates/flexingRod";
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
  const top: number = length - hold;
  const stated: number = input.links ?? Math.ceil(top / LINK);
  const links: number = builtCount(stated, 1);
  if (links === 0)
    return declareStandingBodies({
      base: "pole",
      bodies: { pole: {} },
      counts: { links: { count: stated, least: 1, reason: "The pole needs a shaft." } },
    });
  const radius: IStandingBodies.Measure = M.times(0.5, diameter);
  const pole = flexingRod({
    name: "bend",
    on: "pole",
    foot: 0,
    top,
    end: length,
    links,
    turn,
    radius,
    matter: {
      material: "composite",
      color: input.colors?.pole ?? SPORT_COLORS.vaultingPole.pole,
      weight: { type: "allocated" },
      drawing: ROUND_DRESSES.bar,
    },
  });
  const upper: number = top - handLength / 2;
  const sites: Record<string, Record<string, IStandingBodies.ISite>> = {};
  const lay = (name: string, height: number, site: IStandingBodies.ISite): void => {
    const link: number = Math.floor((height * links) / top) + 1;
    (sites[link < links ? `bendLink${link}` : "pole"] ??= {})[name] = site;
  };
  lay("tip", 0, {
    turn: PART_FRAMES.Y_TO_NEG_Y,
    surface: { type: "round", radius },
  });
  for (const [name, at, span] of [
    ["topGrip", upper, handLength],
    ["lowerGrip", upper - spacing, handLength],
    ["shaftGrip", length / 2, length],
  ] as const)
    lay(name, at, roundGrip([0, at, 0], span, radius));
  return declareStandingBodies({
    base: "pole",
    bodies: Object.fromEntries(
      Object.entries({
        pole: { solids: { rod: { ...pole.held, drawing: APPARATUS_DRESSES.grip } } },
        ...pole.bodies,
      }).map(
        ([name, body]) => [name, { ...body, sites: sites[name] ?? {} }],
      ),
    ),
    joints: pole.joints,
    totalKg: massKg,
  });
}
