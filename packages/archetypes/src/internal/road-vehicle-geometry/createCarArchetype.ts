import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { modelChoice } from "../authored-measures/modelChoice";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { CAR_DRESS } from "../vehicle-detail/CAR_DRESS";
import { declareVehicleLamps } from "../vehicle-structures/declareVehicleLamps";
import { CAR_BANDS } from "./CAR_BANDS";
import { CAR_BANDS_DATA_SHARED } from "./CAR_BANDS_DATA_SHARED";
import { CAR_BUILD } from "./CAR_BUILD";
import { CAR_CLASSES } from "./CAR_CLASSES";
import { CAR_COLORS } from "./CAR_COLORS";
import { CAR_MODELS } from "./CAR_MODELS";
import { CAR_RECIPE_UNITS } from "./CAR_RECIPE_UNITS";
import { CAR_SIZES } from "./CAR_SIZES";
import type { ICarBuild } from "./ICarBuild";
import type { ICarClass } from "./ICarClass";
import type { ICarGroup } from "./ICarGroup";
import { declareCarArches } from "./declareCarArches";
import { declareCarBelts } from "./declareCarBelts";
import { declareCarCabin } from "./declareCarCabin";
import { declareCarControls } from "./declareCarControls";
import { declareCarDoors } from "./declareCarDoors";
import { declareCarLamps } from "./declareCarLamps";
import { declareCarRear } from "./declareCarRear";
import { declareCarSeats } from "./declareCarSeats";
import { declareCarShell } from "./declareCarShell";
import { declareCarSideFrame } from "./declareCarSideFrame";
import { declareCarWheels } from "./declareCarWheels";
import { declareCarWipers } from "./declareCarWipers";
import { layoutCar } from "./layoutCar";
import { limitCarSizes } from "./limitCarSizes";
import { listCarConstraints } from "./listCarConstraints";
import { listCarSizes } from "./listCarSizes";
import { lookCar } from "./lookCar";
import { referCarBody } from "./referCarBody";
import { tieCarCatches } from "./tieCarCatches";
import { carSidePairs } from "./carSidePairs";
import { traitCarBody } from "./traitCarBody";

type Dimension = AutoMovieArchetypeCar.Dimension;
type Row = Readonly<Partial<Record<Dimension, number>>>;

/** A back that does not recline has an angle of 0. */
const RECLINE = {
  minimum: 0,
  maximum: 180,
  required: true,
  unit: "degrees",
  source: "Measure how far the seat back reclines in degrees.",
} as const;
/** A car with a whole cabin, whose body its class or its author states. */
export function createCarArchetype(
  { detail, ...params }: AutoMovieArchetypeCar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCar.Affordance,
  AutoMovieArchetypeCar.Dimension
> {
  const { drive } = params;
  const build: ICarBuild = { ...CAR_BUILD, ...params.build };
  const engine: boolean = params.engine ?? true;
  const { body } = params.kind === "own" ? params : CAR_CLASSES[params.kind];
  const traits = traitCarBody(body);
  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "car",
    limits: {
      ...limitCarSizes(CAR_SIZES),
      hipAboveSeat: {
        minimum: 0,
        maximum: "seatHeight",
        open: "both",
        required: true,
        unit: "m",
        source: "Measure the installed component in metres.",
      },
      recline: RECLINE,
    },
    units: CAR_RECIPE_UNITS,
    seed,
    fixed: params,
    constraints: listCarConstraints(traits, build, engine),
    choices: {
      kind: {
        value: params.kind,
        options: {
          sedan: classOf("sedan", params),
          hatchback: classOf("hatchback", params),
          van: classOf("van", params),
          pickup: classOf("pickup", params),
          ...(params.kind === "own"
            ? { own: bodyOf({ body, sizes: {} }, CAR_BANDS_DATA_SHARED, params) }
            : {}),
        },
      },
      drive: { value: drive, options: { left: {}, right: {} } },
    },
  };
  const layout = layoutCar(
    traits,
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
    lookCar(build, { ...CAR_COLORS, ...params.colors }),
  );
  const shell = declareCarShell(layout, engine, detail);
  const groups: readonly ICarGroup[] = [
    shell,
    declareCarWipers(layout),
    declareCarLamps(layout),
    declareCarRear(layout),
    declareCarWheels(layout),
    declareCarArches(layout),
    declareCarDoors(layout, params.cockpit !== undefined),
    declareCarSideFrame(layout),
    declareCarSeats(layout),
    declareCarControls(layout, params.cockpit),
    ...(params.cockpit === undefined
      ? []
      : [
          declareCarCabin(layout, params.cockpit.parkingBrake),
          declareCarBelts(layout),
        ]),
  ];
  const lamps = declareVehicleLamps(
    ["headlamp-left", "headlamp-right"],
    build.lamps,
  );
  const catches = tieCarCatches(layout, params.cockpit);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeCar.Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? "car",
    name: params.kind === "own" ? (params.name ?? "car") : params.kind,
    draw,
    materials: lamps.materials,
    parts: groups.flatMap((group) => group.parts).map((part) =>
      part.material === undefined ? { roughness: 0.8, ...part } : part,
    ),
    fits: groups.flatMap((group) => group.fits ?? []),
    connections: groups.flatMap((group) => group.connections ?? []),
    joints: groups.flatMap((group) => group.joints ?? []),
    sites: touching(groups.flatMap((group) => group.sites ?? [])),
    rig: {
      ...catches,
      restPairs: [{ from: "leftSteeringGrip", to: "rightSteeringGrip" }],
      symmetries: sidesAlike(
        carSidePairs(traits, params.cockpit !== undefined),
        "x",
        [
          { of: "wheel" },
          { of: "frontLeftWheel" },
          { of: "frontRightWheel" },
          ...(params.cockpit === undefined ? [] : [{ of: "turnSignalStalk" }]),
        ],
      ),
      channels: [...(catches.channels ?? []), ...lamps.channels],
      couplings: [
        ...(catches.couplings ?? []),
        ...groups.flatMap((group) => group.couplings ?? []),
      ],
    },
    lights: lamps.lights,
    outputs: lamps.outputs,
    physics: {
      mass: layout.d.mass,
      material: "composite",
      acoustic: "metal",
    },
  };
  return dressModel(model, detail, CAR_DRESS, () => shell.drawings);
}

/** What a body has: its author's sizes or the reference of each, and what they have to meet. */
function bodyOf(
  { body, sizes }: ICarClass,
  bands: IAutoMovieModelOption<Dimension>["bands"],
  params: Row,
): IAutoMovieModelOption<Dimension> {
  const traits = traitCarBody(body);
  const fixed: Partial<Record<Dimension, number>> = {};
  const laws: Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<never>>> = {};
  const reference = { ...referCarBody(traits), ...sizes };
  for (const name of Object.keys(reference) as (keyof typeof reference)[]) {
    const value = params[name] ?? reference[name];
    if (typeof value === "number") fixed[name] = value;
    else if (value !== undefined) laws[name] = value;
  }
  return {
    bands,
    fixed,
    laws,
    limits: limitCarSizes(listCarSizes(traits)),
  };
}

/**
 * The whole catalogue of a class, each model with its author's measurements, and a
 * specimen, of which nothing is known. Its author states what no other row gives.
 */
function classOf(
  kind: AutoMovieArchetypeCar.Kind,
  params: AutoMovieArchetypeCar.IParams,
): IAutoMovieModelOption<Dimension> {
  const fixed: Readonly<Record<string, Row | undefined>> | undefined = params.measurements;
  const models: Readonly<Record<string, Row>> = CAR_MODELS.figures[kind];
  const ranges: Readonly<Record<string, IAutoMovieModelOption<Dimension>["bands"]>> = CAR_MODELS.ranges;
  const tyres: Readonly<Record<string, Readonly<Record<string, Row>> | undefined>> = CAR_MODELS.tyres;
  const beside = Object.fromEntries(
    Object.keys(models).map((
      model,
    ): [string, Omit<IAutoMovieModelOption<Dimension>, "figures">] => {
      const wheels = tyres[model];
      return [
        model,
        {
          fixed: fixed?.[model],
          bands: ranges[model],
          ...(wheels === undefined && params.tyre === undefined
            ? {}
            : {
                choices: {
                  tyre: {
                    value: params.tyre,
                    options: Object.fromEntries(
                      Object.entries(wheels ?? {}).map(([tyre, figures]) => [tyre, { figures }]),
                    ),
                  },
                },
              }),
        },
      ];
    }),
  );
  return {
    ...bodyOf(CAR_CLASSES[kind], CAR_BANDS[kind], params),
    choices: {
      // What every car or its body asks for holds for a specimen too.
      model: modelChoice<Dimension>(params.model, models, CAR_RECIPE_UNITS, {}, beside),
    },
  };
}
