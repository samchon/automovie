import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../vehicles/water/AutoMovieArchetypeBoat";
import { BOAT_OARS_ARC } from "./BOAT_OARS_ARC";
import { BOAT_OARS_BLADE_PAINT } from "./BOAT_OARS_BLADE_PAINT";
import { BOAT_OARS_GRIP } from "./BOAT_OARS_GRIP";
import { BOAT_OARS_HANDLE } from "./BOAT_OARS_HANDLE";
import { BOAT_OARS_LOOM } from "./BOAT_OARS_LOOM";
import { BOAT_OARS_THICKNESS } from "./BOAT_OARS_THICKNESS";
import { BOAT_OARS_WOOD } from "./BOAT_OARS_WOOD";
import type { IBoatOarsGeometry } from "./IBoatOarsGeometry";
import { geometryBoatOars } from "./geometryBoatOars";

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
  const g: IBoatOarsGeometry = geometryBoatOars(d);
  const wood = { color: BOAT_OARS_WOOD, surface: "wood" } as const;
  const sides = (
    [
      ["left", 1],
      ["right", -1],
    ] as const
  ).map(([side, sign]) => {
    const lock: IAutoMovieModelAnchor = {
      part: null,
      offset: { x: (sign * g.span) / 2, y: g.pivot },
    };
    return {
      side,
      sign,
      lock,
      // A place along the oar, metres outboard of the lock.
      along: (outboard: number): IAutoMovieModelAnchor => ({
        ...lock,
        turn: { z: -sign * g.rest },
        reach: { x: sign * outboard },
      }),
    };
  });
  return {
    parts: sides.flatMap(({ side, along }): IAutoMovieModelElement[] => [
      {
        id: `oar-${side}`,
        shape: {
          type: "strut",
          radius: BOAT_OARS_LOOM / 2,
          from: along(BOAT_OARS_GRIP - g.inboard),
          to: along(g.outboard - d.bladeLength),
        },
        ...wood,
      },
      {
        id: `grip-${side}`,
        shape: {
          type: "strut",
          radius: BOAT_OARS_HANDLE / 2,
          from: along(-g.inboard),
          to: along(BOAT_OARS_GRIP - g.inboard),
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
        parent: along(g.outboard),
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
          travel: BOAT_OARS_ARC.catch,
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
          travel: g.clear,
          carries: [`oar-${side}`, `grip-${side}`, `blade-${side}`],
          rides: `${side}Oarlock`,
        },
      ],
    ),
    sites: sides.map(
      ({ side }): IAutoMovieModelSite<AutoMovieArchetypeBoat.Affordance> => ({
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
      }),
    ),
  };
}
