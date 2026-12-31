import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRelayBaton } from "../../models/sport/equipment/AutoMovieArchetypeRelayBaton";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { RELAY_BATON_COLOR } from "../sport-implements/RELAY_BATON_COLOR";
import { RELAY_BATON_REFERENCE } from "../sport-implements/RELAY_BATON_REFERENCE";
import { SPORT_DRESSES } from "../sport-implements/SPORT_DRESSES";
import { dressOf } from "./dressOf";

/** A smooth round tube standing on its back end, open at both. */
export function declareRelayBatonPart({
  length = RELAY_BATON_REFERENCE.length,
  diameter = RELAY_BATON_REFERENCE.diameter,
  wall = RELAY_BATON_REFERENCE.wall,
  // The least that the rule admits.
  massKg = 0.05,
  material = "aluminium",
  color = RELAY_BATON_COLOR,
  drawing = dressOf(SPORT_DRESSES.relayBaton, "tube"),
}: AutoMovieArchetypeRelayBaton.IPartParams = {}): IAutoMoviePartAssembly {
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const mouth: IStandingBodies.ISite["surface"] = { type: "round", radius };
  const front: IStandingBodies.ISite = { at: [0, length, 0], surface: mouth };
  const back: IStandingBodies.ISite = { turn: PART_FRAMES.Y_TO_NEG_Y, surface: mouth };
  return declareStandingBodies({
    base: "baton",
    bodies: {
      baton: {
        solids: {
          tube: {
            shape: roundRod(length, radius, radius, MEASURE.less(radius, wall)),
            material,
            color,
            weight: { type: "measured", kg: massKg },
            drawing,
          },
        },
        sites: {
          grip: {
            at: [0, MEASURE.times(0.5, length), 0],
            turn: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
            surface: { type: "span", length, radius },
            holds: { turnX: { type: "open" } },
          },
          front,
          back,
          frontTip: front,
          backTip: back,
        },
      },
    },
  });
}
