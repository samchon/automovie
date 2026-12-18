import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeMotorcycle } from "../../vehicles/land/AutoMovieArchetypeMotorcycle";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { MOTORCYCLE_BANDS } from "./MOTORCYCLE_BANDS";
import { MOTORCYCLE_FORK } from "./MOTORCYCLE_FORK";
import { MOTORCYCLE_MODELS } from "./MOTORCYCLE_MODELS";
import { MOTORCYCLE_PEG } from "./MOTORCYCLE_PEG";
import { MOTORCYCLE_SEAT } from "./MOTORCYCLE_SEAT";
import { MOTORCYCLE_UNITS } from "./MOTORCYCLE_UNITS";
import { UPRIGHT } from "./UPRIGHT";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";

interface IChoices {
  kind: AutoMovieArchetypeMotorcycle.Kind;
  model: AutoMovieArchetypeMotorcycle.Model;
}

/** A motorcycle or a step-through scooter. */
export function createMotorcycleArchetype(
  params: AutoMovieArchetypeMotorcycle.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMotorcycle.Affordance,
  AutoMovieArchetypeMotorcycle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMotorcycle(params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareMotorcycle(dimensions.value, params.id),
  );
}

function drawMotorcycle(
  params: AutoMovieArchetypeMotorcycle.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeMotorcycle.Dimension,
  Pick<IChoices, "kind">
> {
  const { motorcycle, scooter } = MOTORCYCLE_MODELS;
  return {
    family: "motorcycle",
    units: MOTORCYCLE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          motorcycle: {
            bands: MOTORCYCLE_BANDS.motorcycle,
            choices: {
              model: {
                value: params.model,
                options: {
                  cb500Hornet: { figures: motorcycle.cb500Hornet! },
                  mt07: { figures: motorcycle.mt07! },
                },
              },
            },
          },
          scooter: {
            bands: MOTORCYCLE_BANDS.scooter,
            choices: {
              model: {
                value: params.model,
                options: { pcx125: { figures: scooter.pcx125! } },
              },
            },
          },
        },
      },
    },
  };
}

function declareMotorcycle(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeMotorcycle.Dimension,
    Pick<IChoices, "kind">
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMotorcycle.Affordance,
  AutoMovieArchetypeMotorcycle.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeMotorcycle.Dimension, number>
  >;
  const kind: AutoMovieArchetypeMotorcycle.Kind = dimensions.choices.kind;
  const scooter: boolean = kind === "scooter";
  // The seat is behind the middle, and a scooter's floorboard ahead of it.
  const seatStation: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: -0.175, powers: { wheelbase: 1 } }] },
    { wheelbase: d.wheelbase },
  );
  const boardStation: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1, powers: { seat: 1 } }, { factor: 0.45 }] },
    { seat: seatStation },
  );
  // A motorcycle's body fills the frame between the wheels down to the rear
  // axle or the pegs' underside, so each peg's inner end stays on it. A
  // scooter's stops at the floorboard, so the space over the board is open.
  const rear: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [{ factor: -0.05 }, { factor: -0.35, powers: { wheelbase: 1 } }],
    },
    { wheelbase: d.wheelbase },
  );
  const front: number = scooter
    ? AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 1, powers: { board: 1 } }, { factor: -0.2 }] },
        { board: boardStation },
      )
    : AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            { factor: -0.05 },
            { factor: 0.35, powers: { wheelbase: 1 } },
          ],
        },
        { wheelbase: d.wheelbase },
      );
  const under: number = scooter
    ? AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 1, powers: { footrest: 1 } }, { factor: -0.03 }] },
        { footrest: d.footrestHeight },
      )
    : AutoMovieCoreModelCompiler.derive(
        {
          terms: [{ factor: 0.5, powers: { wheel: 1 } }],
          most: AutoMovieCoreModelCompiler.derive(
            {
              terms: [
                { factor: 1, powers: { footrest: 1 } },
                { factor: -2, powers: { peg: 1 } },
              ],
            },
            { footrest: d.footrestHeight, peg: MOTORCYCLE_PEG },
          ),
        },
        { wheel: d.wheelDiameter },
      );
  const sides = [
    { side: "left", sign: 1 },
    { side: "right", sign: -1 },
  ] as const;

  // The front axle's place, the handlebar's height and station and half-width,
  // and the pegs' height and station.
  const axle: number = sumArchetypeTerms([0.5, d.wheelbase]);
  const handle: number = sumArchetypeTerms([1, d.seatHeight], [0.22]);
  const reach: number = sumArchetypeTerms([1, axle], [-0.32]);
  const halfbar: number = sumArchetypeTerms([0.5, d.width]);
  const pegHeight: number = sumArchetypeTerms(
    [1, d.footrestHeight],
    [-MOTORCYCLE_PEG],
  );
  const pegStation: number = sumArchetypeTerms([1, seatStation], [0.05]);

  const bars: IBarRow[] = [
    ...(
      [
        ["wheel-front", sumArchetypeTerms([0.5, d.frontWheelDiameter]), axle],
        [
          "wheel-rear",
          sumArchetypeTerms([0.5, d.wheelDiameter]),
          sumArchetypeTerms([-1, axle]),
        ],
      ] as const
    ).map(
      ([wheel, radius, z]): IBarRow => ({
        id: wheel,
        radius,
        from: { part: null, offset: { x: -0.05, y: radius, z } },
        to: { part: null, offset: { x: 0.05, y: radius, z } },
        color: "#22262b",
        surface: "rubber",
      }),
    ),
    {
      id: "fork",
      radius: 0.025,
      from: { part: "wheel-front" },
      to: {
        part: null,
        offset: {
          y: sumArchetypeTerms([1, d.seatHeight], [MOTORCYCLE_FORK.rise]),
          z: sumArchetypeTerms([1, axle], [-MOTORCYCLE_FORK.back]),
        },
      },
      color: "#8a8d91",
    },
    {
      id: "handlebar",
      radius: sumArchetypeTerms([0.5, d.gripDiameter]),
      from: {
        part: null,
        offset: { x: sumArchetypeTerms([-1, halfbar]), y: handle, z: reach },
      },
      to: { part: null, offset: { x: halfbar, y: handle, z: reach } },
      color: "#55595f",
    },
    ...(scooter
      ? []
      : sides.map(
          ({ side, sign }): IBarRow => ({
            id: `peg-${side}`,
            radius: MOTORCYCLE_PEG,
            from: {
              part: null,
              offset: { x: sign * 0.15, y: pegHeight, z: pegStation },
            },
            to: {
              part: null,
              offset: { x: sign * 0.3, y: pegHeight, z: pegStation },
            },
            color: "#55595f",
          }),
        )),
  ];
  const boxes: IBoxRow[] = [
    {
      id: "seat",
      size: [MOTORCYCLE_SEAT.width, 0.06, MOTORCYCLE_SEAT.depth],
      on: { part: null, offset: { y: d.seatHeight, z: seatStation } },
      by: { y: "max" },
      color: "#22262b",
    },
    {
      id: "body",
      size: [
        0.3,
        AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { seat: 1 } },
              { factor: -1, powers: { under: 1 } },
              { factor: -0.06 },
            ],
          },
          { seat: d.seatHeight, under },
        ),
        AutoMovieCoreModelCompiler.derive(
          {
            terms: [
              { factor: 1, powers: { front: 1 } },
              { factor: -1, powers: { rear: 1 } },
            ],
          },
          { front, rear },
        ),
      ],
      on: { part: null, offset: { y: under, z: rear } },
      by: { y: "min", z: "min" },
      color: "#a33a2c",
    },
    ...(scooter
      ? ([
          {
            id: "floorboard",
            size: [0.4, 0.03, 0.4],
            on: {
              part: null,
              offset: { y: d.footrestHeight, z: boardStation },
            },
            by: { y: "max" },
            color: "#55595f",
          },
          // The front shield's thickness and height are picture only.
          {
            id: "shield",
            size: [
              0.4,
              AutoMovieCoreModelCompiler.derive(
                {
                  terms: [
                    { factor: 1, powers: { seat: 1 } },
                    { factor: -1, powers: { under: 1 } },
                    { factor: 0.1 },
                  ],
                },
                { seat: d.seatHeight, under },
              ),
              0.04,
            ],
            on: { part: "floorboard", align: { y: "min", z: "max" } },
            by: { y: "min" },
            color: "#a33a2c",
          },
        ] satisfies IBoxRow[])
      : []),
  ];
  const placed = declareBoxes(boxes);
  return {
    id,
    name: kind,
    dimensions,
    parts: [...declareBars(bars), ...placed.parts],
    connections: placed.connections,
    joints: scooter
      ? [
          {
            id: "floorboard",
            kind: "pedal",
            at: { part: "floorboard", align: { y: "max" } },
            width: 0.4,
            depth: 0.4,
            carries: [],
          },
        ]
      : sides.map(({ side, sign }) => ({
          id: `${side}Footrest` as const,
          kind: "pedal",
          at: {
            part: `peg-${side}`,
            offset: { x: sign * 0.025, y: MOTORCYCLE_PEG },
            ...UPRIGHT,
          },
          width: 0.1,
          depth: 0.03,
          carries: [],
        })),
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        depth: MOTORCYCLE_SEAT.depth,
        width: MOTORCYCLE_SEAT.width,
        // A scooter is sat on with the legs ahead on its floorboard.
        astride: !scooter,
        footrests: scooter
          ? { left: "leftFloorboard", right: "rightFloorboard" }
          : { left: "leftFootrest", right: "rightFootrest" },
      },
      ...sides.map(({ side, sign }) => ({
        id: `${side}Grip` as const,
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
      ...(scooter
        ? sides.map(({ side, sign }) => ({
            id: `${side}Floorboard` as const,
            kind: "surface" as const,
            at: {
              part: "floorboard",
              align: { y: "max" as const },
              offset: { x: sign * 0.1 },
            },
          }))
        : []),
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
