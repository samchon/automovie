import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../models/gym/AutoMovieArchetypeWoodenDummy";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWoodenDummy.Dimension, number>
  >;
  const { height, diameter, shoulder, mass } = values;
  const color: string = "#7a4a26";
  const radius: number = 0.025;
  const thigh: number = 1.4 * radius;
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeWoodenDummy.Dimension>[]
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, values);
  // The middle arm and the leg hang their stated drops below the upper arms.
  const below = (drop: number): number =>
    sum({ factor: 1, powers: { shoulder: 1 } }, { factor: -drop });
  const middle: number = below(WOODEN_DUMMY_UPPER_TO_MIDDLE);
  const knee: number = below(
    WOODEN_DUMMY_UPPER_TO_MIDDLE + WOODEN_DUMMY_MIDDLE_TO_LEG,
  );
  // The arms' ends and the foot, forward of the trunk's face.
  const reach: number = sum(
    { factor: 1 / 2, powers: { diameter: 1 } },
    { factor: 1, powers: { arm: 1 } },
  );
  const foot: number = sum(
    { factor: 1 / 2, powers: { diameter: 1 } },
    { factor: 1, powers: { leg: 1 } },
  );
  const bend: number = sum(
    { factor: 0.55 / 2, powers: { diameter: 1 } },
    { factor: 0.55, powers: { leg: 1 } },
  );
  const along = { x: 1, y: 0, z: 0 };
  // The upper arms leave the trunk 6 cm off its middle and splay to 12 cm.
  const arms = [
    { name: "armLeft", from: 0.06, to: 0.12, y: shoulder, drop: 0 },
    { name: "armRight", from: -0.06, to: -0.12, y: shoulder, drop: 0 },
    {
      name: "armMiddle",
      from: 0,
      to: 0,
      y: middle,
      drop: WOODEN_DUMMY_UPPER_TO_MIDDLE,
    },
  ] as const;
  return {
    id,
    name: "wooden dummy",
    dimensions,
    parts: [
      {
        id: "trunk",
        color,
        shape: {
          type: "cylinder",
          radius: sum({ factor: 1 / 2, powers: { diameter: 1 } }),
          height,
        },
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
          to: { part: null, offset: { y: knee, z: bend } },
        },
      },
      {
        id: "legLower",
        color,
        shape: {
          type: "strut",
          radius: thigh,
          from: { part: null, offset: { y: knee, z: bend } },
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
          offset: {
            y: below(WOODEN_DUMMY_UPPER_TO_MIDDLE / 2),
            z: sum({ factor: 1 / 2, powers: { diameter: 1 } }),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along },
        },
        width: diameter,
        depth: diameter,
      },
      ...arms.map(
        ({
          name,
          to,
          drop,
        }): IAutoMovieModelSite<AutoMovieArchetypeWoodenDummy.Affordance> => ({
          id: name,
          kind: "surface",
          at: {
            part: null,
            offset: {
              x: to,
              y: below(drop - radius),
              z: sum(
                { factor: 1 / 2, powers: { diameter: 1 } },
                { factor: 1, powers: { arm: 1 } },
                { factor: -0.05 },
              ),
            },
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
          offset: {
            y: knee,
            z: sum(
              { factor: 0.55 / 2, powers: { diameter: 1 } },
              { factor: 0.55, powers: { leg: 1 } },
              { factor: thigh },
            ),
          },
          facing: { out: { x: 0, y: 0.4, z: 1 }, along },
        },
        width: 2 * thigh,
        depth: 2 * thigh,
      },
    ],
    physics: { mass, material: "wood" },
  };
}
