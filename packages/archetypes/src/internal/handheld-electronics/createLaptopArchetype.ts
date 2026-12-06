import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { createLaptop } from "./createLaptop";

import { AutoMovieArchetypeLaptop } from "../../props/AutoMovieArchetypeLaptop";

/** Build a laptop with a fixed keyboard and a moving display. */
export function createLaptopArchetype(
  params: AutoMovieArchetypeLaptop.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeLaptop.Affordance,
  AutoMovieArchetypeLaptop.Dimension
> {
  return createLaptop<"hinge">(params, seed, (builder, pivot, tilt) => {
    builder.affordance({
      id: "hinge",
      kind: "hinge",
      frame: AutoMovieArchetypeFrame.facing(pivot, { x: 1, y: 0, z: 0 }),
      extent: null,
      travel: tilt,
      parts: ["lid"],
    });
    return "hinge";
  });
}
