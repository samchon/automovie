import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { socialActCase } from "./socialActCase";

/** The wine glass `glass-<subject>` that somebody holds by its body from the first second. */
export function heldWineGlass(subject: string, side: AutoMovieHumanSide): IAutoMovieMotionPerformance.IProp {
  const id = `glass-${subject}`;
  return {
    ...socialActCase.loose(id, AutoMovieArchetypeDrinkware.create({
      location: here(), id, kind: "wineGlass", mass: 0.18, wall: 0.002,
    }, 1), socialActCase.at(0, 0, 0)),
    held: { subject, side, site: "body" },
  };
}
