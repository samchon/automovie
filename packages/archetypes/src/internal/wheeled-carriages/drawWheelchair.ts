import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { WHEELCHAIR_RECIPE_MODELS } from "./WHEELCHAIR_RECIPE_MODELS";
import { WHEELCHAIR_RECIPE_RANGES } from "./WHEELCHAIR_RECIPE_RANGES";
import { WHEELCHAIR_RECIPE_UNITS } from "./WHEELCHAIR_RECIPE_UNITS";
import { WHEELCHAIR_REFERENCE } from "./WHEELCHAIR_REFERENCE";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Row = IAutoMovieModelConstraint<Dimension>;

/** An angle a chair may have none of, short of a quarter turn, degrees. */
const LEAN = {
  required: true,
  minimum: 0,
  maximum: 90,
  open: "maximum",
  unit: "degrees",
  source: "A slope from level or from upright.",
} as const;

/** What a chair of no read model states of itself. */
const SPECIMEN: IAutoMovieModelOption<Dimension>["limits"] = {
  ...authoredLimits<Dimension>(WHEELCHAIR_RECIPE_UNITS, {
    seatWidth: "The seat has a width.",
    seatDepth: "The seat has a depth.",
    seatHeight: "The seat stands above the ground.",
    backHeight: "The backrest has a height.",
    armHeight: "The armrests stand above the seat.",
    footDrop: "The footplates hang below the seat.",
    wheelDiameter: "The rear wheels have a size.",
    casterDiameter: "The casters have a size.",
    length: "The chair has a length.",
    width: "The chair has a width.",
    height: "The push handles stand above the ground.",
    mass: "The chair has a mass.",
  }),
  backAngle: LEAN,
};

/** The rows that couple any chair's dimensions. */
const CHAIR: readonly Row[] = [
  {
    terms: { casterRise: 1, casterLeg: -1 },
    minimum: 0,
    reason: "A caster's crown stands over its wheel, half a fork leg clear of it.",
  },
  {
    terms: {
      seatHeight: 1,
      seatThickness: -1,
      frameTube: -2,
      casterRise: -1,
      casterDiameter: -1,
    },
    minimum: 0,
    reason: "The seat's rails run over the lower ones, which lie on the casters.",
  },
  {
    terms: { seatHeight: 1, footDrop: -1, plateThickness: -0.5 },
    minimum: 0.01,
    reason: "The footplates hang clear of the ground.",
  },
  {
    terms: { length: 1, wheelDiameter: -0.5, seatDepth: -1, plateDepth: -1 },
    minimum: 0,
    reason: "The footplates stand ahead of the seat.",
  },
  {
    terms: { seatDepth: 1, casterSetback: -1 },
    minimum: 0.1,
    reason: "The casters stand under the front of the seat.",
  },
];

/** A rear wheel's tyre and hub, and the handrim outside it, stand beside the seat. */
const beside = (rims: boolean): readonly Row[] => {
  const outside = rims ? { rimGap: -2, rimTube: -2 } : {};
  return [
    {
      terms: { width: 1, seatWidth: -1, tyreWidth: -2, ...outside },
      minimum: 0,
      reason: "The rear wheels stand beside the seat inside the overall width.",
    },
    {
      terms: {
        width: 1,
        seatWidth: -1,
        tyreWidth: -1,
        hubLength: -1,
        ...outside,
      },
      minimum: 0,
      reason: "The rear wheels' hubs turn beside the frame.",
    },
  ];
};
const RIMS: readonly Row[] = [
  {
    terms: { wheelDiameter: 1, rimDiameter: -1, rimTube: -1 },
    minimum: 0,
    reason: "A handrim is no larger than its wheel.",
  },
];

/** A lock's shoe swings through less than a quarter turn to its tyre. */
const LOCKS: Row = {
  terms: { lockReach: 1, lockThrow: -1 },
  minimum: 0.01,
  reason: "The lock's shoe reaches the tyre before its lever lies level.",
};

/** A wheelchair's draw: one row of the maker's sheet, or the author's own chair. */
export function drawWheelchair(
  params: AutoMovieArchetypeWheelchair.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const rims: boolean = params.kind === "selfPropelled";
  return withReference<Dimension>(
    {
      family: "wheelchair",
      units: WHEELCHAIR_RECIPE_UNITS,
      seed,
      fixed: params,
      limits: { seatTilt: LEAN },
      constraints: [
        ...CHAIR,
        ...beside(rims),
        ...(rims ? RIMS : []),
        ...(params.wheelLocks === true ? [LOCKS] : []),
      ],
      choices: {
        kind: {
          value: params.kind,
          options: {
            selfPropelled: modelsOf("selfPropelled", params.model),
            transport: modelsOf("transport", params.model),
          },
        },
      },
    },
    {
      ...WHEELCHAIR_REFERENCE.chair,
      ...(rims ? WHEELCHAIR_REFERENCE.rims : {}),
      ...(params.wheelLocks === true ? WHEELCHAIR_REFERENCE.locks : {}),
      ...(params.removableArmrests === true ? WHEELCHAIR_REFERENCE.mounts : {}),
    },
  );
}

/**
 * The sheet's rows of one kind, each with the ranges it states. The author's own
 * chair is one of them only when asked for, so that no seed draws it.
 */
function modelsOf(
  kind: AutoMovieArchetypeWheelchair.Kind,
  value: AutoMovieArchetypeWheelchair.Model | "specimen" | undefined,
): IAutoMovieModelOption<Dimension> {
  return {
    choices: {
      model: {
        value,
        options: {
          ...Object.fromEntries(
            Object.entries(WHEELCHAIR_RECIPE_MODELS[kind]).map((
              [model, figures],
            ) => [
              model,
              { figures, bands: WHEELCHAIR_RECIPE_RANGES[kind][model] },
            ]),
          ),
          ...(value === "specimen" ? { specimen: { limits: SPECIMEN } } : {}),
        },
      },
    },
  };
}
