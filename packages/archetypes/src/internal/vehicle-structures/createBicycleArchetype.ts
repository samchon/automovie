import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";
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
  const radius: number = d.wheelDiameter / 2;
  // The chain stay's run on the ground, from its length and its drop.
  const stayRun: number = Math.sqrt(
    BICYCLE_CHAINSTAY ** 2 - (radius - d.bottomBracket) ** 2,
  );
  // The stem's rise above the horizontal, degrees.
  const rise: number = 90 - d.headAngle + BICYCLE_STEM_RISE;
  // The fork's length along the steering axis, which stands its wheel on the ground.
  const head: number = d.headAngle * AutoMovieArchetypeUnits.DEGREE;
  const fork: number =
    (d.bottomBracket +
      d.saddleHeight * Math.sin(d.seatAngle * AutoMovieArchetypeUnits.DEGREE) -
      d.stem * Math.sin(rise * AutoMovieArchetypeUnits.DEGREE) +
      d.forkOffset * Math.cos(head) -
      radius) /
    Math.sin(head);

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
    turn: { x: -rise },
    reach: { z: -d.stem },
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
      { part: null, offset: { y: radius, z: -stayRun } },
    ],
    ["seat-stay", cluster, { part: "chain-stay", align: { y: "max" } }],
    [
      "fork",
      steerer,
      {
        part: "stem",
        align: { y: "min" },
        axes: "model",
        turn: { x: d.headAngle - 90 },
        reach: { y: -fork, z: d.forkOffset },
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
            height: radius * 0.76,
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
          radius: d.gripDiameter / 2,
          from: {
            part: "stem",
            align: { y: "max" },
            axes: "model",
            offset: { x: -d.handlebarWidth / 2 },
          },
          to: {
            part: "stem",
            align: { y: "max" },
            axes: "model",
            offset: { x: d.handlebarWidth / 2 },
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
              offset: { x: (sign * d.stance) / 2, y: d.bottomBracket },
            },
            to: {
              part: null,
              offset: {
                x: (sign * d.stance) / 2,
                y: d.bottomBracket + sign * d.crank,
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
          turn: { x: d.seatAngle - 90 },
          reach: { y: d.saddleHeight },
        },
        child: {
          part: "saddle",
          align: { y: "max" },
          turn: { x: d.seatAngle - 90 },
        },
      },
      ...wheels.map((wheel) => ({
        parent: {
          part: wheel.stay,
          align: { y: "max" as const },
          offset: { y: radius * 0.45 },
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
          offset: { x: d.stance / 2, y: d.bottomBracket },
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
          offset: { x: sign * (d.handlebarWidth / 2 - 0.06) },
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
