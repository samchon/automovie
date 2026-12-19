import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { combine } from "../model-laws/combine";
import { SCISSORS_SIZE } from "./SCISSORS_SIZE";

/**
 * A pair of scissors lying flat, closed, its two blades on one pivot at the
 * origin. The upper blade and the thumb's ring turn on the lower blade.
 */
export function createScissorsArchetype(
  params: AutoMovieArchetypeScissors.IParams = {},
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeScissors.Affordance,
  AutoMovieArchetypeScissors.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeScissors.Dimension>({
      family: "scissors",
      units: { length: "m", blade: "m", mass: "kg" },
    });
  if (!dimensions.success) return dimensions;
  const { length, blade, ring, opening, mass } = SCISSORS_SIZE;
  const leaf = { type: "box", width: 0.012, height: 0.002, depth: blade } as const;
  const loop = { type: "box", width: ring, height: 0.004, depth: ring } as const;
  const facing = { out: { x: 0, y: 1, z: 0 }, along: "z" } as const;
  const handle: number = combine([1, blade], [-1, length]);
  return AutoMovieArchetype.compile({
    id: params.id ?? "scissors",
    name: "scissors",
    dimensions: dimensions.value,
    derived: { length, blade, mass },
    parts: [
      { id: "blade-lower", shape: leaf },
      { id: "ring-finger", shape: loop, color: "#20262e" },
      { id: "blade-upper", shape: leaf },
      { id: "ring-thumb", shape: loop, color: "#20262e" },
    ],
    // The two halves slide on each other in the plane of the pivot.
    connections: [
      {
        parent: { part: null, offset: { x: 0.004 } },
        child: { part: "blade-lower", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null, offset: { x: 0.012, z: handle } },
        child: { part: "ring-finger", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null, offset: { x: -0.004 } },
        child: { part: "blade-upper", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { x: -0.012, z: handle } },
        child: { part: "ring-thumb", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "pivot",
        kind: "hinge",
        at: { part: null },
        travel: opening,
        carries: ["blade-upper", "ring-thumb"],
      },
    ],
    sites: [
      {
        id: "fingerRing",
        kind: "handle",
        symmetry: "round",
        at: { part: "ring-finger", facing },
        grip: "precision",
        aperture: ring,
        length: ring,
      },
      {
        id: "thumbRing",
        kind: "handle",
        symmetry: "round",
        at: { part: "ring-thumb", facing },
        grip: "precision",
        aperture: ring,
        length: ring,
      },
      {
        id: "cut",
        kind: "socket",
        at: { part: null, offset: { z: combine([0.5, blade]) } },
      },
      { id: "tip", kind: "socket", at: { part: null, offset: { z: blade } } },
    ],
    physics: { mass, material: "steel" },
  });
}
