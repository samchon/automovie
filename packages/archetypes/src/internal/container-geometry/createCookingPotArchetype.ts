import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_GRIP } from "./VESSEL_GRIP";
import { VESSEL_HANDLE } from "./VESSEL_HANDLE";
import { VESSEL_WALL } from "./VESSEL_WALL";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

type Declared = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeCookingPot.Affordance,
    AutoMovieArchetypeCookingPot.Dimension
  >,
  "parts"
> &
  Required<
    Pick<
      IAutoMovieModelDeclaration<
        AutoMovieArchetypeCookingPot.Affordance,
        AutoMovieArchetypeCookingPot.Dimension
      >,
      "sites"
    >
  >;

/** A stockpot handle's length and how far it stands off the wall, metres. */
const BAR: number = 0.1;
const STAND: number = 0.03;
const BLACK: string = "#2c2f33";
const SIDES = [
  { id: "leftHandle", edge: "max", out: 1 },
  { id: "rightHandle", edge: "min", out: -1 },
] as const;
const ARMS = [
  { id: "Front", end: 1 },
  { id: "Back", end: -1 },
] as const;

/** A rod's radius, half the grip. */
const GRIP_RADIUS: number = VESSEL_GRIP * 0.5;

/** An open steel saucepan with a long handle, or a stockpot with two. */
export function createCookingPotArchetype(
  params: AutoMovieArchetypeCookingPot.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCookingPot.Affordance,
  AutoMovieArchetypeCookingPot.Dimension
> {
  const well = declareVesselWell(VESSEL_COLORS[params.kind], 1);
  const handles: Declared =
    params.kind === "saucepan" ? SAUCEPAN_HANDLE : STOCKPOT_HANDLES;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: params.kind,
    draw: drawVessel(params.kind, params, seed),
    parts: [...well.parts, ...handles.parts],
    connections: well.connections,
    sites: [...well.sites, ...handles.sites],
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}

/** One rod rooted in the wall and running straight out, a grip below the rim. */
const SAUCEPAN_HANDLE: Declared = {
  parts: [
    {
      id: "handle",
      shape: {
        type: "strut",
        radius: GRIP_RADIUS,
        from: {
          part: "wall",
          align: { x: "max", y: "max" },
          offset: { x: -0.5 * VESSEL_WALL, y: -VESSEL_GRIP },
        },
        to: {
          part: "wall",
          align: { x: "max", y: "max" },
          offset: { x: VESSEL_HANDLE, y: -VESSEL_GRIP },
        },
      },
      color: BLACK,
    },
  ],
  sites: [
    {
      id: "handle",
      kind: "handle",
      symmetry: "none",
      at: {
        part: "handle",
        axes: "model",
        // The middle of the exposed length: the root lies half a wall inside.
        offset: { x: 0.25 * VESSEL_WALL },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "power",
      aperture: VESSEL_GRIP,
      length: VESSEL_HANDLE,
    },
  ],
};

/** Two bars along Z, each held off the wall by two arms rooted in it. */
const STOCKPOT_HANDLES: Declared = {
  parts: SIDES.flatMap(
    (
      side,
    ): IAutoMovieModelDeclaration.INode<
      IAutoMovieModelElement,
      AutoMovieArchetypeCookingPot.Dimension
    >[] => {
      const at = {
        part: "wall",
        align: { x: side.edge, y: "max" },
      } as const;
      return [
        {
          id: side.id,
          shape: {
            type: "strut",
            radius: GRIP_RADIUS,
            from: {
              ...at,
              offset: {
                x: side.out * STAND,
                y: -VESSEL_GRIP,
                z: -0.5 * BAR,
              },
            },
            to: {
              ...at,
              offset: {
                x: side.out * STAND,
                y: -VESSEL_GRIP,
                z: 0.5 * BAR,
              },
            },
          },
          color: BLACK,
        },
        ...ARMS.map(
          (
            arm,
          ): IAutoMovieModelDeclaration.INode<
            IAutoMovieModelElement,
            AutoMovieArchetypeCookingPot.Dimension
          > => {
            const z: number = arm.end * (0.5 * BAR - 0.5 * VESSEL_GRIP);
            return {
              id: `${side.id}${arm.id}`,
              shape: {
                type: "strut",
                radius: GRIP_RADIUS,
                from: {
                  part: "wall",
                  cast: {
                    from: {
                      part: "wall",
                      align: { y: "max" },
                      offset: { y: -VESSEL_GRIP, z },
                    },
                    toward: { x: side.out, y: 0, z: 0 },
                    stop: "exit",
                  },
                  offset: { y: -0.5 * VESSEL_WALL },
                },
                to: {
                  ...at,
                  offset: { x: side.out * STAND, y: -VESSEL_GRIP, z },
                },
              },
              color: BLACK,
            };
          },
        ),
      ];
    },
  ),
  sites: SIDES.map(
    (side) =>
      ({
        id: side.id,
        kind: "handle",
        symmetry: "none",
        at: {
          part: side.id,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "hook",
        aperture: VESSEL_GRIP,
        length: BAR,
      }) as const,
  ),
};
