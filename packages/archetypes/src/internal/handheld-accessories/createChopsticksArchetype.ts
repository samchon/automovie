import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { CHOPSTICKS_SIZE } from "./CHOPSTICKS_SIZE";

const WOOD: string = "#a0743c";

/**
 * Two equal wooden sticks, the lower along `+Z` and the upper turned half the
 * spread above it.
 *
 * Both are held a third of the way along. The closed tips meet at the end of
 * the sticks' rounded stems, one radius inside their length.
 */
export function createChopsticksArchetype(
  params: AutoMovieArchetypeChopsticks.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeChopsticks.Affordance,
  AutoMovieArchetypeChopsticks.Dimension
> {
  const { length, diameter, spread, mass } = CHOPSTICKS_SIZE;
  const radius: number = diameter / 2;
  const fulcrum: number = length / 3;
  const tip: number = length - radius;
  const pivot: number = fulcrum - length / 2;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id,
      name: "chopsticks",
      dimensions: {
        family: "chopsticks",
        values: { length, diameter, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { length: "m", diameter: "m", mass: "kg" },
      },
      parts: [
        {
          id: "lower",
          shape: {
            type: "strut",
            radius,
            from: { part: null },
            to: { part: null, offset: { z: length } },
          },
          color: WOOD,
        },
        {
          id: "upper",
          shape: { type: "cylinder", radius, height: length },
          color: WOOD,
        },
      ],
      connections: [
        {
          // Back from the closed tips to the fulcrum, then open to rest.
          parent: {
            part: null,
            offset: { x: diameter, z: tip },
            turn: { x: spread / 2 },
            reach: { z: fulcrum - tip },
          },
          child: {
            part: "upper",
            offset: { y: pivot },
            turn: { x: spread - 90 },
          },
        },
      ],
      joints: [
        {
          id: "pinch",
          kind: "hinge",
          at: {
            part: "upper",
            offset: { y: pivot },
            facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
          },
          travel: spread,
          carries: ["upper"],
          rides: null,
        },
      ],
      sites: [
        {
          id: "grip",
          kind: "handle",
          symmetry: "none",
          at: {
            part: null,
            offset: { y: radius, z: fulcrum },
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "precision",
          aperture: 3 * diameter,
          length: 0.06,
        },
        {
          // The index pad on the upper stick where it is held, on its side away
          // from the lower stick; it rides the stick's hinge.
          id: "index",
          kind: "surface",
          at: {
            part: "upper",
            align: { x: "max" },
            offset: { y: pivot },
            facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
          },
        },
        {
          id: "tips",
          kind: "socket",
          at: { part: null, offset: { x: radius, z: tip } },
        },
      ],
      physics: { mass, material: "wood" },
    }),
  );
}
