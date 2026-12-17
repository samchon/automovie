import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../gym/AutoMovieArchetypeWoodenDummy";
import { WOODEN_DUMMY_MIDDLE_TO_LEG } from "./WOODEN_DUMMY_MIDDLE_TO_LEG";
import { WOODEN_DUMMY_UPPER_TO_MIDDLE } from "./WOODEN_DUMMY_UPPER_TO_MIDDLE";

/**
 * An upright trunk with two upper arms, a middle arm below them and one leg
 * that leaves the trunk level and bends down to the floor, all toward `+Z`.
 */
export function declareWoodenDummy(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeWoodenDummy.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodenDummy.Affordance,
  AutoMovieArchetypeWoodenDummy.Dimension
> {
  const { height, diameter, arm, leg, shoulder, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeWoodenDummy.Dimension, number>
    >;
  const color: string = "#7a4a26";
  const radius: number = 0.025;
  const thigh: number = 1.4 * radius;
  const middle: number = shoulder - WOODEN_DUMMY_UPPER_TO_MIDDLE;
  const knee: number = middle - WOODEN_DUMMY_MIDDLE_TO_LEG;
  const reach: number = diameter / 2 + arm;
  const foot: number = diameter / 2 + leg;
  const along = { x: 1, y: 0, z: 0 };
  // The upper arms leave the trunk 6 cm off its middle and splay to 12 cm.
  const arms = [
    { name: "armLeft", from: 0.06, to: 0.12, y: shoulder },
    { name: "armRight", from: -0.06, to: -0.12, y: shoulder },
    { name: "armMiddle", from: 0, to: 0, y: middle },
  ] as const;
  return {
    id,
    name: "wooden dummy",
    dimensions,
    parts: [
      {
        id: "trunk",
        color,
        shape: { type: "cylinder", radius: diameter / 2, height },
      },
      ...arms.map(
        ({ name, from, to, y }): IAutoMovieModelElement => ({
          id: name,
          color,
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: { x: from, y } },
            to: { part: null, offset: { x: to, y, z: reach } },
          },
        }),
      ),
      {
        id: "legUpper",
        color,
        shape: {
          type: "strut",
          radius: thigh,
          from: { part: null, offset: { y: knee } },
          to: { part: null, offset: { y: knee, z: 0.55 * foot } },
        },
      },
      {
        id: "legLower",
        color,
        shape: {
          type: "strut",
          radius: thigh,
          from: { part: null, offset: { y: knee, z: 0.55 * foot } },
          to: { part: null, offset: { z: foot } },
          // Its flat end's rim, not its axis, meets the floor.
          rim: "to",
        },
      },
    ],
    connections: [
      {
        // The trunk rises from the level of the leg, past the upper arms.
        parent: { part: null, offset: { y: knee } },
        child: { part: "trunk", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "trunk",
        kind: "surface",
        at: {
          part: null,
          offset: { y: (shoulder + middle) / 2, z: diameter / 2 },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width: diameter,
        depth: diameter,
      },
      ...arms.map(
        ({
          name,
          to,
          y,
        }): IAutoMovieModelSite<AutoMovieArchetypeWoodenDummy.Affordance> => ({
          id: name,
          kind: "surface",
          at: {
            part: null,
            offset: { x: to, y: y + radius, z: reach - 0.05 },
          },
          width: 2 * radius,
          depth: 2 * radius,
        }),
      ),
      {
        id: "leg",
        kind: "surface",
        at: {
          part: null,
          offset: { y: knee, z: 0.55 * foot + thigh },
          facing: { out: { x: 0, y: 0.4, z: 1 }, along },
        },
        width: 2 * thigh,
        depth: 2 * thigh,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
