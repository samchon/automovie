import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { HALF } from "../model-laws/HALF";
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
  { id: "leftHandle", wall: "wallLeft", edge: "max", out: 1 },
  { id: "rightHandle", wall: "wallRight", edge: "min", out: -1 },
] as const;
const ARMS = [
  { id: "Front", end: 1 },
  { id: "Back", end: -1 },
] as const;
/** A rod's radius, half the grip. */
const GRIP_RADIUS: number = AutoMovieCoreModelCompiler.derive(HALF, {
  a: VESSEL_GRIP,
});
/** A share of a measure on one side: `side` times `share` of `of`. */
const sided = (side: number, share: number, of: number): number =>
  AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: share, powers: { side: 1, of: 1 } }] },
    { side, of },
  );

/** An open steel saucepan with a long handle, or a stockpot with two. */
export function createCookingPotArchetype(
  params: AutoMovieArchetypeCookingPot.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCookingPot.Affordance,
  AutoMovieArchetypeCookingPot.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawVessel(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { diameter, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCookingPot.Dimension, number>
  >;
  const well = declareVesselWell(diameter, height, VESSEL_COLORS[params.kind]);
  const handles: Declared =
    params.kind === "saucepan" ? SAUCEPAN_HANDLE : STOCKPOT_HANDLES;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: params.kind,
    dimensions: dimensions.value,
    parts: [...well.parts, ...handles.parts],
    connections: well.connections,
    sites: [...well.sites, ...handles.sites],
    physics: { mass, material: "steel" },
  });
}

/** One rod straight out from the wall, a grip's width below the rim. */
const SAUCEPAN_HANDLE: Declared = {
  parts: [
    {
      id: "handle",
      shape: {
        type: "strut",
        radius: GRIP_RADIUS,
        from: {
          part: "wallLeft",
          align: { x: "max", y: "max" },
          offset: { y: -VESSEL_GRIP },
        },
        to: {
          part: "wallLeft",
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
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "power",
      aperture: VESSEL_GRIP,
      length: VESSEL_HANDLE,
    },
  ],
};

/** Two bars along Z, each held off its wall by two arms. */
const STOCKPOT_HANDLES: Declared = {
  parts: SIDES.flatMap((side): IAutoMovieModelElement[] => {
    const at = {
      part: side.wall,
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
              x: sided(side.out, 1, STAND),
              y: -VESSEL_GRIP,
              z: sided(-1, 0.5, BAR),
            },
          },
          to: {
            ...at,
            offset: {
              x: sided(side.out, 1, STAND),
              y: -VESSEL_GRIP,
              z: sided(1, 0.5, BAR),
            },
          },
        },
        color: BLACK,
      },
      ...ARMS.map((arm): IAutoMovieModelElement => {
        const z: number = AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 0.5, powers: { end: 1, bar: 1 } },
              { factor: -0.5, powers: { end: 1, grip: 1 } },
            ],
          },
          { end: arm.end, bar: BAR, grip: VESSEL_GRIP },
        );
        return {
          id: `${side.id}${arm.id}`,
          shape: {
            type: "strut",
            radius: GRIP_RADIUS,
            from: {
              ...at,
              offset: {
                x: sided(side.out, -0.5, VESSEL_WALL),
                y: -VESSEL_GRIP,
                z,
              },
            },
            to: {
              ...at,
              offset: { x: sided(side.out, 1, STAND), y: -VESSEL_GRIP, z },
            },
          },
          color: BLACK,
        };
      }),
    ];
  }),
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
