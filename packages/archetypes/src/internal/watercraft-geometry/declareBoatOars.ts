import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { BOAT_OARLOCK_SWEEP } from "./BOAT_OARLOCK_SWEEP";
import { BOAT_OARS_BLADE_PAINT } from "./BOAT_OARS_BLADE_PAINT";
import { BOAT_OARS_CLEAR } from "./BOAT_OARS_CLEAR";
import { BOAT_OARS_GRIP } from "./BOAT_OARS_GRIP";
import { BOAT_OARS_HANDLE } from "./BOAT_OARS_HANDLE";
import { BOAT_OARS_INBOARD } from "./BOAT_OARS_INBOARD";
import { BOAT_OARS_LOOM } from "./BOAT_OARS_LOOM";
import { BOAT_OARS_RATIO } from "./BOAT_OARS_RATIO";
import { BOAT_OARS_THICKNESS } from "./BOAT_OARS_THICKNESS";
import { BOAT_OARS_WOOD } from "./BOAT_OARS_WOOD";
import { BOAT_RECIPE_LOCK } from "./BOAT_RECIPE_LOCK";

/** The oars' share of a boat's declaration. */
export type BoatOars = Pick<
  IAutoMovieModelDeclaration<AutoMovieArchetypeBoat.Affordance>,
  "parts" | "connections" | "joints" | "sites"
>;

/**
 * Both oars at rest in their oarlocks, square to the boat with the blades at
 * their working depth.
 */
export function declareBoatOars(
  d: Readonly<Record<AutoMovieArchetypeBoat.Dimension, number>>,
): BoatOars {
  const inboard: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { beam: 1 } },
        { factor: BOAT_OARS_INBOARD },
      ],
    },
    { beam: d.beam },
  );
  const outboard: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { inboard: 1, ratio: 1 } },
        { factor: -1, powers: { inboard: 1 } },
      ],
    },
    { inboard, ratio: BOAT_OARS_RATIO },
  );
  const root: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { outboard: 1 } },
        { factor: -1, powers: { blade: 1 } },
      ],
    },
    { outboard, blade: d.bladeLength },
  );
  const wood = { color: BOAT_OARS_WOOD, surface: "wood" } as const;
  const across: number = sumArchetypeTerms([-1, d.beam]);
  const rootHeight: number = sumArchetypeTerms([0.5, d.bladeWidth]);
  const gripStart: number = sumArchetypeTerms([-1, inboard]);
  const gripEnd: number = sumArchetypeTerms([BOAT_OARS_GRIP], [-1, inboard]);
  const sides = (
    [
      ["left", 1],
      ["right", -1],
    ] as const
  ).map(([side, sign]) => {
    // The oarlock stands the lock's height above the gunwale's middle, which is
    // the left side's; the right side's is a beam across from it.
    const lock: IAutoMovieModelAnchor = {
      part: "gunwale",
      axes: "model",
      offset: { x: sign > 0 ? 0 : across, y: BOAT_RECIPE_LOCK },
    };
    return {
      side,
      sign,
      lock,
      // A place along the oar, metres outboard of the lock. The oar is lowered
      // until the blade's upper root corner meets the water.
      along: (distance: number): IAutoMovieModelAnchor => ({
        ...lock,
        until: {
          about: { x: 0, y: 0, z: -sign },
          point: {
            x: sumArchetypeTerms([sign, root]),
            y: rootHeight,
            z: 0,
          },
          plane: { part: null },
        },
        reach: { x: sumArchetypeTerms([sign, distance]) },
      }),
    };
  });
  return {
    parts: sides.flatMap(({ side, sign, along }): IAutoMovieModelElement[] => [
      {
        id: `oar-${side}`,
        shape: {
          type: "strut",
          radius: BOAT_OARS_LOOM / 2,
          from: along(gripEnd),
          // To the blade's inner face.
          to: { part: `blade-${side}`, align: { x: sign > 0 ? "min" : "max" } },
        },
        ...wood,
      },
      {
        id: `grip-${side}`,
        shape: {
          type: "strut",
          radius: BOAT_OARS_HANDLE / 2,
          from: along(gripStart),
          to: along(gripEnd),
        },
        ...wood,
      },
      {
        id: `blade-${side}`,
        shape: {
          type: "box",
          width: d.bladeLength,
          height: d.bladeWidth,
          depth: BOAT_OARS_THICKNESS,
        },
        color: BOAT_OARS_BLADE_PAINT,
      },
    ]),
    connections: sides.map(
      ({ side, sign, along }): IAutoMovieModelConnection => ({
        parent: along(outboard),
        child: {
          part: `blade-${side}`,
          align: { x: sign > 0 ? "max" : "min" },
        },
      }),
    ),
    joints: sides.flatMap(
      ({
        side,
        sign,
        lock,
      }): IAutoMovieModelJoint<AutoMovieArchetypeBoat.Affordance>[] => [
        {
          id: `${side}Oarlock`,
          kind: "wheel",
          at: {
            ...lock,
            facing: {
              out: { x: 0, y: -sign, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          travel: BOAT_OARLOCK_SWEEP,
          carries: [],
        },
        {
          id: `${side}Oar`,
          kind: "hinge",
          at: {
            ...lock,
            facing: {
              out: { x: 0, y: 0, z: sign },
              along: { x: sign, y: 0, z: 0 },
            },
          },
          // It lifts until the blade's lower tip corner stands clear.
          travel: {
            point: {
              part: `blade-${side}`,
              align: { x: sign > 0 ? "max" : "min", y: "min" },
            },
            plane: { part: null, offset: { y: BOAT_OARS_CLEAR } },
          },
          carries: [`oar-${side}`, `grip-${side}`, `blade-${side}`],
          rides: `${side}Oarlock`,
        },
      ],
    ),
    sites: sides.flatMap(
      ({
        side,
        sign,
      }): IAutoMovieModelSite<AutoMovieArchetypeBoat.Affordance>[] => [
        {
          id: `${side}Handle`,
          kind: "handle",
          symmetry: "round",
          at: {
            part: `grip-${side}`,
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          },
          grip: "power",
          aperture: BOAT_OARS_HANDLE,
          length: BOAT_OARS_GRIP,
        },
        {
          id: `${side}BladeTip`,
          kind: "surface",
          at: {
            part: `blade-${side}`,
            align: { x: sign > 0 ? "max" : "min" },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          width: BOAT_OARS_THICKNESS,
          depth: d.bladeWidth,
        },
      ],
    ),
  };
}
