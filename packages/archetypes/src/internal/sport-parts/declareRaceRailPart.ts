import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { RACE_RAIL_REFERENCE } from "../track-apparatus/RACE_RAIL_REFERENCE";
import { TRACK_COLORS } from "../track-apparatus/TRACK_COLORS";
import { TRACK_DRESSES } from "../track-apparatus/TRACK_DRESSES";
import { dressOf } from "./dressOf";

/**
 * A rail on posts round an oval of two straights and two half circles.
 *
 * Its home straight runs toward `+Z` at `-X`. Each of the four stretches has posts at its
 * ends and evenly between them, and a turn bends at its posts.
 */
export function declareRaceRailPart(
  input: AutoMovieArchetypeRaceRail.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    lap = RACE_RAIL_REFERENCE.lap, radius = 140, height = 1, post = 0.04, spacing = 8, massKg = 15,
  } = input;
  const color: string = input.colors?.rail ?? TRACK_COLORS.raceRail.rail;
  const drawing = dressOf(TRACK_DRESSES.raceRail, "post");
  const turn: number = Math.PI * radius;
  const straight: number = lap / 2 - turn;
  const [steps, bends]: readonly number[] = [straight, turn].map((length) =>
    Math.ceil(length / spacing));
  const matter = { material: "aluminium", color, weight: { type: "allocated" } } as const;
  const solids: Record<string, IStandingBodies.Solid> = {};
  for (const [name, side] of [["home", -1], ["back", 1]] as const) {
    // From the start of the stretch, the way that the runners go.
    const from: number = (side * straight) / 2;
    if (straight > 0)
      solids[`${name}Rail`] = {
        ...matter,
        shape: roundRod(straight, post),
        at: [side * radius, height, -straight / 2],
        turn: PART_FRAMES.Y_TO_POS_Z,
      };
    solids[`${name}Turn`] = {
      ...matter,
      shape: {
        type: "torus",
        radius,
        tube: post,
        segments: bends!,
        arc: side < 0 ? { from: 0, to: 180 } : { from: 180, to: 360 },
      },
      at: [0, height, -from],
    };
    for (let k = 0; k < steps!; ++k)
      solids[`${name}Post${k}`] = {
        ...matter,
        shape: roundRod(height, post),
        at: [side * radius, 0, from - (side * straight * k) / steps!],
        drawing,
      };
    for (let k = 0; k < bends!; ++k) {
      const angle: number = (180 * k) / bends!;
      solids[`${name}TurnPost${k}`] = {
        ...matter,
        shape: roundRod(height, post),
        at: [
          M.times(side * radius, M.cosine(angle)),
          0,
          M.less(M.times(-side * radius, M.sine(angle)), from),
        ],
        drawing,
      };
    }
  }
  return declareStandingBodies({
    base: "rail",
    bodies: {
      rail: {
        solids,
        sites: { start: { at: [-radius, 0, -straight / 2], surface: { type: "point" } } },
      },
    },
    totalKg: M.times(2 * (Math.max(steps!, 0) + bends!), massKg),
  });
}
