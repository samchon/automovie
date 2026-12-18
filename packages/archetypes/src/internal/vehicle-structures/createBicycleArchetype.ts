import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { AXLE } from "./AXLE";
import { BICYCLE_BANDS } from "./BICYCLE_BANDS";
import { BICYCLE_CHAINSTAY } from "./BICYCLE_CHAINSTAY";
import { BICYCLE_PEDAL } from "./BICYCLE_PEDAL";
import { BICYCLE_SADDLE } from "./BICYCLE_SADDLE";
import { BICYCLE_STEM_RISE } from "./BICYCLE_STEM_RISE";
import { BICYCLE_UNITS } from "./BICYCLE_UNITS";
import { UPRIGHT } from "./UPRIGHT";

/** Two wheels, a frame, a saddle, handlebars and a crank with its pedals. */
export function createBicycleArchetype(
  params: AutoMovieArchetypeBicycle.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBicycle.Affordance,
  AutoMovieArchetypeBicycle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "bicycle",
    units: BICYCLE_UNITS,
    seed,
    fixed: params,
    bands: BICYCLE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBicycle(dimensions.value, params.id),
  );
}

function declareBicycle(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeBicycle.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBicycle.Affordance,
  AutoMovieArchetypeBicycle.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBicycle.Dimension, number>
  >;
  const radius: number = sumArchetypeTerms([0.5, d.wheelDiameter]);
  // The stem's rise above the horizontal, degrees.
  const rise: number = sumArchetypeTerms(
    [90 + BICYCLE_STEM_RISE],
    [-1, d.headAngle],
  );
  // The seat tube's lean from upright, degrees.
  const lean: number = sumArchetypeTerms([1, d.seatAngle], [-90]);
  // The handlebar's half-width and the crank arms' place across the frame.
  const halfbar: number = sumArchetypeTerms([0.5, d.handlebarWidth]);
  const halfstance: number = sumArchetypeTerms([0.5, d.stance]);

  const bracket: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: d.bottomBracket },
  };
  const bars: IAutoMovieModelAnchor = {
    part: "saddle",
    align: { y: "max", z: "max" },
    offset: { z: d.reach },
  };
  const steerer: IAutoMovieModelAnchor = {
    ...bars,
    turn: { x: sumArchetypeTerms([-1, rise]) },
    reach: { z: sumArchetypeTerms([-1, d.stem]) },
  };
  const cluster: IAutoMovieModelAnchor = {
    part: "saddle",
    align: { y: "max" },
    offset: { y: -0.1, z: 0.02 },
  };
  const tubes: readonly (readonly [
    string,
    IAutoMovieModelAnchor,
    IAutoMovieModelAnchor,
  ])[] = [
    ["seat-tube", bracket, { part: "saddle", align: { y: "min" } }],
    ["down-tube", bracket, steerer],
    ["top-tube", cluster, steerer],
    [
      "chain-stay",
      bracket,
      // Back at the axle's height until the stay's length from the bracket.
      {
        part: null,
        cast: {
          from: { part: null, offset: { y: radius } },
          toward: { x: 0, y: 0, z: -1 },
          stop: { distance: BICYCLE_CHAINSTAY, from: bracket },
        },
      },
    ],
    ["seat-stay", cluster, { part: "chain-stay", align: { y: "max" } }],
    [
      "fork",
      steerer,
      // Down beside the steering axis, the fork's offset ahead, to the axle's height.
      {
        part: null,
        cast: {
          from: {
            part: "stem",
            align: { y: "min" },
            axes: "model",
            turn: { x: sumArchetypeTerms([1, d.headAngle], [90]) },
            reach: { z: sumArchetypeTerms([-1, d.forkOffset]) },
          },
          stop: { plane: { part: null, offset: { y: radius } } },
        },
      },
    ],
    ["stem", steerer, bars],
  ];
  const wheels = [
    { id: "wheel-rear", spin: "rearSpin", stay: "chain-stay" },
    { id: "wheel-front", spin: "frontSpin", stay: "fork" },
  ] as const;
  const cranks = [
    { side: "left", sign: 1, pedal: "leftPedal", inner: "min" },
    { side: "right", sign: -1, pedal: "rightPedal", inner: "max" },
  ] as const;
  return {
    id,
    name: "bicycle",
    dimensions,
    parts: [
      ...wheels.flatMap((wheel): IAutoMovieModelElement[] => [
        {
          id: wheel.id,
          shape: {
            type: "strut",
            radius,
            from: {
              part: wheel.stay,
              align: { y: "max" },
              axes: "model",
              offset: { x: -0.012 },
            },
            to: {
              part: wheel.stay,
              align: { y: "max" },
              axes: "model",
              offset: { x: 0.012 },
            },
          },
          color: "#22262b",
          density: 0.2,
          surface: "rubber",
        },
        {
          id: `${wheel.id}-marker`,
          shape: {
            type: "box",
            width: 0.028,
            height: sumArchetypeTerms([0.76, radius]),
            depth: 0.008,
          },
          color: "#8a8d91",
        },
      ]),
      ...tubes.map(
        ([tube, from, to]): IAutoMovieModelElement => ({
          id: tube,
          shape: { type: "strut", radius: 0.016, from, to },
          color: "#b8412f",
        }),
      ),
      {
        id: "saddle",
        shape: {
          type: "box",
          width: d.saddleWidth,
          height: 0.03,
          depth: BICYCLE_SADDLE,
        },
        color: "#22262b",
      },
      {
        id: "handlebar",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, d.gripDiameter]),
          from: {
            part: "stem",
            align: { y: "max" },
            axes: "model",
            offset: { x: sumArchetypeTerms([-1, halfbar]) },
          },
          to: {
            part: "stem",
            align: { y: "max" },
            axes: "model",
            offset: { x: halfbar },
          },
        },
        color: "#55595f",
      },
      ...cranks.flatMap(({ side, sign }): IAutoMovieModelElement[] => [
        {
          id: `crank-${side}`,
          shape: {
            type: "strut",
            radius: 0.01,
            from: {
              part: null,
              offset: {
                x: sumArchetypeTerms([sign, halfstance]),
                y: d.bottomBracket,
              },
            },
            to: {
              part: null,
              offset: {
                x: sumArchetypeTerms([sign, halfstance]),
                y: sumArchetypeTerms([1, d.bottomBracket], [sign, d.crank]),
              },
            },
          },
          color: "#8a8d91",
        },
        {
          id: `pedal-${side}`,
          shape: {
            type: "box",
            width: BICYCLE_PEDAL.width,
            height: 0.02,
            depth: BICYCLE_PEDAL.depth,
          },
          color: "#22262b",
        },
      ]),
    ],
    connections: [
      {
        parent: {
          ...bracket,
          turn: { x: lean },
          reach: { y: d.saddleHeight },
        },
        child: {
          part: "saddle",
          align: { y: "max" },
          turn: { x: lean },
        },
      },
      ...wheels.map((wheel) => ({
        parent: {
          part: wheel.stay,
          align: { y: "max" as const },
          offset: { y: sumArchetypeTerms([0.45, radius]) },
          ...UPRIGHT,
        },
        child: { part: `${wheel.id}-marker` },
      })),
      ...cranks.map(({ side, inner }) => ({
        parent: {
          part: `crank-${side}`,
          align: { y: "max" as const },
          ...UPRIGHT,
        },
        child: {
          part: `pedal-${side}`,
          align: { x: inner, y: "max" as const },
        },
      })),
    ],
    joints: [
      ...wheels.map((wheel) => ({
        id: wheel.spin,
        kind: "knob" as const,
        at: { part: wheel.stay, align: { y: "max" as const }, ...AXLE },
        travel: 360,
        carries: [wheel.id, `${wheel.id}-marker`],
      })),
      {
        id: "crank",
        kind: "crank",
        at: {
          part: null,
          offset: { x: halfstance, y: d.bottomBracket },
          ...AXLE,
        },
        radius: d.crank,
        carries: ["crank-left", "crank-right"],
      },
      ...cranks.map(({ side, sign, pedal }) => ({
        id: pedal,
        kind: "pedal" as const,
        at: {
          part: `crank-${side}`,
          align: { y: "max" as const },
          offset: { x: (sign * BICYCLE_PEDAL.width) / 2 },
          ...UPRIGHT,
        },
        width: BICYCLE_PEDAL.width,
        depth: BICYCLE_PEDAL.depth,
        carries: [`pedal-${side}`],
      })),
    ],
    sites: [
      {
        id: "saddle",
        kind: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: BICYCLE_SADDLE,
        width: d.saddleWidth,
        astride: true,
        // The rider's feet rest on the two pedals the crank carries.
        footrests: { left: "leftPedal", right: "rightPedal" },
      },
      ...(
        [
          ["leftGrip", 1],
          ["rightGrip", -1],
        ] as const
      ).map(([grip, sign]) => ({
        id: grip,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: "handlebar",
          offset: { x: sumArchetypeTerms([sign, halfbar], [-0.06 * sign]) },
          ...UPRIGHT,
        },
        grip: "power" as const,
        aperture: d.gripDiameter,
        length: 0.12,
      })),
    ],
    physics: {
      mass: d.mass,
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
      ground: "asphalt",
    },
  };
}
