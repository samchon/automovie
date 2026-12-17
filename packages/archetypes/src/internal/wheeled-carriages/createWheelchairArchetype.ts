import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelJoint,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";
import { AXLE } from "../vehicle-structures/AXLE";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { WHEELCHAIR_RECIPE_MODELS } from "./WHEELCHAIR_RECIPE_MODELS";
import { WHEELCHAIR_RECIPE_PLATE } from "./WHEELCHAIR_RECIPE_PLATE";
import { WHEELCHAIR_RECIPE_RIM } from "./WHEELCHAIR_RECIPE_RIM";
import { WHEELCHAIR_RECIPE_SEAT_PLANE } from "./WHEELCHAIR_RECIPE_SEAT_PLANE";
import { WHEELCHAIR_RECIPE_UNITS } from "./WHEELCHAIR_RECIPE_UNITS";
import { rangesWheelchairRecipe } from "./rangesWheelchairRecipe";

interface IChoices {
  kind: AutoMovieArchetypeWheelchair.Kind;
  model?: AutoMovieArchetypeWheelchair.Model;
}

const FRAME = "#55595f";
const CLOTH = "#2f3a48";
const TYRE = "#22262b";

/** A chair on two rear wheels and two casters, with rims when self-propelled. */
export function createWheelchairArchetype(
  params: AutoMovieArchetypeWheelchair.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWheelchair.Affordance,
  AutoMovieArchetypeWheelchair.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeWheelchair.Dimension,
    IChoices
  >({
    family: "wheelchair",
    units: WHEELCHAIR_RECIPE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind ?? "selfPropelled",
        options: {
          selfPropelled: modelsOf("selfPropelled", params.model),
          transport: modelsOf("transport", params.model),
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareWheelchair(dimensions.value, params.id),
  );
}

/** The sheet's rows of one kind, each with the ranges it states. */
function modelsOf(
  kind: AutoMovieArchetypeWheelchair.Kind,
  value: AutoMovieArchetypeWheelchair.Model | undefined,
): IAutoMovieModelOption<AutoMovieArchetypeWheelchair.Dimension> {
  return {
    choices: {
      model: {
        value,
        options: Object.fromEntries(
          Object.entries(WHEELCHAIR_RECIPE_MODELS[kind]).map(
            ([model, figures]) => [
              model,
              {
                figures,
                bands: rangesWheelchairRecipe(
                  kind,
                  model as AutoMovieArchetypeWheelchair.Model,
                ),
              },
            ],
          ),
        ),
      },
    },
  };
}

function declareWheelchair(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeWheelchair.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWheelchair.Affordance,
  AutoMovieArchetypeWheelchair.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeWheelchair.Dimension, number>
  >;
  const selfPropelled: boolean = dimensions.choices.kind === "selfPropelled";
  const wheel: number = d.wheelDiameter / 2;
  const caster: number = d.casterDiameter / 2;
  const arm: number = d.seatHeight + d.armHeight;
  const plate: number = d.seatHeight - d.footDrop;
  // The sheet gives the seat's depth level and the back's height along its
  // slope: the sling is longer than the depth, and the back's top lies behind.
  const sling: number =
    d.seatDepth /
    Math.cos(WHEELCHAIR_RECIPE_SEAT_PLANE * AutoMovieArchetypeUnits.DEGREE);
  const behind: number =
    d.backHeight * Math.sin(d.backAngle * AutoMovieArchetypeUnits.DEGREE);
  const sides = [
    { side: "left", sign: 1, x: d.seatWidth / 2, outer: "max", inner: "min" },
    { side: "right", sign: -1, x: -d.seatWidth / 2, outer: "min", inner: "max" },
  ] as const;

  const boxes: IBoxRow[] = [
    {
      id: "seat",
      size: [d.seatWidth, 0.03, sling],
      on: {
        part: null,
        offset: { y: d.seatHeight, z: d.seatDepth },
        turn: { x: -WHEELCHAIR_RECIPE_SEAT_PLANE },
      },
      by: { z: "max" },
      color: CLOTH,
    },
    {
      id: "back",
      size: [d.seatWidth, d.backHeight, 0.03],
      on: {
        part: "seat",
        align: { z: "min" },
        axes: "model",
        turn: { x: -d.backAngle },
      },
      by: { y: "min" },
      color: CLOTH,
    },
    ...sides.flatMap(({ side, sign, inner }): IBoxRow[] => [
      {
        id: `footplate-${side}`,
        size: [d.seatWidth / 2, 0.01, WHEELCHAIR_RECIPE_PLATE],
        on: {
          part: null,
          offset: {
            x: 0,
            y: plate,
            z: d.length - wheel,
          },
        },
        by: { x: inner, z: "max" },
        color: TYRE,
      },
      {
        id: `spoke-${side}`,
        size: [0.006, wheel * 1.8, 0.02],
        on: {
          part: null,
          offset: { x: sign * (d.width / 2 - 0.015), y: wheel },
        },
        color: FRAME,
      },
    ]),
  ];
  const bars: IBarRow[] = sides.flatMap(
    ({ side, sign, x, outer }): IBarRow[] => [
      {
        id: `frame-${side}`,
        radius: 0.012,
        from: { part: null, offset: { x, y: d.casterDiameter } },
        to: {
          part: null,
          offset: { x, y: d.height - 0.014, z: -behind },
        },
        color: FRAME,
      },
      {
        id: `handle-${side}`,
        radius: 0.014,
        from: { part: `frame-${side}`, align: { y: "max" } },
        to: {
          part: `frame-${side}`,
          align: { y: "max" },
          axes: "model",
          offset: { z: -0.12 },
        },
        color: TYRE,
      },
      {
        id: `arm-${side}`,
        radius: 0.015,
        from: { part: null, offset: { x, y: arm } },
        to: { part: null, offset: { x, y: arm, z: d.seatDepth } },
        color: FRAME,
      },
      {
        id: `hanger-${side}`,
        radius: 0.01,
        from: { part: null, offset: { x, y: d.seatHeight, z: d.seatDepth } },
        to: { part: `footplate-${side}`, align: { x: outer } },
        color: FRAME,
      },
      {
        id: `wheel-${side}`,
        radius: wheel,
        from: {
          part: null,
          offset: { x: sign * (d.width / 2 - 0.03), y: wheel },
        },
        to: { part: null, offset: { x: (sign * d.width) / 2, y: wheel } },
        color: TYRE,
        surface: "rubber",
      },
      {
        id: `caster-${side}`,
        radius: caster,
        from: {
          part: null,
          offset: { x: x - 0.015, y: caster, z: d.seatDepth },
        },
        to: { part: null, offset: { x: x + 0.015, y: caster, z: d.seatDepth } },
        color: TYRE,
        surface: "rubber",
      },
      {
        id: `fork-${side}`,
        radius: 0.01,
        from: { part: `caster-${side}` },
        to: { part: null, offset: { x, y: d.seatHeight, z: d.seatDepth } },
        color: FRAME,
      },
    ],
  );
  const { parts, connections } = declareBoxes(boxes);
  return {
    id,
    name: selfPropelled ? "wheelchair" : "transport wheelchair",
    dimensions,
    parts: [...parts, ...declareBars(bars)],
    connections,
    joints: sides.flatMap(
      ({
        side,
        sign,
      }): IAutoMovieModelJoint<AutoMovieArchetypeWheelchair.Affordance>[] => [
        {
          id: `${side}Footplate`,
          kind: "pedal",
          at: { part: `footplate-${side}`, align: { y: "max" } },
          carries: [],
          width: d.seatWidth / 2,
        },
        {
          id: `${side}Spin`,
          kind: "knob",
          at: { part: `wheel-${side}`, ...AXLE },
          carries: [`wheel-${side}`, `spoke-${side}`],
          rides: null,
          travel: 360,
        },
        ...(selfPropelled
          ? [
              {
                id: `${side}Rim` as const,
                kind: "wheel" as const,
                at: {
                  part: `wheel-${side}`,
                  axes: "model" as const,
                  offset: { x: sign * 0.02 },
                  facing: {
                    out: { x: -sign, y: 0, z: 0 },
                    along: { x: 0, y: 0, z: 1 },
                  },
                },
                carries: [],
                grip: "power" as const,
                radius: WHEELCHAIR_RECIPE_RIM / 2,
              },
            ]
          : []),
      ],
    ),
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: null, offset: { y: d.seatHeight, z: d.seatDepth } },
        materialPart: "seat",
        depth: d.seatDepth,
        width: d.seatWidth,
        back: d.backHeight,
        footrests: { left: "leftFootplate", right: "rightFootplate" },
      },
      ...sides.map(({ side, sign }) => ({
        id: `${side}Handle` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `handle-${side}`,
          align: { y: "min" as const },
          axes: "model" as const,
          offset: { y: 0.014 },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: sign, y: 0, z: 0 },
          },
        },
        grip: "power" as const,
      })),
      ...sides.map(({ side }) => ({
        id: `${side}Arm` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: `arm-${side}`,
          axes: "model" as const,
          offset: { y: 0.015 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        length: d.seatDepth,
      })),
    ],
    physics: {
      mass: d.mass,
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
    },
  };
}
