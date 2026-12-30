import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { dressModel } from "../detail-forms/dressModel";
import { easedRound } from "../detail-forms/easedRound";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IVesselInputs } from "./IVesselInputs";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_LID_DRESS } from "./VESSEL_LID_DRESS";
import { declareVesselLid } from "./declareVesselLid";
import { declareVesselWell } from "./declareVesselWell";
import { detailVesselLid } from "./detailVesselLid";
import { detailVesselWell } from "./detailVesselWell";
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
  const build: IVesselInputs.IPotBuild = {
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
    params.lid === true
      ? declareVesselLid(build.lid, build.wall, colors)
      : undefined;
  const model: Model = {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: params.kind,
    draw: drawVessel(params.kind, params, seed),
    parts: [...well.parts, ...handles.flatMap((each) => each.parts), ...(lid?.parts ?? [])],
    // Handles are riveted into the wall, and a side handle's bar ends in its arms.
    fits: [
      ...(handle === undefined ? [] : [{ parts: ["wall", "handle"], depth: build.wall }]),
      ...(sides === undefined
        ? []
        : SIDES.flatMap(({ id }) => {
            const arms = ARMS.map((arm) => `${id}${arm.id}`);
            return [
              { parts: ["wall", ...arms], depth: build.wall },
              { parts: [id, ...arms], depth: scaled<never>(0.5, build.grip) },
            ];
          })),
    ],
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
    ...(sides === undefined && lid === undefined
      ? {}
      : {
          rig: {
            ...lid?.rig,
            ...(sides === undefined
              ? {}
              : { symmetries: sidesAlike([["leftGrip", "rightGrip"]]) }),
          },
        }),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
  return dressModel(
    model,
    params.detail,
    [...POT_DRESS, ...VESSEL_LID_DRESS],
    () => [
      ...detailVesselWell(build, { bead: scaled<never>(0.4, build.wall) }),
      ...(params.lid === true ? detailVesselLid(build.lid, build.wall) : []),
    ],
  );
}

const POT_DRESS: readonly IDetailForm.Row[] = [
  // The pressed bottom turns up into the wall.
  [/^floor$/, turnedForm([[0.94, 0], [0.97, 0.1], [0.99, 0.3], [1, 0.6], [1, 1]])],
  // Waisted where it leaves the pot, with a rounded butt.
  [/^handle$/, turnedForm([
    [0.62, 0], [0.66, 0.06], [0.8, 0.14], [0.95, 0.22], [1, 0.3],
    [1, 0.92], [0.94, 0.96], [0.75, 0.985], [0.4, 1],
  ])],
  [/^(left|right)Handle$/, easedRound(0.9)],
];

/** One rod rooted in the wall and running straight out, a grip below the rim. */
function declareLongHandle(
  build: IVesselInputs.IPotBuild,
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
          radius: scaled<never>(0.5, grip),
          from: { ...at, offset: { x: scaled<never>(-0.5, wall), y: scaled<never>(-1, grip) } },
          to: { ...at, offset: { x: handle, y: scaled<never>(-1, grip) } },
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
          offset: { x: scaled<never>(0.25, wall) },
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
  build: IVesselInputs.IPotBuild,
  { bar, stand }: IVesselInputs.ISideHandles,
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
        const x = scaled<never>(side.out, stand);
        return [
          {
            id: side.id,
            shape: {
              type: "strut",
              radius: scaled<never>(0.5, grip),
              from: { ...at, offset: { x, y: scaled<never>(-1, grip), z: scaled<never>(-0.5, bar) } },
              to: { ...at, offset: { x, y: scaled<never>(-1, grip), z: scaled<never>(0.5, bar) } },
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
              const z = scaled<never>(scaled<never>(0.5, arm.end), difference<never>(bar, grip));
              return {
                id: `${side.id}${arm.id}`,
                shape: {
                  type: "strut",
                  radius: scaled<never>(0.5, grip),
                  from: {
                    part: "wall",
                    cast: {
                      from: {
                        part: "wall",
                        align: { y: "max" },
                        offset: { y: scaled<never>(-1, grip), z },
                      },
                      toward: { x: side.out, y: 0, z: 0 },
                      stop: "exit",
                    },
                    offset: { y: scaled<never>(-0.5, wall) },
                  },
                  to: { ...at, offset: { x, y: scaled<never>(-1, grip), z } },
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
