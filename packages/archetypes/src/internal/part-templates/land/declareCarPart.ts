import type {
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../../models/vehicles/land/AutoMovieArchetypeCar";
import { sum } from "../../authored-measures/sum";
import { MEASURE } from "../../authored-measures/MEASURE";
import { sidesAlike } from "../../contact-surfaces/sidesAlike";
import { shutUntilAny } from "../../rig-ties/shutUntilAny";
import { CAR_BANDS } from "../../road-vehicle-geometry/CAR_BANDS";
import { CAR_BANDS_DATA_SHARED } from "../../road-vehicle-geometry/CAR_BANDS_DATA_SHARED";
import { CAR_BUILD } from "../../road-vehicle-geometry/CAR_BUILD";
import { CAR_CLASSES } from "../../road-vehicle-geometry/CAR_CLASSES";
import { CAR_COLORS } from "../../road-vehicle-geometry/CAR_COLORS";
import { CAR_MODELS } from "../../road-vehicle-geometry/CAR_MODELS";
import { CAR_RANGER_TYRES } from "../../road-vehicle-geometry/CAR_RANGER_TYRES";
import { CAR_RECIPE_UNITS } from "../../road-vehicle-geometry/CAR_RECIPE_UNITS";
import { CAR_READINGS } from "../../road-vehicle-geometry/CAR_READINGS";
import { CAR_TRANSIT } from "../../road-vehicle-geometry/CAR_TRANSIT";
import type { ICarBuild } from "../../road-vehicle-geometry/ICarBuild";
import type { ICarTraits } from "../../road-vehicle-geometry/ICarTraits";
import { carSidePairs } from "../../road-vehicle-geometry/carSidePairs";
import { referCarBody } from "../../road-vehicle-geometry/referCarBody";
import { steerWheel } from "../../road-vehicle-geometry/steerWheel";
import { steeringRange } from "../../road-vehicle-geometry/steeringRange";
import { traitCarBody } from "../../road-vehicle-geometry/traitCarBody";
import type { IPartTravel } from "../IPartTravel";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMechanism } from "../mechanism/IPartMechanism";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { catching } from "../mechanism/catching";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { gripContact } from "../mechanism/gripContact";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { roundContact } from "../mechanism/roundContact";
import { seatContact } from "../mechanism/seatContact";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { zeroOrMore } from "../zeroOrMore";
import { fitCarBelt } from "./fitCarBelt";
import { fitCarConsole } from "./fitCarConsole";
import { REAR_DOOR_UNITS } from "./REAR_DOOR_UNITS";
import { rearDoorLaws } from "./rearDoorLaws";
import { vehicleLamps } from "./vehicleLamps";

type Dimension = AutoMovieArchetypeCar.Dimension;
type Drawn = Dimension | keyof typeof REAR_DOOR_UNITS | "heelReach" | "pedalRise"
  | "brakeLength" | "brakeRun" | "brakeRise";
type Size = Readonly<Record<Drawn, PartMeasure>>;
type Paint = Readonly<Record<AutoMovieArchetypeCar.Colored, string>>;

/** Default specimen baseline where a read model or class leaves a figure open. */
const BASE_FALLBACK: Readonly<Partial<Record<Dimension, PartMeasure>>> = {
  length: 4.63,
  width: 1.78,
  height: 1.435,
  wheelbase: 2.7,
  wheelDiameter: 0.632,
  tyreWidth: 0.205,
  frontWheelhouse: 0.42,
  rearWheelhouse: 0.27,
  floorHeight: 0.3,
  beltHeight: plus(CAR_READINGS.rocker, CAR_READINGS.belt),
  frontDoor: CAR_READINGS.doorSpan,
  rearDoorAxle: 0.25,
  rearDoorCut: 45,
  rearWindowTravel: 0.1,
  pillarSeat: CAR_READINGS.pillarSeat,
  rearSeatPillar: CAR_READINGS.rearSeat,
  rowPitch: 0.85,
  seatHeight: 0.27,
  seatAft: 0.84,
  hipAboveSeat: 0.1,
  pedalPlane: 57,
  steeringDiameter: 0.37,
  steeringAngle: 22,
  steeringRatio: 14.5,
  lockTurns: 2.6,
  doorSwing: 68,
  pedalTravel: 0.08,
  bonnetSwing: 52,
  recline: 35,
  bumpTravel: 0.08,
  droopTravel: 0.08,
  bootSwing: 75,
  sideDoorWidth: 1.03,
  sideDoorHeight: 1.301,
  sideStep: 0.41,
  cargoFloor: 0.58,
  loadLength: 2.6,
  bedLength: 1.514,
  bedWidth: 1.585,
  bedDepth: 0.53,
  bedFloor: 0.86,
  frontOverhang: 0.9,
  mass: 1380,
};

type Tyres = Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>;

/** The tyres of each class that is offered on more than one. */
const CLASS_TYRES: Readonly<Partial<Record<AutoMovieArchetypeCar.Kind | "own", Tyres>>> = {
  van: CAR_TRANSIT.tyres,
  pickup: CAR_RANGER_TYRES,
};

/** The seat backs turn or are fixed by the angle that they recline. */
const SEAT_BACKS: IPartTravel = { axis: "seatBacks", moving: "reclining", fixed: "fixed" };

/** What any other car is offered on, which has the sizes of the car itself. */
const SINGLE_TYRE: Tyres = { single: {} };

/** Reference body used by an unseeded part with no requested catalogue model. */
const REFERENCE_MODEL = {
  sedan: "corolla",
  hatchback: "jazzElegance",
  van: "transitL1",
  pickup: "ranger4x2",
} as const satisfies Record<AutoMovieArchetypeCar.Kind, AutoMovieArchetypeCar.Model>;

/**
 * Declare a four-wheeled road car (sedan, hatchback, van, pickup or authored body) as a composable
 * part standing at `Y = 0` under the middle of its wheelbase, facing `+Z`.
 *
 * The compiler reports a tyre that the car is not offered on, with those that it is. The car then
 * stands on the first of them that fits its stated sizes.
 */
export function declareCarPart(params: AutoMovieArchetypeCar.IPartParams = {}): IAutoMoviePartAssembly {
  const { tyre, ...rest } = params;
  const car: IAutoMoviePartAssembly = drawnCar(rest);
  if (tyre === undefined) return car;
  const { kind = "sedan", model } = rest;
  const modelTyres: Readonly<Record<string, Tyres | undefined>> = CAR_MODELS.tyres;
  const offered: Tyres =
    (model === undefined ? undefined : modelTyres[model]) ?? CLASS_TYRES[kind] ?? SINGLE_TYRE;
  // The chosen tyre gives its sizes, so only what the author states stays beside them.
  const given: ReadonlySet<string> = new Set(Object.values(offered).flatMap(Object.keys));
  const stated: ReadonlySet<string> = new Set(
    Object.entries(rest).flatMap(([name, value]) => (value === undefined ? [] : [name])),
  );
  const drawn = car.uses["drawn"]!;
  const draw = drawn.draw!;
  return {
    ...car,
    uses: {
      ...car.uses,
      drawn: {
        ...drawn,
        bindings: Object.fromEntries(
          Object.entries(drawn.bindings ?? {}).filter(
            ([name]) => !given.has(name) || stated.has(name),
          ),
        ),
        draw: {
          ...draw,
          choices: {
            ...draw.choices,
            tyre: {
              value: tyre,
              options: Object.fromEntries(
                Object.entries(offered).map(([name, figures]) => [name, { figures }]),
              ),
            },
          },
        },
      },
    },
  };
}

/** The car with every size that its author, its model or its class gives. */
function drawnCar(params: Omit<AutoMovieArchetypeCar.IPartParams, "tyre">): IAutoMoviePartAssembly {
  const {
    kind = "sedan",
    drive = "left",
    model,
    engine = true,
    body: ownBody,
    cockpit,
    build: statedBuild,
    colors,
    drawings,
    ...stated
  } = params;
  const build: ICarBuild = { ...CAR_BUILD, ...statedBuild };
  const paint: Paint = { ...CAR_COLORS, ...colors };
  const body = kind === "own" ? (ownBody ?? CAR_CLASSES.sedan.body) : CAR_CLASSES[kind].body;
  const traits: ICarTraits = traitCarBody(body);

  const classSizes = kind === "own" ? {} : CAR_CLASSES[kind].sizes;
  const bands = kind === "own" ? CAR_BANDS_DATA_SHARED : CAR_BANDS[kind];
  const models =
    kind === "own"
      ? {}
      : (CAR_MODELS.figures[kind] as Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>);
  const modelKeys = Object.keys(models);
  const chosenModel: string | undefined =
    model === "specimen" || kind === "own" ? undefined : model ?? REFERENCE_MODEL[kind];
  const listed = chosenModel === undefined ? {} : models[chosenModel];
  const rangesMap = CAR_MODELS.ranges as Readonly<
    Record<string, Readonly<Partial<Record<Dimension, Parameters<typeof middled<Dimension>>[0][Dimension]>>>>
  >;
  const modelRanges = chosenModel === undefined ? undefined : rangesMap[chosenModel];
  const ranged = modelRanges === undefined ? {} : middled<Dimension>(modelRanges);

  const defaults: Partial<Record<Dimension, PartMeasure>> = {
    ...BASE_FALLBACK,
    ...referCarBody(traits),
    ...middled<Dimension>(bands),
    ...classSizes,
    ...ranged,
    ...listed,
  };

  // Keep only defaults of installed equipment. Explicit inputs are applied afterwards so
  // an incompatible author measurement stays visible to the unread-name diagnostic.
  const omit = (...names: Dimension[]): void => {
    for (const name of names) delete defaults[name];
  };
  if (traits.sliding) omit("floorHeight");
  else omit("sideStep", "sideDoorWidth", "sideDoorHeight");
  if (traits.rear !== "room") omit("loadLength", "cargoFloor");
  if (traits.rear !== "bed") omit("bedFloor", "bedWidth", "bedLength", "bedDepth");
  else omit("beltHeight");
  if (traits.parted) omit("bootSwing", "rearWheelhouse");
  if (traits.rows === 1) omit("rearWindowTravel");
  if (traits.rows === 1 || traits.parted) omit("rearDoorAxle", "rearSeatPillar");
  if (traits.rows === 1 || !traits.parted) omit("rowPitch");
  if (!traits.passes) omit("rearDoorCut");
  if (!cockpit) omit("hornPress", "gearSwing", "latchPull");
  if (cockpit?.parkingBrake !== "lever") omit("parkingSwing");
  if (cockpit?.parkingBrake !== "button" && cockpit?.start !== "button") omit("buttonPress");

  return declareDrawnPart<Drawn>(
    {
      family: "car",
      units: {
        ...CAR_RECIPE_UNITS, ...REAR_DOOR_UNITS,
        heelReach: "m", pedalRise: "m", brakeLength: "m", brakeRun: "m", brakeRise: "m",
      },
      laws: {
        ...rearDoorLaws(traits, build),
        ...(cockpit?.parkingBrake === "lever" ? {
          brakeLength: { type: "distance", offsets: ["brakeRun", "brakeRise"] },
        } : {}),
        heelReach: { type: "projection", length: "footLength", angle: "pedalPlane", axis: "along" },
        pedalRise: { type: "projection", length: "footLength", angle: "pedalPlane", axis: "across" },
      },
      constraints: [
        {
          terms: { frontWheelhouse: 1, wheelInset: -1, tyreWidth: -1 },
          minimum: sum<never>(build.hub.cap, build.sheet.liner),
          reason: "The front wheelhouse is deeper than its tyre is wide.",
        },
        {
          terms: { doorAxle: 1, wheelDiameter: -0.5, wheelClearance: -1 },
          minimum: build.sheet.liner,
          reason: "The front door hangs behind the front wheel arch.",
        },
        {
          terms: { frontOverhang: 1, wheelDiameter: -0.5, wheelClearance: -1 },
          minimum: build.sheet.bumper,
          reason: "The front wheel arch ends behind the bumper.",
        },
      ],
      limits: {
        ...(traits.passes ? {
          rearDoorCut: {
            unit: "degrees", minimum: 0, maximum: 90, open: "both", required: true,
            source: "The rear door edge slopes from the sill to the jamb.",
          },
        } : {}),
        seatAft: {
          unit: "m",
          minimum: 0,
          maximum: null,
          open: "minimum",
          required: true,
          source: "Driver seating reference aft of the accelerator heel point.",
        },
        pedalPlane: {
          unit: "degrees",
          minimum: 0,
          maximum: 90,
          open: "both",
          required: true,
          source: "Pedal plane angle in degrees.",
        },
      },
      choices: {
        ...(model === undefined ? {} : {
          model: {
            value: model,
            options: Object.fromEntries([...modelKeys, "specimen"].map((key) => [key, {}])),
          },
        }),
        [SEAT_BACKS.axis]: zeroOrMore<Drawn>(
          "recline",
          "degrees",
          { zero: SEAT_BACKS.fixed, more: SEAT_BACKS.moving },
          "A seat back without recline is one piece with its seat.",
        ),
      },
    },
    {
      ...sized<Dimension>(defaults, stated),
      ...(cockpit?.parkingBrake === "lever" ? {
        brakeRun: plus(build.parking.behind, build.parking.ahead),
        brakeRise: build.parking.rise,
      } : {}),
    },
    (size) =>
      carAssembly(
        size,
        traits,
        build,
        paint,
        drive === "right" ? -1 : 1,
        engine,
        cockpit,
        drawings,
      ),
  );
}

function carAssembly(
  S: Size,
  traits: ICarTraits,
  build: ICarBuild,
  paint: Paint,
  driverSign: 1 | -1,
  hasEngine: boolean,
  cockpit: AutoMovieArchetypeCar.IPartParams["cockpit"],
  drawings: AutoMovieArchetypeCar.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const halfW: PartMeasure = times(0.5, S.width);
  const halfWb: PartMeasure = times(0.5, S.wheelbase);
  const frontZ: PartMeasure = plus(halfWb, S.frontOverhang);
  const rearZ: PartMeasure = minus(frontZ, S.length);
  const wheelR: PartMeasure = times(0.5, S.wheelDiameter);
  const floorY: PartMeasure = traits.sliding ? S.sideStep : S.floorHeight;
  const beltY: PartMeasure = S.beltHeight;
  const roofY: PartMeasure = S.height;
  const bonnetY: PartMeasure = minus(beltY, S.bonnetDrop);
  const frontDoorFront: PartMeasure = minus(halfWb, S.doorAxle);
  const frontDoorBack: PartMeasure = minus(frontDoorFront, S.frontDoor);
  const rearDoorBack: PartMeasure = traits.passes
    ? minus(S.jambAhead, halfWb)
    : traits.parted ? minus(frontDoorBack, S.frontDoor) : minus(S.rearDoorAxle, halfWb);
  const rearDoorSpan = minus(frontDoorBack, rearDoorBack);
  const cabinBack: PartMeasure = traits.rear === "bed"
    ? minus(S.bedFront, halfWb)
    : traits.rows === 2 ? rearDoorBack : frontDoorBack;
  const seatY: PartMeasure = minus(plus(floorY, S.seatHeight), S.hipAboveSeat);
  const driverX: PartMeasure = times(driverSign, S.occupantOffset);
  const passengerX: PartMeasure = product(times(-1, driverSign), S.occupantOffset);
  const seatZ: PartMeasure = plus(frontDoorBack, S.pillarSeat);
  const rearSeatZ = traits.parted ? minus(seatZ, S.rowPitch) : plus(rearDoorBack, S.rearSeatPillar);
  const firewallZ = plus(seatZ, S.footwell);
  const firewallFront = plus(firewallZ, build.sheet.skin);
  const bumperBack = minus(frontZ, build.sheet.bumper);
  const pedalZ = plus(seatZ, S.seatAft);
  const heelZ = minus(pedalZ, S.heelReach);
  const wheelCenterZ = minus(pedalZ, S.steeringAft);
  const wheelCenterY: PartMeasure = plus(floorY, S.steeringHeight);

  // The steering face points up and toward the driver. Positive offsets follow that normal.
  const wheelTurn = tilted("x", minus(S.steeringAngle, 90));
  const hub: PartPoint = [driverX, wheelCenterY, wheelCenterZ];

  const bodyFinish = { ...BY_VOLUME, color: paint.body };
  const doorFinish = { ...BY_VOLUME, color: paint.doors };
  const glassFinish = { ...BY_VOLUME, color: paint.glass, ...CLEAR_PANE };
  const seatFinish = { ...BY_VOLUME, color: paint.seats };
  const trimFinish = { ...BY_VOLUME, color: paint.trim };
  const tyreFinish = { ...BY_VOLUME, color: paint.tyres };
  const metalFinish = { ...BY_VOLUME, color: paint.metal };
  const engineFinish = { ...BY_VOLUME, color: paint.engine };
  const columnFinish = { ...BY_VOLUME, color: paint.column };

  const solids: Record<string, IPartSolid> = {
    floor: blockSolid(
      "steel",
      [times(-1, halfW), minus(floorY, build.sheet.floor), rearZ],
      [halfW, floorY, frontZ],
      bodyFinish,
    ),
    roof: blockSolid(
      "steel",
      [times(-1, halfW), minus(roofY, build.sheet.roof), cabinBack],
      [halfW, roofY, frontDoorFront],
      bodyFinish,
    ),
    bumper: blockSolid(
      "abs",
      [times(-1, halfW), minus(S.bumperTop, 0.25), bumperBack],
      [halfW, S.bumperTop, frontZ],
      trimFinish,
    ),
    rearBumper: blockSolid(
      "abs",
      [times(-1, halfW), minus(S.bumperTop, 0.25), rearZ],
      [halfW, S.bumperTop, plus(rearZ, build.sheet.bumper)],
      trimFinish,
    ),
    firewall: blockSolid(
      "steel",
      [times(-1, halfW), floorY, firewallZ],
      [halfW, beltY, firewallFront],
      bodyFinish,
    ),
    windshield: blockSolid(
      "glass",
      [minus(build.sheet.wall, halfW), beltY, frontDoorFront],
      [minus(halfW, build.sheet.wall), minus(roofY, build.sheet.roof), plus(frontDoorFront, build.sheet.pane)],
      glassFinish,
    ),
    steeringColumn: {
      ...tubeSolid("steel", [times(0.5, build.steering.column), 0], build.steering.length, hub,
        { ...columnFinish, turn: wheelTurn }),
      origin: [0, build.steering.length, 0],
    },
    driverCushion: boxSolid(
      "foamRubber",
      [build.seat.width, build.seat.cushion, build.seat.depth],
      [driverX, minus(seatY, times(0.5, build.seat.cushion)), seatZ],
      seatFinish,
    ),
    passengerCushion: boxSolid(
      "foamRubber",
      [build.seat.width, build.seat.cushion, build.seat.depth],
      [passengerX, minus(seatY, times(0.5, build.seat.cushion)), seatZ],
      seatFinish,
    ),
  };

  if (hasEngine) {
    const { width, height, gap } = build.engine;
    const halfEngine: PartMeasure = times(width, minus(halfW, S.frontWheelhouse));
    solids.engine = blockSolid(
      "aluminium",
      [times(-1, halfEngine), floorY, plus(firewallFront, gap)],
      [halfEngine, plus(floorY, times(height, minus(bonnetY, floorY))), minus(bumperBack, gap)],
      engineFinish,
    );
  }

  const sites: Record<string, IPartContact> = {
    driverSeat: seatContact(
      [build.seat.width, build.seat.depth],
      [driverX, seatY, plus(seatZ, times(0.5, build.seat.depth))],
    ),
    passengerSeat: seatContact(
      [build.seat.width, build.seat.depth],
      [passengerX, seatY, plus(seatZ, times(0.5, build.seat.depth))],
    ),
    driverLeftRest: padContact(
      [0.14, 0.25],
      [plus(driverX, S.footOffset), floorY, heelZ],
      facing("+y"),
    ),
    passengerLeftRest: padContact(
      [0.14, 0.25],
      [plus(passengerX, S.footOffset), floorY, heelZ],
      facing("+y"),
    ),
    passengerRightRest: padContact(
      [0.14, 0.25],
      [minus(passengerX, S.footOffset), floorY, heelZ],
      facing("+y"),
    ),
  };

  const members: Record<string, IPartMember> = {};
  const couplings: NonNullable<IPartMechanism["couplings"]>[number][] = [];
  const { margin, proud, head: headLamp, front: frontInd, rear: rearLamp } = build.lamps;
  const lampRoom: PartMeasure = minus(bonnetY, S.bumperTop);
  const noseY: PartMeasure = plus(S.bumperTop, times(0.5, lampRoom));
  const headH: PartMeasure = times(headLamp.height, lampRoom);
  const frontLensZ: PartMeasure = plus(frontZ, times(0.5, proud));
  const frontBeamZ: PartMeasure = plus(frontZ, proud);
  const rearLensZ: PartMeasure = minus(rearZ, times(0.5, proud));
  const rearTailY: PartMeasure = minus(beltY, plus(rearLamp.below, times(0.5, rearLamp.height)));
  const rearIndY: PartMeasure = minus(
    beltY,
    plus(plus(rearLamp.below, rearLamp.height), times(0.5, rearLamp.indicator)),
  );
  const headX = (sign: 1 | -1): PartMeasure =>
    times(sign, minus(halfW, plus(plus(margin, frontInd), times(0.5, headLamp.width))));
  const frontIndX = (sign: 1 | -1): PartMeasure =>
    times(sign, minus(halfW, plus(margin, times(0.5, frontInd))));
  const rearLampX = (sign: 1 | -1): PartMeasure =>
    times(sign, minus(halfW, plus(margin, times(0.5, rearLamp.width))));
  const lit = vehicleLamps(build.lamps, {
    heads: [
      { name: "headlampLeft", solid: "headlampLeft", at: [headX(1), noseY, frontBeamZ] },
      { name: "headlampRight", solid: "headlampRight", at: [headX(-1), noseY, frontBeamZ] },
    ],
    tails: [{ solid: "tailLampLeft" }, { solid: "tailLampRight" }],
    leftIndicators: [{ solid: "frontIndicatorLeft" }, { solid: "rearIndicatorLeft" }],
    rightIndicators: [{ solid: "frontIndicatorRight" }, { solid: "rearIndicatorRight" }],
  });
  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    solids[`headlamp${side}`] = boxSolid(
      "abs",
      [headLamp.width, headH, proud],
      [headX(sign), noseY, frontLensZ],
      lit.finish.head,
    );
    solids[`frontIndicator${side}`] = boxSolid(
      "abs",
      [frontInd, headH, proud],
      [frontIndX(sign), noseY, frontLensZ],
      lit.finish.indicator,
    );
    solids[`tailLamp${side}`] = boxSolid(
      "abs",
      [rearLamp.width, rearLamp.height, proud],
      [rearLampX(sign), rearTailY, rearLensZ],
      lit.finish.tail,
    );
    solids[`rearIndicator${side}`] = boxSolid(
      "abs",
      [rearLamp.width, rearLamp.indicator, proud],
      [rearLampX(sign), rearIndY, rearLensZ],
      lit.finish.indicator,
    );
  }
  const channels: NonNullable<IAutoMovieModelRig["channels"]>[number][] = [...lit.channels];
  const addRelease = (id: string): void => {
    channels.push(releasing(id));
  };

  // Carry the roof and the shoulder guides on the body, independent of the reclining seats.
  const pillarX = minus(halfW, build.pillar.inset);
  const ceiling = minus(roofY, build.sheet.roof);
  for (const sign of [1, -1] as const) {
    const x = times(sign, pillarX);
    for (const [name, station] of [
      ["front", frontDoorFront], ["rear", cabinBack],
      ...(traits.rows === 2 ? [["middle", frontDoorBack] as const] : []),
    ] as const)
      solids[`${name}Pillar${sign === 1 ? "Left" : "Right"}`] = barSolid(
        "steel", [build.pillar.radius, 0], [x, floorY, station], [x, ceiling, station], bodyFinish,
      );
  }

  // The angle of recline decides whether the seat backs turn or are fixed.
  const backControls: Record<string, IAutoMoviePartAssembly.IJointControl> = {};
  const addSeatBack = (name: string, x: PartMeasure, z: PartMeasure, width: PartMeasure): void => {
    backControls[name] = {
      joint: name,
      when: { axis: SEAT_BACKS.axis, option: SEAT_BACKS.moving },
    };
    const hingeZ: PartMeasure = minus(z, times(0.5, build.seat.depth));
    const backSolid = boxSolid(
      "foamRubber",
      [width, build.seat.backHeight, build.seat.backDepth],
      [x, plus(seatY, times(0.5, build.seat.backHeight)), minus(hingeZ, times(0.5, build.seat.backDepth))],
      seatFinish,
    );
    members[name] = {
      joint: {
        type: "hinge",
        at: [x, seatY, hingeZ],
        turn: facing("-x", "+y"),
        range: [0, S.recline],
        home: 0,
        travel: SEAT_BACKS,
      },
      solids: {
        back: {
          ...backSolid,
          ...(name !== "rearSeatBack" && {
            sites: {
              [`${name}Top`]: padContact(
                [width, build.seat.backDepth],
                [0, times(0.5, build.seat.backHeight), 0],
                facing("+y"),
              ),
            },
          }),
        },
      },
    };
  };
  addSeatBack("driverSeatBack", driverX, seatZ, build.seat.width);
  addSeatBack("passengerSeatBack", passengerX, seatZ, build.seat.width);

  if (traits.rows === 2) {
    const rearSeatWidth: PartMeasure = minus(S.width, times(2, build.sheet.wall), 0.1);
    solids.rearCushion = boxSolid(
      "foamRubber",
      [rearSeatWidth, build.seat.cushion, build.seat.depth],
      [0, minus(seatY, times(0.5, build.seat.cushion)), rearSeatZ],
      seatFinish,
    );
    sites.rearSeat = seatContact(
      [rearSeatWidth, build.seat.depth],
      [0, seatY, plus(rearSeatZ, times(0.5, build.seat.depth))],
    );
    addSeatBack("rearSeatBack", 0, rearSeatZ, rearSeatWidth);
  }

  // Steering wheel and rim grips.
  const wheelR2: PartMeasure = times(0.5, S.steeringDiameter);
  const maxWheelTurn: PartMeasure = times(180, S.lockTurns);
  const maxRoadSteer: PartMeasure = {
    operator: "/",
    left: maxWheelTurn,
    right: S.steeringRatio,
  };
  members.wheel = {
    joint: {
      type: "hinge",
      at: hub,
      turn: wheelTurn,
      range: [times(-1, maxWheelTurn), maxWheelTurn],
      home: 0,
    },
    solids: {
      rim: {
        ...tubeSolid(
          "rubber",
          [plus(wheelR2, times(0.5, build.steering.rim)), minus(wheelR2, times(0.5, build.steering.rim))],
          build.steering.rim,
          hub,
          { ...trimFinish, turn: wheelTurn },
        ),
        origin: [0, times(0.5, build.steering.rim), 0],
      },
      spoke: barSolid(
        "steel",
        [times(0.5, build.steering.spoke), 0],
        [minus(driverX, wheelR2), wheelCenterY, wheelCenterZ],
        [plus(driverX, wheelR2), wheelCenterY, wheelCenterZ],
        metalFinish,
      ),
    },
    sites: {
      leftSteeringGrip: gripContact(
        0.1,
        times(0.5, build.steering.rim),
        [plus(driverX, wheelR2), wheelCenterY, wheelCenterZ],
        facing("+x", "+y"),
      ),
      rightSteeringGrip: gripContact(
        0.1,
        times(0.5, build.steering.rim),
        [minus(driverX, wheelR2), wheelCenterY, wheelCenterZ],
        facing("-x", "+y"),
      ),
    },
  };

  // Accelerator pedal (plus optional cockpit brake/clutch/horn/stalk/ignition).
  const pedalY = plus(floorY, S.pedalRise);
  const pedalTurn = tilted("x", times(-1, S.pedalPlane));
  const addPedal = (name: string, x: PartMeasure, width: number, depth: number): void => {
    members[name] = {
      joint: {
        type: "slide",
        at: [x, pedalY, pedalZ],
        turn: tilted("x", minus(180, S.pedalPlane)),
        range: [0, S.pedalTravel],
        home: 0,
      },
      solids: {
        pad: {
          ...boxSolid("rubber", [width, build.pedal.thickness, depth], [x, pedalY, pedalZ],
            { ...trimFinish, turn: pedalTurn }),
          origin: [0, times(0.5, build.pedal.thickness), 0],
          sites: {
            [`${name}Face`]: padContact([width, depth], [0, times(0.5, build.pedal.thickness), 0], facing("+y")),
          },
        },
      },
    };
  };
  addPedal("accelerator", minus(driverX, S.footOffset), build.pedal.accelerator.width, build.pedal.accelerator.depth);
  function fitMirror(
    host: Record<string, IPartSolid>,
    name: string,
    mirror: ICarBuild["mirror"] | ICarBuild["doorMirror"],
    center: PartPoint,
    finish: typeof trimFinish,
  ): void {
    const { housing, width, height, glass } = mirror;
    const [x, y, z] = center;
    host.mirrorHousing = boxSolid("abs", housing, center, finish);
    host.mirrorGlass = {
      ...boxSolid("glass", [width, height, glass], [x, y, minus(z, times(0.5, housing[2]))],
        { ...BY_VOLUME, color: paint.glass }),
      origin: [0, 0, times(0.5, glass)],
      sites: {
        [name]: padContact([width, height], [0, 0, times(-0.5, glass)], facing("-z", "-x")),
      },
    };
  }

  if (cockpit !== undefined) {
    const { mirror } = build;
    const mountY: PartMeasure = minus(roofY, mirror.below);
    const mirrorZ: PartMeasure = plus(seatZ, mirror.ahead);
    solids.mirrorStem = barSolid("abs", [mirror.stem, 0],
      [0, minus(roofY, times(0.5, build.sheet.roof)), mirrorZ], [0, mountY, mirrorZ], trimFinish);
    fitMirror(solids, "rearviewMirror", mirror,
      [0, minus(mountY, times(0.5, mirror.housing[1])), mirrorZ], trimFinish);
    fitCarConsole(solids, members, build, paint, S, cockpit.parkingBrake, floorY, seatZ);
    const lever = cockpit.parkingBrake === "lever";
    if (!lever) channels.push(releasing("parkingBrakeSet"));
    for (const spin of ["rearLeftSpin", "rearRightSpin"])
      couplings.push({
        type: "latch", id: spin + "Brake", locked: { of: spin },
        by: { of: lever ? "parkingBrake" : "parkingBrakeSet" },
        free: { least: 0, most: lever ? times(build.parking.holds, S.parkingSwing) : 0 },
      });

    const held = build.belt;
    const guideX = minus(pillarX, held.inside);
    const frontStalkZ = plus(minus(seatZ, times(0.5, build.seat.depth)), held.front.ahead);
    for (const side of [1, -1] as const) {
      const inner = times(side, minus(S.occupantOffset, times(0.5, build.seat.width)));
      const x = times(side, guideX);
      fitCarBelt(solids, sites, members, held, paint, {
        name: side === driverSign ? "driver" : "passenger",
        side,
        floor: [x, floorY, plus(frontDoorBack, held.aheadPillar)],
        stalk: [inner, minus(seatY, times(0.5, build.seat.cushion)), frontStalkZ],
        buckle: [minus(inner, times(side, held.front.beside)), minus(seatY, held.front.below), frontStalkZ],
      });
      if (traits.rows === 2) {
        const rearX = times(side, held.rear.apart);
        const rearStalkZ = plus(rearSeatZ, minus(held.rear.ahead, times(0.5, build.seat.depth)));
        fitCarBelt(solids, sites, members, held, paint, {
          name: side === 1 ? "rearLeft" : "rearRight",
          side,
          floor: [x, floorY, plus(rearDoorBack, held.aheadPillar)],
          stalk: [rearX, minus(seatY, held.rear.sunk), rearStalkZ],
          buckle: [rearX, plus(seatY, held.rear.above), rearStalkZ],
        });
      }
    }
    addPedal("brakePedal", driverX, build.pedal.foot.width, build.pedal.foot.depth);
    if (cockpit.transmission === "manual") {
      addPedal("clutchPedal", plus(driverX, S.footOffset), build.pedal.foot.width, build.pedal.foot.depth);
    }
    members.hornPad = {
      on: "wheel",
      joint: {
        type: "slide",
        at: hub,
        turn: tilted("x", plus(S.steeringAngle, 90)),
        range: [0, S.hornPress],
        home: 0,
      },
      solids: {
        pad: {
          ...tubeSolid("abs", [build.horn.pad, 0], build.horn.thickness, hub,
            { ...trimFinish, turn: wheelTurn }),
          sites: {
            hornFace: roundContact(build.horn.pad, [0, build.horn.thickness, 0], facing("+y")),
          },
        },
      },
    };
    const stalkAt: PartPoint = [plus(driverX, 0.05), wheelCenterY, plus(wheelCenterZ, build.stalk.behind)];
    members.turnSignalStalk = {
      joint: {
        type: "hinge",
        at: stalkAt,
        turn: facing("-z"),
        range: [times(-1, build.stalk.swing), build.stalk.swing],
        home: 0,
      },
      solids: {
        rod: barSolid(
          "abs",
          [build.stalk.radius, 0],
          stalkAt,
          [plus(driverX, plus(0.05, build.stalk.tip)), wheelCenterY, plus(wheelCenterZ, build.stalk.behind)],
          trimFinish,
        ),
      },
      sites: {
        turnSignalGrip: gripContact(
          build.stalk.grip,
          build.stalk.radius,
          [plus(driverX, minus(plus(0.05, build.stalk.tip), times(0.5, build.stalk.grip))), wheelCenterY, plus(wheelCenterZ, build.stalk.behind)],
          facing("-z", "+x"),
        ),
      },
    };
    if (cockpit.start === "button") {
      members.startButton = {
        joint: {
          type: "slide",
          at: [plus(driverX, build.ignition.x), wheelCenterY, plus(wheelCenterZ, build.ignition.z)],
          turn: facing("+z"),
          range: [0, S.buttonPress],
          home: 0,
        },
        solids: {
          cap: tubeSolid(
            "abs",
            [build.ignition.radius, 0],
            0.01,
            [plus(driverX, build.ignition.x), wheelCenterY, plus(wheelCenterZ, build.ignition.z)],
            { ...trimFinish, turn: facing("+z") },
          ),
        },
      };
    } else {
      members.ignition = {
        joint: {
          type: "hinge",
          at: [plus(driverX, build.ignition.x), wheelCenterY, plus(wheelCenterZ, build.ignition.z)],
          turn: facing("-z"),
          range: [0, build.ignition.turn],
          home: 0,
        },
        solids: {
          knob: tubeSolid(
            "steel",
            [build.ignition.radius, 0],
            build.ignition.length,
            [plus(driverX, build.ignition.x), wheelCenterY, plus(wheelCenterZ, build.ignition.z)],
            { ...metalFinish, turn: facing("+z") },
          ),
        },
      };
    }
  }

  // Four road wheels with vertical suspension; front pair steers from `wheel`.
  const wheelX: PartMeasure = minus(halfW, S.wheelInset, times(0.5, S.tyreWidth));
  const spinTurn = facing("+x", "+z");
  for (const [end, z, steered] of [
    ["front", halfWb, true],
    ["rear", times(-1, halfWb), false],
  ] as const) {
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const x: PartMeasure = times(sign, wheelX);
      const suspName = `${end}${side}Suspension`;
      const spinName = `${end}${side}Spin`;
      members[suspName] = {
        joint: {
          type: "slide",
          at: [x, wheelR, z],
          turn: facing("+y"),
          range: [times(-1, S.droopTravel), S.bumpTravel],
          home: 0,
        },
      };
      let spinOn = suspName;
      if (steered) {
        const steerName = `front${side}Wheel`;
        members[steerName] = {
          on: suspName,
          joint: {
            type: "hinge",
            at: [x, wheelR, z],
            turn: facing("+y"),
            range: steeringRange(maxRoadSteer, S.wheelbase, x),
            home: 0,
            drive: "follower",
          },
        };
        couplings.push(
          steerWheel<string>({
            id: steerName,
            ratio: S.steeringRatio,
            wheelbase: S.wheelbase,
            offset: x,
          }),
        );
        spinOn = steerName;
      }
      const near: PartPoint = [minus(x, times(0.5, S.tyreWidth)), wheelR, z];
      const hubR: PartMeasure = times(0.55, wheelR);
      members[spinName] = {
        on: spinOn,
        joint: { type: "hinge", at: [x, wheelR, z], turn: spinTurn, range: "endless" },
        solids: {
          tyre: tubeSolid("rubber", [wheelR, hubR], S.tyreWidth, near, {
            ...tyreFinish,
            turn: spinTurn,
          }),
          hub: tubeSolid("aluminium", [hubR, 0], S.tyreWidth, near, {
            ...metalFinish,
            turn: spinTurn,
          }),
        },
        ports: { [`${spinName}Mark`]: { at: [x, wheelR, plus(z, wheelR)], turn: spinTurn } },
        treads: {
          [`${spinName}Road`]: {
            at: near,
            turn: spinTurn,
            radius: wheelR,
            width: S.tyreWidth,
            material: "rubber",
          },
        },
      };
    }
  }

  // Side hinged doors (front pair, plus rear pair on 2-row classes) with windows and latches.
  const addSideDoor = (
    prefix: string,
    sign: 1 | -1,
    foreZ: PartMeasure,
    span: PartMeasure,
    winTravel: PartMeasure,
    rearSill?: boolean,
  ): void => {
    const doorName = `${prefix}Door`;
    const releaseName = `${prefix}DoorRelease`;
    addRelease(releaseName);
    const x: PartMeasure = times(sign, minus(halfW, times(0.5, build.door.panel)));
    const outerX: PartMeasure = times(sign, halfW);
    const aftZ: PartMeasure = minus(foreZ, span);
    const midZ: PartMeasure = times(0.5, plus(foreZ, aftZ));
    const doorHeight: PartMeasure = minus(beltY, floorY);
    const panels: Record<string, IPartSolid> = {};
    if (cockpit && !rearSill) {
      const mirror = build.doorMirror;
      const mirrorX: PartMeasure = plus(outerX, times(sign, mirror.outside));
      const mirrorZ: PartMeasure = minus(foreZ, mirror.behind);
      panels.mirrorArm = barSolid("abs", [mirror.arm, 0],
        [minus(outerX, { operator: "/", left: times(sign, build.door.panel), right: 8 }), minus(beltY, mirror.root), mirrorZ],
        [mirrorX, plus(beltY, { operator: "/", left: mirror.housing[1], right: 6 }), mirrorZ], trimFinish);
      fitMirror(panels, `${prefix}SideMirror`, mirror,
        [mirrorX, plus(beltY, times(0.5, mirror.housing[1])), mirrorZ], doorFinish);
    }
    let sillZ = aftZ;
    if (rearSill && traits.passes) {
      const edge = (ahead: PartMeasure) => MEASURE.most(aftZ, minus(ahead, halfWb));
      sillZ = edge(S.sillAhead);
      const profile = (side: number) => {
        const across = plus(x, { operator: "/", left: times(side, build.door.panel), right: 2 });
        return [
          { x: across, y: floorY, z: foreZ },
          { x: across, y: floorY, z: sillZ },
          { x: across, y: S.cutHeight, z: edge(S.cornerAhead) },
          { x: across, y: beltY, z: edge(S.beltAhead) },
          { x: across, y: beltY, z: foreZ },
        ];
      };
      panels.panel = {
        material: "steel", ...doorFinish, at: [0, 0, 0],
        shape: { type: "loft", outer: [profile(-1), profile(1)] },
      };
    } else {
      panels.panel = boxSolid("steel", [build.door.panel, doorHeight, span],
        [x, plus(floorY, times(0.5, doorHeight)), midZ], doorFinish);
    }
    const opening = minus(foreZ, sillZ);
    const threshold = times(0.5, plus(foreZ, sillZ));
    sites[`${prefix}Aperture`] = passageContact(
      [opening, minus(roofY, floorY)],
      [outerX, floorY, threshold],
      facing("+y", sign > 0 ? "-x" : "+x"),
    );
    if (rearSill) {
      sites[`${prefix}SillEdge`] = padContact(
        [build.door.panel, opening],
        [x, floorY, threshold],
        facing("+y"),
      );
    }
    members[doorName] = {
      joint: {
        type: "hinge",
        at: [outerX, floorY, foreZ],
        turn: facing(sign > 0 ? "-y" : "+y", "-z"),
        range: [0, S.doorSwing],
        home: 0,
      },
      solids: panels,
      sites: {
        [`${prefix}DoorGrip`]: gripContact(
          build.handle.length,
          build.door.rod,
          [outerX, minus(beltY, build.handle.drop), plus(aftZ, build.handle.aft)],
          facing(sign > 0 ? "+x" : "-x", "+z"),
        ),
      },
    };
    if (!cockpit) couplings.push(catching(doorName, releaseName));
    else {
      const name = prefix + "InteriorDoorLatch";
      const { latch } = build;
      const depth = plus(S.latchPull, plus(latch.foot, latch.held));
      const stand = plus(depth, latch.off);
      const inside = facing(sign > 0 ? "-x" : "+x", "+z");
      const place = (inset: PartMeasure, ahead: PartMeasure): PartPoint => [
        times(sign, minus(halfW, build.door.panel, inset)),
        minus(beltY, latch.drop), plus(aftZ, ahead),
      ];
      const stem = plus(latch.ahead, latch.stemAhead);
      const contact = place(minus(stand, { operator: "/", left: latch.thickness, right: 2 }), latch.ahead);
      panels.cup = tubeSolid("abs", [latch.cup, latch.bore], depth, place(0, stem),
        { ...trimFinish, turn: inside });
      members[name] = {
        on: doorName,
        joint: { type: "slide", at: contact, turn: inside, range: [0, S.latchPull], home: 0 },
        solids: {
          lever: boxSolid("steel", [latch.thickness, latch.height, latch.length],
            place(stand, latch.ahead), metalFinish),
          stem: tubeSolid("steel", [latch.stem, 0], minus(stand, latch.foot),
            place(latch.foot, stem), { ...metalFinish, turn: inside }),
        },
        sites: {
          [name + "Face"]: padContact([latch.length, latch.height], contact,
            facing(sign > 0 ? "+x" : "-x", "+z")),
        },
      };
      couplings.push(shutUntilAny<string>(doorName, [
        { by: releaseName }, { by: name, freed: times(latch.release, S.latchPull) },
      ]));
    }
    const winName = `${prefix}Window`;
    members[winName] = {
      on: doorName,
      joint: {
        type: "slide",
        at: [x, beltY, midZ],
        turn: facing("-y"),
        range: [0, winTravel],
        home: 0,
      },
      solids: {
        glass: boxSolid(
          "glass",
          [build.door.glass, S.windowHeight, minus(span, 0.08)],
          [x, plus(beltY, times(0.5, S.windowHeight)), midZ],
          glassFinish,
        ),
      },
      sites: {
        [`${prefix}WindowMouth`]: edgeContact(
          minus(span, 0.08),
          [x, plus(beltY, S.windowHeight), midZ],
          facing("+y", "+z"),
        ),
      },
    };
  };

  addSideDoor("driver", driverSign, frontDoorFront, S.frontDoor, S.windowHeight);
  addSideDoor("passenger", driverSign === 1 ? -1 : 1, frontDoorFront, S.frontDoor, S.windowHeight);
  if (traits.rows === 2) {
    addSideDoor("rearLeft", 1, frontDoorBack, rearDoorSpan, S.rearWindowTravel, true);
    addSideDoor("rearRight", -1, frontDoorBack, rearDoorSpan, S.rearWindowTravel, true);
  }

  // Hinged bonnet at front with release latch, grip and perch edge.
  addRelease("bonnetRelease");
  const bonnetLength: PartMeasure = minus(frontZ, frontDoorFront);
  const bonnetMidZ: PartMeasure = times(0.5, plus(frontZ, frontDoorFront));
  members.bonnet = {
    joint: {
      type: "hinge",
      at: [0, beltY, frontDoorFront],
      turn: facing("-x", "+z"),
      range: [0, S.bonnetSwing],
      home: 0,
    },
    solids: {
      lid: boxSolid(
        "steel",
        [minus(S.width, times(2, build.bonnet.inset)), build.bonnet.lid, bonnetLength],
        [0, minus(bonnetY, times(0.5, build.bonnet.lid)), bonnetMidZ],
        bodyFinish,
      ),
    },
    sites: {
      bonnetGrip: gripContact(
        build.handle.length,
        times(0.5, build.bonnet.lid),
        [0, bonnetY, frontZ],
        facing("+z", "+x"),
      ),
      perchEdge: edgeContact(
        minus(S.width, times(2, build.bonnet.inset)),
        [0, bonnetY, frontZ],
        facing("+y", "+x"),
      ),
    },
  };
  couplings.push(catching("bonnet", "bonnetRelease"));

  // Rear cargo configuration by class traits: lid/hatch, van room/sliding door, or pickup bed.
  const rearLen: PartMeasure = minus(cabinBack, rearZ);
  const rearMidZ: PartMeasure = times(0.5, plus(cabinBack, rearZ));
  if (traits.rear === "lid" || traits.rear === "hatch") {
    addRelease("bootRelease");
    const hingeY: PartMeasure = traits.rear === "hatch" ? roofY : beltY;
    const lidThick = traits.rear === "hatch" ? build.boot.hatchLid : build.boot.sedanLid;
    members.boot = {
      joint: {
        type: "hinge",
        at: [0, hingeY, cabinBack],
        turn: facing("+x", "-z"),
        range: [0, S.bootSwing],
        home: 0,
      },
      solids: {
        lid: boxSolid(
          "steel",
          [minus(S.width, times(2, build.boot.inset)), lidThick, rearLen],
          [0, minus(hingeY, times(0.5, lidThick)), rearMidZ],
          bodyFinish,
        ),
      },
      sites: {
        bootGrip: gripContact(
          build.handle.length,
          times(0.5, lidThick),
          [0, minus(hingeY, lidThick), rearZ],
          facing("-z", "+x"),
        ),
      },
    };
    couplings.push(catching("boot", "bootRelease"));
    sites.load = padContact(
      [minus(S.width, times(2, S.rearWheelhouse)), rearLen],
      [0, floorY, rearMidZ],
      facing("+y"),
    );
  } else if (traits.rear === "bed") {
    addRelease("tailgateRelease");
    const bedFloorY: PartMeasure = S.bedFloor;
    const inner = plus(rearZ, build.sheet.rear);
    solids.bedFloor = blockSolid(
      "steel",
      [times(-0.5, S.bedWidth), minus(bedFloorY, build.sheet.bed), inner],
      [times(0.5, S.bedWidth), bedFloorY, cabinBack],
      bodyFinish,
    );
    sites.bed = padContact(
      [S.bedWidth, S.bedLength], [0, bedFloorY, plus(inner, times(0.5, S.bedLength))], facing("+y"),
    );
    members.tailgate = {
      joint: {
        type: "hinge",
        at: [0, bedFloorY, rearZ],
        turn: facing("-x", "+y"),
        range: [0, build.opening.tailgate],
        home: 0,
      },
      solids: {
        gate: boxSolid(
          "steel",
          [S.bedWidth, S.bedDepth, build.sheet.rear],
          [0, plus(bedFloorY, times(0.5, S.bedDepth)), plus(rearZ, times(0.5, build.sheet.rear))],
          bodyFinish,
        ),
      },
      sites: {
        tailgateGrip: gripContact(
          build.handle.length,
          times(0.5, build.sheet.rear),
          [0, plus(bedFloorY, S.bedDepth), rearZ],
          facing("-z", "+x"),
        ),
      },
    };
    couplings.push(catching("tailgate", "tailgateRelease"));
  } else {
    // Van room: cargo floor, rear double cargo doors, and optional kerb-side sliding door.
    const loadStart = plus(rearZ, build.sheet.rear);
    const loadCenter = plus(loadStart, times(0.5, S.loadLength));
    const loadWidth = minus(S.width, times(2, build.sheet.wall));
    solids.cargoFloor = boxSolid(
      "steel",
      [loadWidth, build.sheet.floor, S.loadLength],
      [0, minus(S.cargoFloor, times(0.5, build.sheet.floor)), loadCenter],
      bodyFinish,
    );
    sites.cargo = padContact(
      [loadWidth, S.loadLength],
      [0, S.cargoFloor, loadCenter],
      facing("+y"),
    );
    const doorW: PartMeasure = times(0.5, minus(S.width, times(2, build.sheet.wall)));
    const doorH: PartMeasure = minus(roofY, S.cargoFloor, build.sheet.roof);
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const name = `cargo${side}Door`;
      const rel = `${name}Release`;
      addRelease(rel);
      members[name] = {
        joint: {
          type: "hinge",
          at: [times(sign, doorW), S.cargoFloor, rearZ],
          turn: facing(sign > 0 ? "-y" : "+y", "+x"),
          range: [0, build.opening.cargoDoors],
          home: 0,
        },
        solids: {
          leaf: boxSolid(
            "steel",
            [doorW, doorH, build.sheet.rear],
            [product(times(0.5, sign), doorW), plus(S.cargoFloor, times(0.5, doorH)), rearZ],
            doorFinish,
          ),
        },
        sites: {
          [`${name}Grip`]: gripContact(
            build.handle.length,
            build.door.rod,
            [product(times(0.1, sign), doorW), plus(S.cargoFloor, times(0.5, doorH)), rearZ],
            facing("-z", "+y"),
          ),
        },
      };
      couplings.push(catching(name, rel));
    }
    if (traits.sliding) {
      addRelease("slidingDoorRelease");
      const kerbSign: 1 | -1 = driverSign === 1 ? -1 : 1;
      const kerbX: PartMeasure = times(kerbSign, halfW);
      const slideFront: PartMeasure = frontDoorBack;
      const slideMidZ: PartMeasure = minus(slideFront, times(0.5, S.sideDoorWidth));
      sites.slidingAperture = passageContact(
        [S.sideDoorWidth, S.sideDoorHeight],
        [kerbX, S.cargoFloor, slideMidZ],
        facing("+y", kerbSign > 0 ? "-x" : "+x"),
      );
      members.slidingDoorOut = {
        joint: {
          type: "slide",
          at: [kerbX, S.cargoFloor, slideMidZ],
          turn: facing(kerbSign > 0 ? "+x" : "-x"),
          range: [0, plus(build.sliding.panel, 0.01)],
          home: 0,
          drive: "follower",
        },
      };
      members.slidingDoor = {
        on: "slidingDoorOut",
        joint: {
          type: "slide",
          at: [kerbX, S.cargoFloor, slideMidZ],
          turn: facing("-z"),
          range: [0, S.sideDoorWidth],
          home: 0,
        },
        solids: {
          panel: boxSolid(
            "steel",
            [build.sliding.panel, S.sideDoorHeight, S.sideDoorWidth],
            [kerbX, plus(S.cargoFloor, times(0.5, S.sideDoorHeight)), slideMidZ],
            doorFinish,
          ),
        },
        sites: {
          slidingDoorGrip: gripContact(
            build.handle.length,
            build.door.rod,
            [kerbX, plus(S.cargoFloor, times(0.5, S.sideDoorHeight)), minus(slideFront, 0.15)],
            facing(kerbSign > 0 ? "+x" : "-x", "+z"),
          ),
        },
      };
      couplings.push(
        catching("slidingDoor", "slidingDoorRelease"),
        following("slidingDoorOut", "slidingDoor", 0.05),
      );
    }
  }

  const assembly = declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    channels,
    lights: lit.lights,
    outputs: lit.outputs,
    couplings,
    totalKg: S.mass,
    ...(drawings === undefined ? {} : { drawings }),
  });
  // The driver's grips straddle the off-centre steering column.
  const opposed = [
    { of: "wheel" },
    { of: "frontLeftWheel" },
    { of: "frontRightWheel" },
    ...(cockpit === undefined ? [] : [{ of: "turnSignalStalk" }]),
  ];
  const pairs: readonly (readonly [string, string])[] = [
    ...carSidePairs(traits, cockpit !== undefined),
    ["driverSeatBackTop", "passengerSeatBackTop"],
    ...(cockpit ? [
      ["driverInteriorDoorLatchFace", "passengerInteriorDoorLatchFace"] as const,
      ...(traits.rows === 2
        ? [["rearLeftInteriorDoorLatchFace", "rearRightInteriorDoorLatchFace"] as const]
        : []),
    ] : []),
  ];
  // The top contacts survive both joins. Only reclining backs have controls to exchange.
  const reclining = { operator: ">" as const, left: S.recline, right: 0 };
  return {
    ...assembly,
    controls: { ...assembly.controls, ...backControls },
    rig: {
      ...assembly.rig,
      restPairs: [{ from: "leftSteeringGrip", to: "rightSteeringGrip" }],
      symmetries: [
        {
          ...sidesAlike([...pairs, ["driverSeatBack", "passengerSeatBack"]], "x", opposed)[0]!,
          enabled: reclining,
        },
        {
          ...sidesAlike(pairs, "x", opposed)[0]!,
          enabled: minus(1, reclining),
        },
      ],
    },
  };
}
