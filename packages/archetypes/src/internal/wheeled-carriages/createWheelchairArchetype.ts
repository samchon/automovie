import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelJoint,
  IAutoMovieModelOption,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { AXLE } from "../vehicle-structures/AXLE";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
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
  const wheel: number = sumArchetypeTerms([0.5, d.wheelDiameter]);
  const caster: number = sumArchetypeTerms([0.5, d.casterDiameter]);
  const arm: number = sumArchetypeTerms([1, d.seatHeight], [1, d.armHeight]);
  const plate: number = sumArchetypeTerms([1, d.seatHeight], [-1, d.footDrop]);
  const halfSeat: number = sumArchetypeTerms([0.5, d.seatWidth]);
  const footplateZ: number = sumArchetypeTerms([1, d.length], [-1, wheel]);
  /** A place across the chair, this far in from its half width on one side. */
  const across = (sign: number, inset: number): number =>
    sumArchetypeTerms([sign / 2, d.width], [-sign * inset]);
  // The sheet gives the seat's depth level and the back's height along its
  // slope. The seat's centre line leaves its front edge rearward, a tilt below
  // level, to the plane through the rear wheels' axle; its lower face lies half
  // its thickness under that line.
  const front: IAutoMovieModelAnchor = {
    part: null,
    offset: { y: d.seatHeight, z: d.seatDepth },
    turn: { x: -WHEELCHAIR_RECIPE_SEAT_PLANE },
    reach: { y: -0.015 },
  };
  const rear: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: {
        part: null,
        offset: { y: d.seatHeight, z: d.seatDepth },
        turn: { x: -(90 + WHEELCHAIR_RECIPE_SEAT_PLANE) },
      },
      stop: { plane: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } } },
    },
    axes: "model",
    turn: { x: -WHEELCHAIR_RECIPE_SEAT_PLANE },
    reach: { y: -0.015 },
  };
  const sides = [
    { side: "left", sign: 1, x: halfSeat, outer: "max", inner: "min" },
    {
      side: "right",
      sign: -1,
      x: sumArchetypeTerms([-1, halfSeat]),
      outer: "min",
      inner: "max",
    },
  ] as const;

  const boxes: IBoxRow[] = [
    {
      id: "back",
      size: [d.seatWidth, d.backHeight, 0.03],
      on: {
        part: "seat",
        align: { z: "min" },
        axes: "model",
        turn: { x: sumArchetypeTerms([-1, d.backAngle]) },
      },
      by: { y: "min" },
      color: CLOTH,
    },
    ...sides.flatMap(({ side, sign, inner }): IBoxRow[] => [
      {
        id: `footplate-${side}`,
        size: [halfSeat, 0.01, WHEELCHAIR_RECIPE_PLATE],
        on: {
          part: null,
          offset: {
            x: 0,
            y: plate,
            z: footplateZ,
          },
        },
        by: { x: inner, z: "max" },
        color: TYRE,
      },
      {
        id: `spoke-${side}`,
        size: [0.006, sumArchetypeTerms([1.8, wheel]), 0.02],
        on: {
          part: null,
          offset: { x: across(sign, 0.015), y: wheel },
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
        // Up the back's slope to the stated height, at the frame's side.
        to: {
          part: null,
          cast: {
            from: { part: "back", align: { y: "min" } },
            stop: {
              plane: {
                part: null,
                offset: { y: sumArchetypeTerms([1, d.height], [-0.014]) },
              },
            },
          },
          axes: "model",
          offset: { x },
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
          offset: { x: across(sign, 0.03), y: wheel },
        },
        to: { part: null, offset: { x: across(sign, 0), y: wheel } },
        color: TYRE,
        surface: "rubber",
      },
      {
        id: `caster-${side}`,
        radius: caster,
        from: {
          part: null,
          offset: {
            x: sumArchetypeTerms([1, x], [-0.015]),
            y: caster,
            z: d.seatDepth,
          },
        },
        to: {
          part: null,
          offset: {
            x: sumArchetypeTerms([1, x], [0.015]),
            y: caster,
            z: d.seatDepth,
          },
        },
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
    parts: [
      ...parts,
      {
        id: "seat",
        color: CLOTH,
        shape: {
          type: "plate",
          width: d.seatWidth,
          thickness: 0.03,
          from: rear,
          to: front,
          lies: "above",
        },
      },
      ...declareBars(bars),
    ],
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
          width: halfSeat,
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
