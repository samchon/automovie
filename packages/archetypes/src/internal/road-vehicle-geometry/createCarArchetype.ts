import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { specimenLimits } from "../authored-measures/specimenLimits";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { CAR_BANDS } from "./CAR_BANDS";
import { CAR_BODY_REASONS } from "./CAR_BODY_REASONS";
import { CAR_BODY_REFERENCE } from "./CAR_BODY_REFERENCE";
import { CAR_BUILD } from "./CAR_BUILD";
import { CAR_MODELS } from "./CAR_MODELS";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { CAR_VEHICLE } from "./CAR_VEHICLE";
import type { ICarBuild } from "./ICarBuild";
import type { ICarGroup } from "./ICarGroup";
import { declareCarArches } from "./declareCarArches";
import { declareCarBelts } from "./declareCarBelts";
import { declareCarCabin } from "./declareCarCabin";
import { declareCarControls } from "./declareCarControls";
import { declareCarDoors } from "./declareCarDoors";
import { declareCarRear } from "./declareCarRear";
import { declareCarSeats } from "./declareCarSeats";
import { declareCarShell } from "./declareCarShell";
import { declareCarWheels } from "./declareCarWheels";
import { declareCarWipers } from "./declareCarWipers";
import { layoutCar } from "./layoutCar";
import { listCarConstraints } from "./listCarConstraints";
import { tieCarCatches } from "./tieCarCatches";

type Dimension = AutoMovieArchetypeCar.Dimension;
type Model = AutoMovieArchetypeCar.Model;
type Row = Readonly<Partial<Record<Dimension, number>>>;
type Limits = Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>;

const LENGTH = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "m",
  source: "Measure the installed component in metres.",
} as const;
const ANGLE = {
  ...LENGTH,
  unit: "degrees",
  minimum: 0,
  maximum: 180,
  source: "Measure the opening or inclination in degrees.",
} as const;
/** An edge that leans less than level. */
const CUT = { ...ANGLE, maximum: 90, open: "both" } as const;
/** A back that does not recline has an angle of 0. */
const RECLINE = {
  minimum: 0,
  maximum: 180,
  required: true,
  unit: "degrees",
  source: "Measure how far the seat back reclines in degrees.",
} as const;
const RATIO = {
  ...LENGTH,
  unit: "",
  source: "Use the steering gear specification.",
} as const;
const MASS = {
  ...LENGTH,
  unit: "kg",
  source: "Supply the measured kerb mass in kilograms.",
} as const;
const CLASS_LIMITS: Record<AutoMovieArchetypeCar.Kind, Limits> = {
  sedan: {
    frontOverhang: LENGTH,
    wheelDiameter: LENGTH,
    lockTurns: RATIO,
    steeringRatio: RATIO,
    bootSwing: ANGLE,
    mass: MASS,
  },
  hatchback: { frontOverhang: LENGTH, steeringRatio: RATIO, bootSwing: ANGLE },
  van: { lockTurns: RATIO, seatHeight: LENGTH },
  pickup: {
    frontOverhang: LENGTH,
    lockTurns: RATIO,
    steeringRatio: RATIO,
    bedDepth: LENGTH,
    seatHeight: LENGTH,
  },
};

const MODEL_LIMITS: Partial<Record<Model, Limits>> = {
  corolla: { height: LENGTH },
  camry: { length: LENGTH },
  transitL2: {
    loadLength: LENGTH,
    sideDoorHeight: LENGTH,
    sideStep: LENGTH,
    cargoFloor: LENGTH,
    mass: MASS,
  },
};

/** A sedan, hatchback, panel van or crew-cab pickup with a whole cabin. */
export function createCarArchetype(
  params: AutoMovieArchetypeCar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> {
  const { drive } = params;
  const build: ICarBuild = { ...CAR_BUILD, ...params.build };
  const engine: boolean = params.engine ?? true;
  const draw: IAutoMovieModelDraw<Dimension> = takeStatedSizes<Dimension>({
    family: "car",
    limits: {
      steeringDiameter: LENGTH,
      steeringAngle: ANGLE,
      pedalPlane: ANGLE,
      seatAft: LENGTH,
      hipAboveSeat: { ...LENGTH, maximum: "seatHeight", open: "both" },
      pedalTravel: LENGTH,
      bonnetSwing: ANGLE,
      recline: RECLINE,
      bumpTravel: LENGTH,
      droopTravel: LENGTH,
    },
    units: CAR_RECIPE_UNITS,
    seed,
    fixed: params,
    constraints: listCarConstraints(params.kind, build, engine),
    choices: {
      kind: {
        value: params.kind,
        options: {
          sedan: classOf("sedan", params),
          hatchback: classOf("hatchback", params),
          van: classOf("van", params),
          pickup: classOf("pickup", params),
        },
      },
      drive: { value: drive, options: { left: {}, right: {} } },
    },
  });
  const layout = layoutCar(
    params.kind,
    drive === "right" ? -1 : 1,
    {
      length: { dimension: "length" },
      width: { dimension: "width" },
      height: { dimension: "height" },
      wheelbase: { dimension: "wheelbase" },
      wheelDiameter: { dimension: "wheelDiameter" },
      tyreWidth: { dimension: "tyreWidth" },
      wheelInset: { dimension: "wheelInset" },
      frontWheelhouse: { dimension: "frontWheelhouse" },
      rearWheelhouse: { dimension: "rearWheelhouse" },
      wheelClearance: { dimension: "wheelClearance" },
      floorHeight: { dimension: "floorHeight" },
      beltHeight: { dimension: "beltHeight" },
      bonnetDrop: { dimension: "bonnetDrop" },
      bumperTop: { dimension: "bumperTop" },
      windowHeight: { dimension: "windowHeight" },
      doorAxle: { dimension: "doorAxle" },
      frontDoor: { dimension: "frontDoor" },
      rearDoorAxle: { dimension: "rearDoorAxle" },
      rearDoorCut: { dimension: "rearDoorCut" },
      rearWindowTravel: { dimension: "rearWindowTravel" },
      pillarSeat: { dimension: "pillarSeat" },
      rearSeatPillar: { dimension: "rearSeatPillar" },
      rowPitch: { dimension: "rowPitch" },
      footwell: { dimension: "footwell" },
      occupantOffset: { dimension: "occupantOffset" },
      footOffset: { dimension: "footOffset" },
      footLength: { dimension: "footLength" },
      steeringAft: { dimension: "steeringAft" },
      steeringHeight: { dimension: "steeringHeight" },
      latchPull: { dimension: "latchPull" },
      hornPress: { dimension: "hornPress" },
      buttonPress: { dimension: "buttonPress" },
      gearSwing: { dimension: "gearSwing" },
      parkingSwing: { dimension: "parkingSwing" },
      seatHeight: { dimension: "seatHeight" },
      seatAft: { dimension: "seatAft" },
      hipAboveSeat: { dimension: "hipAboveSeat" },
      pedalPlane: { dimension: "pedalPlane" },
      steeringDiameter: { dimension: "steeringDiameter" },
      steeringAngle: { dimension: "steeringAngle" },
      steeringRatio: { dimension: "steeringRatio" },
      lockTurns: { dimension: "lockTurns" },
      doorSwing: { dimension: "doorSwing" },
      pedalTravel: { dimension: "pedalTravel" },
      bonnetSwing: { dimension: "bonnetSwing" },
      recline: { dimension: "recline" },
      bumpTravel: { dimension: "bumpTravel" },
      droopTravel: { dimension: "droopTravel" },
      bootSwing: { dimension: "bootSwing" },
      sideDoorWidth: { dimension: "sideDoorWidth" },
      sideDoorHeight: { dimension: "sideDoorHeight" },
      sideStep: { dimension: "sideStep" },
      cargoFloor: { dimension: "cargoFloor" },
      loadLength: { dimension: "loadLength" },
      bedLength: { dimension: "bedLength" },
      bedWidth: { dimension: "bedWidth" },
      bedDepth: { dimension: "bedDepth" },
      bedFloor: { dimension: "bedFloor" },
      frontOverhang: { dimension: "frontOverhang" },
      mass: { dimension: "mass" },
    },
    build,
  );
  const groups: readonly ICarGroup[] = [
    declareCarShell(layout, engine),
    declareCarWipers(layout),
    declareCarRear(layout),
    declareCarWheels(layout),
    declareCarArches(layout),
    declareCarDoors(layout, params.cockpit !== undefined),
    declareCarSeats(layout, params.recline > 0),
    declareCarControls(layout, params.cockpit),
    ...(params.cockpit === undefined
      ? []
      : [
          declareCarCabin(layout, params.cockpit.parkingBrake),
          declareCarBelts(layout),
        ]),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "car",
    name: params.kind,
    draw,
    runningGear: CAR_VEHICLE,
    parts: groups.flatMap((group) => group.parts),
    connections: groups.flatMap((group) => group.connections ?? []),
    joints: groups.flatMap((group) => group.joints ?? []),
    sites: touching(groups.flatMap((group) => group.sites ?? [])),
    rig: tieCarCatches(layout, params.cockpit),
    physics: {
      mass: layout.d.mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}

/** The author's sizes of the body and cabin, or the class's reference for each. */
function bodyOf(kind: AutoMovieArchetypeCar.Kind, params: Row): Row {
  return Object.fromEntries(
    Object.entries(CAR_BODY_REFERENCE[kind]).map(([id, reference]) => [
      id,
      params[id as Dimension] ?? reference,
    ]),
  );
}

/** Each of those sizes is a length or an angle above zero. */
function bodyLimits(kind: AutoMovieArchetypeCar.Kind): Limits {
  return Object.fromEntries(
    (Object.keys(CAR_BODY_REFERENCE[kind]) as Dimension[]).map((id) => {
      const limit = CAR_RECIPE_UNITS[id] === "degrees" ? CUT : LENGTH;
      return [id, { ...limit, source: CAR_BODY_REASONS[id] ?? limit.source }];
    }),
  );
}

/**
 * The whole catalogue of a class, each model with its author's measurements, and
 * a specimen whose author states what a read model would give.
 */
function classOf(
  kind: AutoMovieArchetypeCar.Kind,
  params: AutoMovieArchetypeCar.IParams,
): IAutoMovieModelOption<Dimension> {
  const fixed: Readonly<Record<string, Row | undefined>> | undefined = params.measurements;
  const models: Readonly<Record<string, Row>> = CAR_MODELS.figures[kind];
  const ranges: Readonly<Record<string, IAutoMovieModelOption<Dimension>["bands"]>> = CAR_MODELS.ranges;
  const limits: Readonly<Record<string, Limits | undefined>> = MODEL_LIMITS;
  const tyres: Readonly<Record<string, Readonly<Record<string, Row>> | undefined>> = CAR_MODELS.tyres;
  const specimen: Limits = specimenLimits<Dimension>(
    Object.entries(models).flatMap(([model, figures]) => [
      figures,
      ranges[model] ?? {},
      limits[model] ?? {},
      ...Object.values(tyres[model] ?? {}),
    ]),
    CAR_RECIPE_UNITS,
    [CLASS_LIMITS[kind], CAR_BODY_REFERENCE[kind], CAR_BANDS[kind]].flatMap(
      (row) => Object.keys(row),
    ),
  );
  const rows: Readonly<Record<string, Row | undefined>> = {
    ...models,
    specimen: undefined,
  };
  return {
    bands: CAR_BANDS[kind],
    fixed: bodyOf(kind, params),
    limits: { ...CLASS_LIMITS[kind], ...bodyLimits(kind) },
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(rows).map(([model, figures]) => {
            const wheels = tyres[model];
            return [model, {
              figures,
              fixed: fixed?.[model],
              limits: model === "specimen" ? specimen : limits[model],
              bands: ranges[model],
              ...(wheels === undefined && params.tyre === undefined ? {} : {
                choices: {
                  tyre: {
                    value: params.tyre,
                    options: Object.fromEntries(
                      Object.entries(wheels ?? {}).map(([tyre, size]) => [tyre, { figures: size }]),
                    ),
                  },
                },
              }),
            }];
          }),
        ),
      },
    },
  };
}
