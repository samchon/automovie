import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { touching } from "../contact-surfaces/touching";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_UNITS } from "./VESSEL_UNITS";
import { declareVesselLid } from "./declareVesselLid";
import { declareVesselWell } from "./declareVesselWell";
import { drawVessel } from "./drawVessel";

type Model = IAutoMovieModelDeclaration<
  AutoMovieArchetypeCookingPot.Affordance,
  AutoMovieArchetypeCookingPot.Dimension
>;
type Handles = Required<Pick<Model, "parts" | "sites">>;

const SIDES = [
  { id: "leftHandle", grip: "leftGrip", edge: "max", out: 1 },
  { id: "rightHandle", grip: "rightGrip", edge: "min", out: -1 },
] as const;
const ARMS = [
  { id: "Front", end: 1 },
  { id: "Back", end: -1 },
] as const;

/**
 * A steel pot with the handles its build states, open or under a lid.
 */
export function createCookingPotArchetype(
  params: AutoMovieArchetypeCookingPot.IParams,
  seed?: number,
): Model {
  const build: AutoMovieArchetypeVessel.IPotBuild = {
    ...VESSEL_BUILDS[params.kind],
    ...params.build,
  };
  const colors = { ...VESSEL_COLORS[params.kind], ...params.colors };
  const { handle, sides } = build;
  const well = declareVesselWell(build, colors.body);
  const handles: Handles[] = [
    ...(handle === undefined ? [] : [declareLongHandle(build, handle, colors.handle)]),
    ...(sides === undefined ? [] : [declareSideHandles(build, sides, colors.handle)]),
  ];
  const lid =
    params.lid === true ? declareVesselLid(build.lid, build.wall, colors) : undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: params.kind,
    draw: drawVessel(params.kind, params, seed),
    parts: [...well.parts, ...handles.flatMap((each) => each.parts), ...(lid?.parts ?? [])],
    connections: [...well.connections, ...(lid?.connections ?? [])],
    joints: lid?.joints,
    relations: [
      // A handle hung below the rim of a shallow pot may not meet the stove.
      {
        type: "above",
        things: [
          ...(handle === undefined ? [] : ["handle"]),
          ...(sides === undefined ? [] : SIDES.map(({ id }) => id)),
        ],
      },
      ...(lid?.relations ?? []),
    ],
    sites: touching([...well.sites, ...handles.flatMap((each) => each.sites), ...(lid?.sites ?? [])]),
    ...(sides === undefined
      ? {}
      : { rig: { symmetries: sidesAlike([["leftGrip", "rightGrip"]]) } }),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}

/**
 * The lid of a pot as a thing of its own, standing on its lip, which a hand puts on
 * and takes away.
 */
export function createCookingPotLid(
  params: AutoMovieArchetypeCookingPot.ILidParams,
): Model {
  const { location, id, wall, build, colors, ...fixed } = params;
  const lid = declareVesselLid(
    { ...VESSEL_BUILDS.saucepan.lid, ...build },
    wall ?? VESSEL_BUILDS.saucepan.wall,
    { ...VESSEL_COLORS.saucepan, ...colors },
    0,
  );
  return {
    type: "model",
    location,
    id: id ?? "lid",
    name: "pot lid",
    draw: {
      family: "vesselLid",
      units: VESSEL_UNITS,
      fixed,
      limits: authoredLimits(VESSEL_UNITS, {
        diameter: "The lid lies on a rim of this diameter.",
        mass: "The lid has a positive mass.",
      }),
    },
    // The plate is declared on height zero with its lip below.
    stands: true,
    parts: lid.parts,
    connections: lid.connections,
    sites: touching([
      ...lid.sites,
      {
        id: "seat",
        at: {
          part: "lid",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}

/** One rod rooted in the wall and running straight out, a grip below the rim. */
function declareLongHandle(
  build: AutoMovieArchetypeVessel.IPotBuild,
  handle: number,
  color: string,
): Handles {
  const { wall, grip } = build;
  const at = { part: "wall", align: { x: "max", y: "max" } } as const;
  return {
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: grip / 2,
          from: { ...at, offset: { x: -0.5 * wall, y: -grip } },
          to: { ...at, offset: { x: handle, y: -grip } },
        },
        color,
      },
    ],
    sites: [
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          // The middle of the exposed length: the root lies half a wall inside.
          offset: { x: 0.25 * wall },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: grip,
        length: handle,
      },
    ],
  };
}

/** Two bars along Z, each held off the wall by two arms rooted in it. */
function declareSideHandles(
  build: AutoMovieArchetypeVessel.IPotBuild,
  { bar, stand }: AutoMovieArchetypeVessel.ISideHandles,
  color: string,
): Handles {
  const { wall, grip } = build;
  return {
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
        const x = side.out * stand;
        return [
          {
            id: side.id,
            shape: {
              type: "strut",
              radius: grip / 2,
              from: { ...at, offset: { x, y: -grip, z: -0.5 * bar } },
              to: { ...at, offset: { x, y: -grip, z: 0.5 * bar } },
            },
            color,
          },
          ...ARMS.map(
            (
              arm,
            ): IAutoMovieModelDeclaration.INode<
              IAutoMovieModelElement,
              AutoMovieArchetypeCookingPot.Dimension
            > => {
              const z: number = arm.end * 0.5 * (bar - grip);
              return {
                id: `${side.id}${arm.id}`,
                shape: {
                  type: "strut",
                  radius: grip / 2,
                  from: {
                    part: "wall",
                    cast: {
                      from: {
                        part: "wall",
                        align: { y: "max" },
                        offset: { y: -grip, z },
                      },
                      toward: { x: side.out, y: 0, z: 0 },
                      stop: "exit",
                    },
                    offset: { y: -0.5 * wall },
                  },
                  to: { ...at, offset: { x, y: -grip, z } },
                },
                color,
              };
            },
          ),
        ];
      },
    ),
    sites: SIDES.map(
      (side) =>
        ({
          id: side.grip,
          symmetry: "none",
          at: {
            part: side.id,
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          aperture: grip,
          length: bar,
        }) as const,
    ),
  };
}
