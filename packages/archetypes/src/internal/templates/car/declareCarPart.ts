import type {
  AutoMovieModelUnit,
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { BASE_FALLBACK } from "./BASE_FALLBACK";
import { CAR_BANDS } from "./CAR_BANDS";
import { CAR_BANDS_SHARED } from "./CAR_BANDS_SHARED";
import { CAR_BUILD } from "./CAR_BUILD";
import { CAR_CLASSES } from "./CAR_CLASSES";
import { CAR_COLORS } from "./CAR_COLORS";
import { CAR_MODELS } from "./CAR_MODELS";
import { CAR_UNITS } from "./CAR_UNITS";
import { CLASS_TYRES } from "./CLASS_TYRES";
import { CLEAR_GLASS } from "./CLEAR_GLASS";
import type { CarColored } from "./CarColored";
import type { CarDimension } from "./CarDimension";
import type { CarKind } from "./CarKind";
import type { CarModel } from "./CarModel";
import type { E } from "./E";
import type { ICarBuild } from "./ICarBuild";
import type { ICarCockpit } from "./ICarCockpit";
import type { ICarPartInput } from "./ICarPartInput";
import type { ICarScene } from "./ICarScene";
import type { ICarTraits } from "./ICarTraits";
import type { Pt } from "./Pt";
import { REAR_DOOR_UNITS } from "./REAR_DOOR_UNITS";
import { addBodySite } from "./addBodySite";
import { addFixedLeaf } from "./addFixedLeaf";
import { addMemberPort } from "./addMemberPort";
import { addMemberSite } from "./addMemberSite";
import { addMovingFrame } from "./addMovingFrame";
import { addReleaseChannel } from "./addReleaseChannel";
import { addVehicleLamps } from "./addVehicleLamps";
import { barBetween } from "./barBetween";
import { blockBetween } from "./blockBetween";
import { carSidePairs } from "./carSidePairs";
import { createCarScene } from "./createCarScene";
import { diff } from "./diff";
import { div } from "./div";
import { facingFrame } from "./facingFrame";
import { fitCarBelt } from "./fitCarBelt";
import { fitCarConsole } from "./fitCarConsole";
import { fitCarMirror } from "./fitCarMirror";
import { half } from "./half";
import { identityFrame } from "./identityFrame";
import { leafOf } from "./leafOf";
import { mergeBuild } from "./mergeBuild";
import { mkPort } from "./mkPort";
import { neg } from "./neg";
import { prod } from "./prod";
import { rearDoorLaws } from "./rearDoorLaws";
import { referCarBody } from "./referCarBody";
import { sharedMatter } from "./sharedMatter";
import { shutUntilAny } from "./shutUntilAny";
import { steerWheel } from "./steerWheel";
import { steeringRange } from "./steeringRange";
import { sum } from "./sum";
import { tiltedFrame } from "./tiltedFrame";
import { traitCarBody } from "./traitCarBody";
import { tubeLeaf } from "./tubeLeaf";

type Drawn =
  | CarDimension
  | keyof typeof REAR_DOOR_UNITS
  | "heelReach"
  | "pedalRise"
  | "brakeLength"
  | "brakeRun"
  | "brakeRise";

type Sizes = Readonly<Record<Drawn, E>>;

type Paint = Readonly<Record<CarColored, string>>;

type Tyres = Readonly<Record<string, Readonly<Partial<Record<CarDimension, number>>>>>;

const SINGLE_TYRE: Tyres = { single: {} };

const SEAT_BACKS = { axis: "seatBacks", moving: "reclining", fixed: "fixed" } as const;

const REFERENCE_MODEL = {
  sedan: "corolla",
  hatchback: "jazzElegance",
  van: "transitL1",
  pickup: "ranger4x2",
} as const satisfies Record<CarKind, CarModel>;

function zeroOrMore(
  dimension: Drawn,
  unit: AutoMovieModelUnit,
  options: { readonly zero: string; readonly more: string },
  source: string,
): IAutoMovieModelChoice<Drawn> {
  const limit = (
    bounds: { readonly maximum: 0 } | { readonly maximum: null; readonly open: "minimum" },
  ) => ({
    limits: {
      [dimension]: { unit, required: true, minimum: 0, ...bounds, source },
    } as IAutoMovieModelChoice<Drawn>["options"][string]["limits"],
  });
  return {
    options: {
      [options.zero]: limit({ maximum: 0 }),
      [options.more]: limit({ maximum: null, open: "minimum" }),
    },
  };
}

function passDrawn(
  part: IAutoMoviePartAssembly,
  draw: IAutoMovieModelDraw,
  bindings: Readonly<Record<string, E>>,
): IAutoMoviePartAssembly {
  const rows = [part, ...(part.variants ?? [])];
  const mapEntries = (
    field: "ports" | "sites" | "controls" | "bands",
  ): Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> =>
    Object.fromEntries(
      rows.flatMap((row) => Object.entries(row[field] ?? {})).map(([name, ref]) => [
        name,
        "each" in ref && ref.each === "copy"
          ? { use: "drawn", name, each: "copy" as const }
          : AutoMovieArchetypePart.ref("drawn", name),
      ]),
    );
  const boundaries = Object.fromEntries(
    rows.flatMap((row) => Object.keys(row.boundaries ?? {})).map((name) => [
      name,
      AutoMovieArchetypePart.ref("drawn", name),
    ]),
  );
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(part, { draw, bindings }),
    },
    joins: {},
    ...(part.groups?.length || part.forwardGroups?.length ? { forwardGroups: ["drawn"] } : {}),
    ports: mapEntries("ports"),
    sites: mapEntries("sites"),
    controls: mapEntries("controls"),
    bands: mapEntries("bands"),
    ...(Object.keys(boundaries).length === 0 ? {} : { boundaries }),
  });
}

function midpointOf(entry: { readonly type?: string; readonly value?: number; readonly minimum?: number; readonly maximum?: number }): number | undefined {
  if (typeof entry.value === "number") return entry.value;
  if (typeof entry.minimum === "number" && typeof entry.maximum === "number") {
    return 0.5 * (entry.minimum + entry.maximum);
  }
  return undefined;
}

/**
 * Declare a four-wheeled road car (sedan, hatchback, van, pickup or authored body) as a pure
 * two-layer part assembly standing at `Y = 0` under the middle of its wheelbase, facing `+Z`.
 */
export function declareCarPart(params: ICarPartInput = {}): IAutoMoviePartAssembly {
  const { tyre, ...rest } = params;
  const car = drawnCar(rest);
  if (tyre === undefined) return car;
  const { kind = "sedan", model } = rest;
  const offered: Tyres =
    (model === undefined ? undefined : CAR_MODELS.tyres[model]) ?? CLASS_TYRES[kind] ?? SINGLE_TYRE;
  const given = new Set(Object.values(offered).flatMap(Object.keys));
  const stated = new Set(
    Object.entries(rest).flatMap(([name, value]) => (value === undefined ? [] : [name])),
  );
  const drawn = car.uses.drawn!;
  const draw = drawn.draw!;
  return AutoMovieArchetypePart.assemble({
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
            tyre: AutoMovieArchetypeDraw.choice<CarDimension>({
              value: tyre,
              options: Object.fromEntries(
                Object.entries(offered).map(([name, figures]) => [name, { figures }]),
              ),
            }),
          },
        },
      },
    },
  });
}

function drawnCar(params: Omit<ICarPartInput, "tyre">): IAutoMoviePartAssembly {
  const {
    kind = "sedan",
    drive = "left",
    model,
    engine = true,
    body: ownBody,
    cockpit,
    build: statedBuild,
    measurements,
    colors,
    drawings,
    ...stated
  } = params;
  const build: ICarBuild = mergeBuild(CAR_BUILD, statedBuild);
  const paint: Paint = { ...CAR_COLORS, ...colors };
  const body = kind === "own" ? (ownBody ?? CAR_CLASSES.sedan.body) : CAR_CLASSES[kind].body;
  const traits = traitCarBody(body);

  const classSizes = kind === "own" ? {} : CAR_CLASSES[kind].sizes;
  const bands = kind === "own" ? CAR_BANDS_SHARED : CAR_BANDS[kind];
  const models = kind === "own" ? {} : CAR_MODELS.figures[kind];
  const modelKeys = Object.keys(models);
  const chosenModel =
    model === "specimen" || kind === "own" ? undefined : model ?? REFERENCE_MODEL[kind];
  const listed = chosenModel === undefined ? {} : { ...(models[chosenModel] ?? {}), ...(measurements?.[chosenModel] ?? {}) };
  const modelRanges = chosenModel === undefined ? undefined : CAR_MODELS.ranges[chosenModel];

  const ranged: Partial<Record<CarDimension, number>> = {};
  for (const [k, b] of Object.entries(bands)) {
    const m = midpointOf(b as { value?: number; minimum?: number; maximum?: number });
    if (m !== undefined) ranged[k as CarDimension] = m;
  }
  if (modelRanges !== undefined) {
    for (const [k, b] of Object.entries(modelRanges)) {
      const m = midpointOf(b as { value?: number; minimum?: number; maximum?: number });
      if (m !== undefined) ranged[k as CarDimension] = m;
    }
  }

  const defaults: Partial<Record<CarDimension, E>> = {
    ...BASE_FALLBACK,
    ...referCarBody(traits),
    ...ranged,
    ...classSizes,
    ...listed,
  };

  const omit = (...names: CarDimension[]): void => {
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

  const units: Readonly<Record<Drawn, AutoMovieModelUnit>> = {
    ...CAR_UNITS,
    ...REAR_DOOR_UNITS,
    heelReach: "m",
    pedalRise: "m",
    brakeLength: "m",
    brakeRun: "m",
    brakeRise: "m",
  };

  const draw = AutoMovieArchetypeDraw.draw<Drawn>({
    family: "car",
    units,
    unseeded: "midpoint",
    laws: {
      ...rearDoorLaws(traits, build),
      ...(cockpit?.parkingBrake === "lever"
        ? { brakeLength: AutoMovieArchetypeMeasure.distance(["brakeRun", "brakeRise"]) }
        : {}),
      heelReach: { type: "projection", length: "footLength", angle: "pedalPlane", axis: "along" },
      pedalRise: { type: "projection", length: "footLength", angle: "pedalPlane", axis: "across" },
    },
    constraints: [
      AutoMovieArchetypeDraw.constraint<Drawn>({
        terms: { frontWheelhouse: 1, wheelInset: -1, tyreWidth: -1 },
        minimum: sum(build.hub.cap, build.sheet.liner) as number,
        reason: "The front wheelhouse is deeper than its tyre is wide.",
      }),
      AutoMovieArchetypeDraw.constraint<Drawn>({
        terms: { doorAxle: 1, wheelDiameter: -0.5, wheelClearance: -1 },
        minimum: build.sheet.liner,
        reason: "The front door hangs behind the front wheel arch.",
      }),
      AutoMovieArchetypeDraw.constraint<Drawn>({
        terms: { frontOverhang: 1, wheelDiameter: -0.5, wheelClearance: -1 },
        minimum: build.sheet.bumper,
        reason: "The front wheel arch ends behind the bumper.",
      }),
    ],
    limits: {
      ...(traits.passes
        ? {
            rearDoorCut: AutoMovieArchetypeDraw.limitRange<Drawn>(
              "degrees",
              0,
              90,
              "The rear door edge slopes from the sill to the jamb.",
              { open: "both", required: true },
            ),
          }
        : {}),
      seatAft: AutoMovieArchetypeDraw.limitRange<Drawn>(
        "m",
        0,
        null,
        "Driver seating reference aft of the accelerator heel point.",
        { open: "minimum", required: true },
      ),
      pedalPlane: AutoMovieArchetypeDraw.limitRange<Drawn>(
        "degrees",
        0,
        90,
        "Pedal plane angle in degrees.",
        { open: "both", required: true },
      ),
    },
    choices: {
      ...(model === undefined
        ? {}
        : {
            model: AutoMovieArchetypeDraw.choice<Drawn>({
              value: model,
              options: Object.fromEntries([...modelKeys, "specimen"].map((key) => [key, {}])),
            }),
          }),
      [SEAT_BACKS.axis]: zeroOrMore(
        "recline",
        "degrees",
        { zero: SEAT_BACKS.fixed, more: SEAT_BACKS.moving },
        "A seat back without recline is one piece with its seat.",
      ),
    },
  });

  const bindings: Record<string, E> = {};
  for (const name of Object.keys(CAR_UNITS) as CarDimension[]) {
    const val = stated[name] ?? defaults[name];
    if (val !== undefined) bindings[name] = val;
  }
  if (cockpit?.parkingBrake === "lever") {
    bindings.brakeRun = sum(build.parking.behind, build.parking.ahead);
    bindings.brakeRise = build.parking.rise;
  }

  const q = (name: Drawn): E => AutoMovieArchetypeMeasure.quantity(name);
  const symbolic: Sizes = {
    length: q("length"), width: q("width"), height: q("height"), wheelbase: q("wheelbase"),
    wheelDiameter: q("wheelDiameter"), tyreWidth: q("tyreWidth"), wheelInset: q("wheelInset"),
    frontWheelhouse: q("frontWheelhouse"), rearWheelhouse: q("rearWheelhouse"),
    wheelClearance: q("wheelClearance"), floorHeight: q("floorHeight"), beltHeight: q("beltHeight"),
    bonnetDrop: q("bonnetDrop"), bumperTop: q("bumperTop"), windowHeight: q("windowHeight"),
    doorAxle: q("doorAxle"), frontDoor: q("frontDoor"), rearDoorAxle: q("rearDoorAxle"),
    rearDoorCut: q("rearDoorCut"), rearWindowTravel: q("rearWindowTravel"),
    pillarSeat: q("pillarSeat"), rearSeatPillar: q("rearSeatPillar"), rowPitch: q("rowPitch"),
    footwell: q("footwell"), occupantOffset: q("occupantOffset"), footOffset: q("footOffset"),
    footLength: q("footLength"), steeringAft: q("steeringAft"), steeringHeight: q("steeringHeight"),
    latchPull: q("latchPull"), hornPress: q("hornPress"), buttonPress: q("buttonPress"),
    gearSwing: q("gearSwing"), parkingSwing: q("parkingSwing"), seatHeight: q("seatHeight"),
    seatAft: q("seatAft"), hipAboveSeat: q("hipAboveSeat"), pedalPlane: q("pedalPlane"),
    steeringDiameter: q("steeringDiameter"), steeringAngle: q("steeringAngle"),
    steeringRatio: q("steeringRatio"), lockTurns: q("lockTurns"), doorSwing: q("doorSwing"),
    pedalTravel: q("pedalTravel"), bonnetSwing: q("bonnetSwing"), recline: q("recline"),
    bumpTravel: q("bumpTravel"), droopTravel: q("droopTravel"), bootSwing: q("bootSwing"),
    sideDoorWidth: q("sideDoorWidth"), sideDoorHeight: q("sideDoorHeight"), sideStep: q("sideStep"),
    cargoFloor: q("cargoFloor"), loadLength: q("loadLength"), bedLength: q("bedLength"),
    bedWidth: q("bedWidth"), bedDepth: q("bedDepth"), bedFloor: q("bedFloor"),
    frontOverhang: q("frontOverhang"), mass: q("mass"),
    bedFront: q("bedFront"), wheelRadius: q("wheelRadius"), lipRadius: q("lipRadius"),
    archHeight: q("archHeight"), jambAhead: q("jambAhead"), jambProjection: q("jambProjection"),
    jambRemainder: q("jambRemainder"), jambRise: q("jambRise"), cutHeight: q("cutHeight"),
    sillRise: q("sillRise"), sillProjection: q("sillProjection"), sillRemainder: q("sillRemainder"),
    sillAhead: q("sillAhead"), cornerRise: q("cornerRise"), cornerProjection: q("cornerProjection"),
    cornerRemainder: q("cornerRemainder"), cornerAhead: q("cornerAhead"),
    beltRise: q("beltRise"), beltProjection: q("beltProjection"), beltRemainder: q("beltRemainder"),
    beltAhead: q("beltAhead"),
    heelReach: q("heelReach"), pedalRise: q("pedalRise"),
    brakeLength: q("brakeLength"), brakeRun: q("brakeRun"), brakeRise: q("brakeRise"),
  };

  const inner = carAssembly(
    symbolic,
    traits,
    build,
    paint,
    drive === "right" ? -1 : 1,
    engine,
    cockpit,
    drawings,
  );
  return passDrawn(inner, draw, bindings);
}

/** Build the matched axles on their own frame, before fitting the handed controls. */
function runningGear(S: Sizes, paint: Paint, drawings: ICarPartInput["drawings"]): IAutoMoviePartAssembly {
  const scene: ICarScene = createCarScene(drawings);
  const halfW = half(S.width);
  const halfWb = half(S.wheelbase);
  const wheelR = half(S.wheelDiameter);
  const tyreFinish = sharedMatter("rubber", paint.tyres);
  const metalFinish = sharedMatter("steel", paint.metal);
  const maxWheelTurn = prod(180, S.lockTurns);
  const maxRoadSteer = div(maxWheelTurn, S.steeringRatio);
  addMovingFrame(scene, "body", "wheel", "hinge", identityFrame(), [neg(maxWheelTurn), maxWheelTurn]);
  // Four road wheels with suspension, front Ackermann steering and rolling bands.
  const wheelX = diff(halfW, sum(S.wheelInset, half(S.tyreWidth)));
  const spinFrame = facingFrame([0, 0, 0], "+x", "+z");
  for (const [end, z, steered] of [
    ["front", halfWb, true],
    ["rear", neg(halfWb), false],
  ] as const) {
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const x = prod(sign, wheelX);
      const suspName = `${end}${side}Suspension`;
      const spinName = `${end}${side}Spin`;
      addMovingFrame(scene, "body", suspName, "slide", facingFrame([x, wheelR, z], "+y"), [neg(S.droopTravel), S.bumpTravel]);
      let spinOn = suspName;
      if (steered) {
        const steerName = `front${side}Wheel`;
        addMovingFrame(scene, suspName, steerName, "hinge", facingFrame([0, 0, 0], "+y"), steeringRange(maxRoadSteer, S.wheelbase, x), { drive: "follower" });
        scene.couplings.push(steerWheel({ id: steerName, ratio: S.steeringRatio, wheelbase: S.wheelbase, offset: x }));
        spinOn = steerName;
      }
      addMovingFrame(scene, spinOn, spinName, "hinge", spinFrame, "endless");
      const hubR = prod(0.55, wheelR);
      addFixedLeaf(scene, spinName, `${spinName}Tyre`, identityFrame(), tubeLeaf(wheelR, hubR, S.tyreWidth, tyreFinish), `${spinName}-tyre`);
      addFixedLeaf(scene, spinName, `${spinName}Hub`, identityFrame(), tubeLeaf(hubR, 0, S.tyreWidth, metalFinish), `${spinName}-hub`);
      const markPort = addMemberPort(scene, spinName, `${spinName}Mark`, facingFrame([0, 0, wheelR], "+y", "+z"));
      scene.framePorts[spinName]!.band = mkPort(identityFrame(), "both");
      const bandRef: IAutoMoviePartRef = AutoMovieArchetypePart.ref(spinName, "band");
      scene.bands[`${spinName}Road`] = AutoMovieArchetypeBandRoll.of({
        at: bandRef,
        axis: { joint: spinName },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: markPort,
        interval: [neg(half(S.tyreWidth)), half(S.tyreWidth)],
        material: "rubber",
      });
    }
  }
  for (const [name, ports] of Object.entries(scene.framePorts))
    scene.uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: scene.uses,
    joins: scene.joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base"), ...scene.ports },
    controls: scene.controls,
    bands: scene.bands,
    rig: {
      couplings: scene.couplings,
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "runningGear",
        across: "x",
        pairs: [
          ["frontLeftSpin", "frontRightSpin"],
          ["rearLeftSpin", "rearRightSpin"],
          ["frontLeftWheel", "frontRightWheel"],
          ["frontLeftSuspension", "frontRightSuspension"],
          ["rearLeftSuspension", "rearRightSuspension"],
        ],
        opposed: ["wheel", "frontLeftWheel", "frontRightWheel"],
      })],
    },
  });
}

function carAssembly(
  S: Sizes,
  traits: ICarTraits,
  build: ICarBuild,
  paint: Paint,
  driverSign: 1 | -1,
  hasEngine: boolean,
  cockpit: ICarCockpit | undefined,
  drawings: ICarPartInput["drawings"],
): IAutoMoviePartAssembly {
  const scene: ICarScene = createCarScene(drawings);
  const halfW = half(S.width);
  const halfWb = half(S.wheelbase);
  const frontZ = sum(halfWb, S.frontOverhang);
  const rearZ = diff(frontZ, S.length);
  const floorY = traits.sliding ? S.sideStep : S.floorHeight;
  const beltY = S.beltHeight;
  const roofY = S.height;
  const bonnetY = diff(beltY, S.bonnetDrop);
  const frontDoorFront = diff(halfWb, S.doorAxle);
  const frontDoorBack = diff(frontDoorFront, S.frontDoor);
  const rearDoorBack = traits.passes
    ? diff(S.jambAhead, halfWb)
    : traits.parted
      ? diff(frontDoorBack, S.frontDoor)
      : diff(S.rearDoorAxle, halfWb);
  const rearDoorSpan = diff(frontDoorBack, rearDoorBack);
  const cabinBack = traits.rear === "bed"
    ? diff(S.bedFront, halfWb)
    : traits.rows === 2
      ? rearDoorBack
      : frontDoorBack;
  const seatY = diff(sum(floorY, S.seatHeight), S.hipAboveSeat);
  const driverX = prod(driverSign, S.occupantOffset);
  const passengerX = prod(-1, driverSign, S.occupantOffset);
  const seatZ = sum(frontDoorBack, S.pillarSeat);
  const rearSeatZ = traits.parted ? diff(seatZ, S.rowPitch) : sum(rearDoorBack, S.rearSeatPillar);
  const firewallZ = sum(seatZ, S.footwell);
  const firewallFront = sum(firewallZ, build.sheet.skin);
  const bumperBack = diff(frontZ, build.sheet.bumper);
  const pedalZ = sum(seatZ, S.seatAft);
  const heelZ = diff(pedalZ, S.heelReach);
  const wheelCenterZ = diff(pedalZ, S.steeringAft);
  const wheelCenterY = sum(floorY, S.steeringHeight);

  const wheelTurn = tiltedFrame([driverX, wheelCenterY, wheelCenterZ], "x", diff(S.steeringAngle, 90));
  const hub: Pt = [driverX, wheelCenterY, wheelCenterZ];

  const bodyFinish = sharedMatter("steel", paint.body);
  const doorFinish = sharedMatter("steel", paint.doors);
  const glassFinish = sharedMatter("glass", paint.glass, CLEAR_GLASS);
  const seatFinish = sharedMatter("foam", paint.seats);
  const trimFinish = sharedMatter("abs", paint.trim);
  const metalFinish = sharedMatter("steel", paint.metal);
  const engineFinish = sharedMatter("aluminium", paint.engine);
  const columnFinish = sharedMatter("steel", paint.column);

  const addBlock = (name: string, lo: Pt, hi: Pt, m: typeof bodyFinish): void => {
    const { leaf, center } = blockBetween(lo, hi, m);
    addFixedLeaf(scene, "body", name, identityFrame(center), leaf, `body-${name}`);
  };
  addBlock("floor", [neg(halfW), diff(floorY, build.sheet.floor), rearZ], [halfW, floorY, frontZ], bodyFinish);
  addBlock("roof", [neg(halfW), diff(roofY, build.sheet.roof), cabinBack], [halfW, roofY, frontDoorFront], bodyFinish);
  addBlock("bumper", [neg(halfW), diff(S.bumperTop, 0.25), bumperBack], [halfW, S.bumperTop, frontZ], trimFinish);
  addBlock("rearBumper", [neg(halfW), diff(S.bumperTop, 0.25), rearZ], [halfW, S.bumperTop, sum(rearZ, build.sheet.bumper)], trimFinish);
  addBlock("firewall", [neg(halfW), floorY, firewallZ], [halfW, beltY, firewallFront], bodyFinish);
  addBlock(
    "windshield",
    [diff(build.sheet.wall, halfW), beltY, frontDoorFront],
    [diff(halfW, build.sheet.wall), diff(roofY, build.sheet.roof), sum(frontDoorFront, build.sheet.pane)],
    glassFinish,
  );

  // Steering column fixed on the body frame running behind the wheel hub along local -Y.
  const colFrame = tiltedFrame(hub, "x", diff(S.steeringAngle, 90));
  scene.framePorts.body!.m_steeringColumnFrame = mkPort(colFrame, "support");
  scene.framePorts.steeringColumnFrame = { base: mkPort(identityFrame(), "base") };
  scene.joins.steeringColumnMount = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "m_steeringColumnFrame"),
    AutoMovieArchetypePart.ref("steeringColumnFrame", "base"),
  );
  addFixedLeaf(
    scene,
    "steeringColumnFrame",
    "steeringColumn",
    identityFrame([0, neg(half(build.steering.length)), 0]),
    tubeLeaf(half(build.steering.column), 0, build.steering.length, columnFinish),
    "body-steeringColumn",
  );

  // Seat cushions.
  addFixedLeaf(
    scene,
    "body",
    "driverCushion",
    identityFrame([driverX, diff(seatY, half(build.seat.cushion)), seatZ]),
    leafOf({ type: "box", width: build.seat.width, height: build.seat.cushion, depth: build.seat.depth }, seatFinish),
    "body-driverCushion",
  );
  addFixedLeaf(
    scene,
    "body",
    "passengerCushion",
    identityFrame([passengerX, diff(seatY, half(build.seat.cushion)), seatZ]),
    leafOf({ type: "box", width: build.seat.width, height: build.seat.cushion, depth: build.seat.depth }, seatFinish),
    "body-passengerCushion",
  );
  if (hasEngine) {
    const halfEngine = prod(build.engine.width, diff(halfW, S.frontWheelhouse));
    addBlock(
      "engine",
      [neg(halfEngine), floorY, sum(firewallFront, build.engine.gap)],
      [halfEngine, sum(floorY, prod(build.engine.height, diff(bonnetY, floorY))), diff(bumperBack, build.engine.gap)],
      engineFinish,
    );
  }

  addBodySite(scene, "driverSeat", AutoMovieArchetypeContact.seat({
    frame: identityFrame([driverX, seatY, sum(seatZ, half(build.seat.depth))]),
    width: build.seat.width,
    depth: build.seat.depth,
  }));
  addBodySite(scene, "passengerSeat", AutoMovieArchetypeContact.seat({
    frame: identityFrame([passengerX, seatY, sum(seatZ, half(build.seat.depth))]),
    width: build.seat.width,
    depth: build.seat.depth,
  }));
  addBodySite(scene, "driverLeftRest", AutoMovieArchetypeContact.pad({
    frame: facingFrame([sum(driverX, S.footOffset), floorY, heelZ], "+y"),
    width: 0.14,
    depth: 0.25,
  }));
  addBodySite(scene, "passengerLeftRest", AutoMovieArchetypeContact.pad({
    frame: facingFrame([sum(passengerX, S.footOffset), floorY, heelZ], "+y"),
    width: 0.14,
    depth: 0.25,
  }));
  addBodySite(scene, "passengerRightRest", AutoMovieArchetypeContact.pad({
    frame: facingFrame([diff(passengerX, S.footOffset), floorY, heelZ], "+y"),
    width: 0.14,
    depth: 0.25,
  }));

  // Lamps, channels, lights and outputs.
  addVehicleLamps(scene, build.lamps, halfW, frontZ, rearZ, bonnetY, beltY, S.bumperTop);

  // Pillars supporting the roof.
  const pillarX = diff(halfW, build.pillar.inset);
  const ceiling = diff(roofY, build.sheet.roof);
  for (const sign of [1, -1] as const) {
    const x = prod(sign, pillarX);
    for (const [pName, station] of [
      ["front", frontDoorFront],
      ["rear", cabinBack],
      ...(traits.rows === 2 ? ([["middle", frontDoorBack]] as const) : []),
    ] as const) {
      const leafName = `${pName}Pillar${sign === 1 ? "Left" : "Right"}`;
      addFixedLeaf(scene, "body", leafName, identityFrame(), barBetween([x, floorY, station], [x, ceiling, station], build.pillar.radius, bodyFinish), `body-${leafName}`);
    }
  }

  // Windscreen wipers (driver lead, passenger follows with ratio 1).
  const screenHalfW = diff(halfW, build.sheet.wall);
  const screenH = diff(ceiling, beltY);
  const wiperLen = AutoMovieArchetypeMeasure.least([prod(build.wiper.wide, screenHalfW), prod(build.wiper.high, screenH)]);
  const wiperZ = sum(frontDoorFront, build.sheet.pane, build.wiper.spindle);
  const wiperY = sum(beltY, build.wiper.foot);
  for (const [wName, pivotShare, isFollower] of [
    ["wiper", build.wiper.pivots.driver, false],
    ["passengerWiper", build.wiper.pivots.passenger, true],
  ] as const) {
    const wX = prod(driverSign, pivotShare, screenHalfW);
    addMovingFrame(
      scene,
      "body",
      wName,
      "hinge",
      facingFrame([wX, wiperY, wiperZ], driverSign === 1 ? "-z" : "+z", "+y"),
      [0, build.wiper.sweep],
      { drive: isFollower ? "follower" : undefined },
    );
    addFixedLeaf(
      scene,
      wName,
      `${wName}Arm`,
      identityFrame(),
      barBetween([0, 0, 0], [0, prod(-driverSign, build.wiper.blade.gap), wiperLen], build.wiper.arm, trimFinish),
      `${wName}-arm`,
    );
  }
  scene.couplings.push(AutoMovieArchetypeCoupling.follow({ id: "passengerWiperFollows", leader: "wiper", follower: "passengerWiper" }, 1));

  // Reclining (or fixed) seat backs; top sites survive both options.
  const addSeatBack = (name: string, x: E, z: E, width: E): void => {
    const hingeZ = diff(z, half(build.seat.depth));
    addMovingFrame(
      scene,
      "body",
      name,
      "hinge",
      facingFrame([x, seatY, hingeZ], "-x", "+y"),
      [0, S.recline],
      {
        joinWhen: [{ axis: SEAT_BACKS.axis, option: SEAT_BACKS.moving }],
        controlWhen: [{ axis: SEAT_BACKS.axis, option: SEAT_BACKS.moving }],
      },
    );
    scene.joins[`${name}Fixed`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `j_${name}`),
      AutoMovieArchetypePart.ref(name, "base"),
      { when: [{ axis: SEAT_BACKS.axis, option: SEAT_BACKS.fixed }] },
    );
    const backSites = name === "rearSeatBack"
      ? undefined
      : {
          [`${name}Top`]: AutoMovieArchetypeContact.pad({
            frame: facingFrame([0, half(build.seat.backHeight), 0], "+y"),
            width,
            depth: build.seat.backDepth,
          }),
        };
    addFixedLeaf(
      scene,
      name,
      `${name}Panel`,
      identityFrame([0, half(build.seat.backHeight), neg(half(build.seat.backDepth))]),
      leafOf(
        { type: "box", width, height: build.seat.backHeight, depth: build.seat.backDepth },
        seatFinish,
        { sites: backSites },
      ),
      `${name}-back`,
    );
    if (name !== "rearSeatBack") {
      scene.sites[`${name}Top`] = AutoMovieArchetypePart.ref(`${name}Panel`, `${name}Top`);
    }
  };
  addSeatBack("driverSeatBack", driverX, seatZ, build.seat.width);
  addSeatBack("passengerSeatBack", passengerX, seatZ, build.seat.width);
  if (traits.rows === 2) {
    const rearSeatWidth = diff(diff(S.width, prod(2, build.sheet.wall)), 0.1);
    addFixedLeaf(
      scene,
      "body",
      "rearCushion",
      identityFrame([0, diff(seatY, half(build.seat.cushion)), rearSeatZ]),
      leafOf({ type: "box", width: rearSeatWidth, height: build.seat.cushion, depth: build.seat.depth }, seatFinish),
      "body-rearCushion",
    );
    addBodySite(scene, "rearSeat", AutoMovieArchetypeContact.seat({
      frame: identityFrame([0, seatY, sum(rearSeatZ, half(build.seat.depth))]),
      width: rearSeatWidth,
      depth: build.seat.depth,
    }));
    addSeatBack("rearSeatBack", 0, rearSeatZ, rearSeatWidth);
  }

  // Steering wheel with left, right and top rim grips.
  const wheelR2 = half(S.steeringDiameter);
  const gear: IAutoMoviePartAssembly = runningGear(S, paint, drawings);
  // Preserve the public link ids. The steering input now sits at the driver's hub.
  const chassis = gear.uses.body!.part;
  if (chassis.type === "frame") Object.assign(scene.framePorts.body!, chassis.ports);
  scene.framePorts.body!.j_wheel = mkPort(wheelTurn, "support");
  scene.framePorts.wheel = { base: mkPort(identityFrame(), "base") };
  Object.assign(scene.uses, gear.uses);
  Object.assign(scene.joins, gear.joins);
  Object.assign(scene.controls, gear.controls);
  Object.assign(scene.bands, gear.bands);
  Object.assign(scene.ports, gear.ports);
  addFixedLeaf(
    scene,
    "wheel",
    "wheelRim",
    identityFrame(),
    tubeLeaf(sum(wheelR2, half(build.steering.rim)), diff(wheelR2, half(build.steering.rim)), build.steering.rim, trimFinish),
    "wheel-rim",
  );
  addFixedLeaf(
    scene,
    "wheel",
    "wheelSpoke",
    identityFrame(),
    barBetween([neg(wheelR2), 0, 0], [wheelR2, 0, 0], half(build.steering.spoke), metalFinish),
    "wheel-spoke",
  );
  addMemberSite(scene, "wheel", "leftSteeringGrip", AutoMovieArchetypeContact.grip({
    frame: facingFrame([wheelR2, 0, 0], "+x", "+y"),
    length: 0.1,
    radius: half(build.steering.rim),
  }));
  addMemberSite(scene, "wheel", "rightSteeringGrip", AutoMovieArchetypeContact.grip({
    frame: facingFrame([neg(wheelR2), 0, 0], "-x", "+y"),
    length: 0.1,
    radius: half(build.steering.rim),
  }));
  addMemberSite(scene, "wheel", "topSteeringGrip", AutoMovieArchetypeContact.grip({
    frame: facingFrame([0, 0, wheelR2], "+z", "+y"),
    length: 0.1,
    radius: half(build.steering.rim),
  }));

  // Pedals (accelerator always; brake and optional clutch with cockpit).
  const pedalY = sum(floorY, S.pedalRise);
  const addPedal = (name: string, x: E, width: number, depth: number): void => {
    addMovingFrame(scene, "body", name, "slide", tiltedFrame([x, pedalY, pedalZ], "x", diff(180, S.pedalPlane)), [0, S.pedalTravel]);
    addFixedLeaf(
      scene,
      name,
      `${name}Pad`,
      identityFrame([0, neg(half(build.pedal.thickness)), 0]),
      leafOf(
        { type: "box", width, height: build.pedal.thickness, depth },
        trimFinish,
        {
          sites: {
            [`${name}Face`]: AutoMovieArchetypeContact.pad({
              frame: facingFrame([0, neg(half(build.pedal.thickness)), 0], "-y"),
              width,
              depth,
            }),
          },
        },
      ),
      `${name}-pad`,
    );
    scene.sites[`${name}Face`] = AutoMovieArchetypePart.ref(`${name}Pad`, `${name}Face`);
  };
  addPedal("accelerator", diff(driverX, S.footOffset), build.pedal.accelerator.width, build.pedal.accelerator.depth);

  // Optional cockpit equipment.
  if (cockpit !== undefined) {
    const { mirror } = build;
    const mountY = diff(roofY, mirror.below);
    const mirrorZ = sum(seatZ, mirror.ahead);
    addFixedLeaf(scene, "body", "mirrorStem", identityFrame(), barBetween([0, diff(roofY, half(build.sheet.roof)), mirrorZ], [0, mountY, mirrorZ], mirror.stem, trimFinish), "body-mirrorStem");
    fitCarMirror(scene, "body", "rearviewMirror", "rearviewMirror", mirror, [0, diff(mountY, half(mirror.housing[1])), mirrorZ], paint.trim, paint.glass);
    fitCarConsole(scene, build, paint, S, cockpit.parkingBrake, floorY, seatZ);

    const lever = cockpit.parkingBrake === "lever";
    if (!lever) addReleaseChannel(scene, "parkingBrakeSet");
    for (const spin of ["rearLeftSpin", "rearRightSpin"]) {
      scene.couplings.push(AutoMovieArchetypeCoupling.brake(
        { id: `${spin}Brake`, leader: lever ? "parkingBrake" : "parkingBrakeSet", follower: spin },
        { least: 0, most: lever ? prod(build.parking.holds, S.parkingSwing) : 0 },
      ));
    }

    const held = build.belt;
    const guideX = diff(pillarX, held.inside);
    const frontStalkZ = sum(diff(seatZ, half(build.seat.depth)), held.front.ahead);
    for (const side of [1, -1] as const) {
      const inner = prod(side, diff(S.occupantOffset, half(build.seat.width)));
      const x = prod(side, guideX);
      fitCarBelt(scene, held, paint, {
        name: side === driverSign ? "driver" : "passenger",
        side,
        floor: [x, floorY, sum(frontDoorBack, held.aheadPillar)],
        stalk: [inner, diff(seatY, half(build.seat.cushion)), frontStalkZ],
        buckle: [diff(inner, prod(side, held.front.beside)), diff(seatY, held.front.below), frontStalkZ],
      });
      if (traits.rows === 2) {
        const rearX = prod(side, held.rear.apart);
        const rearStalkZ = sum(rearSeatZ, diff(held.rear.ahead, half(build.seat.depth)));
        fitCarBelt(scene, held, paint, {
          name: side === 1 ? "rearLeft" : "rearRight",
          side,
          floor: [x, floorY, sum(rearDoorBack, held.aheadPillar)],
          stalk: [rearX, diff(seatY, held.rear.sunk), rearStalkZ],
          buckle: [rearX, sum(seatY, held.rear.above), rearStalkZ],
        });
      }
    }

    addPedal("brakePedal", driverX, build.pedal.foot.width, build.pedal.foot.depth);
    if (cockpit.transmission === "manual") {
      addPedal("clutchPedal", sum(driverX, S.footOffset), build.pedal.foot.width, build.pedal.foot.depth);
    }

    // Horn pad riding the steering wheel hub.
    addMovingFrame(scene, "wheel", "hornPad", "slide", facingFrame([0, sum(build.horn.thickness, S.hornPress), 0], "-y"), [0, S.hornPress]);
    addFixedLeaf(
      scene,
      "hornPad",
      "hornPadCap",
      identityFrame([0, half(build.horn.thickness), 0]),
      tubeLeaf(build.horn.pad, 0, build.horn.thickness, trimFinish, {
        sites: {
          hornFace: AutoMovieArchetypeContact.round({ frame: facingFrame([0, neg(half(build.horn.thickness)), 0], "-y"), radius: build.horn.pad }),
        },
      }),
      "hornPad-pad",
    );
    scene.sites.hornFace = AutoMovieArchetypePart.ref("hornPadCap", "hornFace");

    // Turn-signal stalk on the left of the column.
    const stalkAt: Pt = [sum(driverX, 0.05), wheelCenterY, sum(wheelCenterZ, build.stalk.behind)];
    addMovingFrame(scene, "body", "turnSignalStalk", "hinge", facingFrame(stalkAt, "-z"), [neg(build.stalk.swing), build.stalk.swing]);
    addFixedLeaf(scene, "turnSignalStalk", "turnSignalRod", identityFrame(), barBetween([0, 0, 0], [build.stalk.tip, 0, 0], build.stalk.radius, trimFinish), "turnSignalStalk-rod");
    addMemberSite(scene, "turnSignalStalk", "turnSignalGrip", AutoMovieArchetypeContact.grip({
      frame: facingFrame([diff(build.stalk.tip, half(build.stalk.grip)), 0, 0], "+z", "+x"),
      length: build.stalk.grip,
      radius: build.stalk.radius,
    }));

    // Ignition key or start button.
    const ignAt: Pt = [sum(driverX, build.ignition.x), wheelCenterY, sum(wheelCenterZ, build.ignition.z)];
    if (cockpit.start === "button") {
      addMovingFrame(scene, "body", "startButton", "slide", facingFrame(ignAt, "+z"), [0, S.buttonPress]);
      addFixedLeaf(scene, "startButton", "startButtonCap", identityFrame([0, 0.005, 0]), tubeLeaf(build.ignition.radius, 0, 0.01, trimFinish), "startButton-cap");
      const startButtonFace = AutoMovieArchetypeContact.round({
        frame: facingFrame([0, 0, 0], "-y"), radius: build.ignition.radius,
      });
      addMemberSite(scene, "startButton", "startButtonFace", startButtonFace);
      addMemberSite(scene, "startButton", "startButton", startButtonFace);
    } else {
      addMovingFrame(scene, "body", "ignition", "hinge", facingFrame(ignAt, "-z"), [0, build.ignition.turn]);
      addFixedLeaf(scene, "ignition", "ignitionKnob", identityFrame([0, half(build.ignition.length), 0]), tubeLeaf(build.ignition.radius, 0, build.ignition.length, metalFinish), "ignition-knob");
      addMemberSite(scene, "ignition", "ignitionGrip", AutoMovieArchetypeContact.grip({
        frame: facingFrame([0, half(build.ignition.length), 0], "+z", "+y"),
        length: build.ignition.length,
        radius: build.ignition.radius,
      }));
    }
  }

  // Only the isolated axles have a mirror map. The cabin and wipers are handed.
  scene.couplings.push(...(gear.rig?.couplings ?? []));

  // Side hinged doors with outer skin, frame, handle pocket holes, interior latches, mirrors and sliding windows.
  const addSideDoor = (
    prefix: string,
    sign: 1 | -1,
    foreZ: E,
    span: E,
    winTravel: E,
    rearSill?: boolean,
  ): void => {
    const doorName = `${prefix}Door`;
    const partKey = prefix === "rearLeft" ? "rear-left" : prefix === "rearRight" ? "rear-right" : prefix;
    const releaseName = `${prefix}DoorRelease`;
    addReleaseChannel(scene, releaseName);
    const { panel, skin, pocket, gap, rebate, rod } = build.door;
    const core = diff(panel, pocket.depth);
    const outerX = prod(sign, halfW);
    const coreX = prod(sign, diff(halfW, diff(panel, half(core))));
    const aftZ = diff(foreZ, span);
    const midZ = half(sum(foreZ, aftZ));
    const doorHeight = diff(beltY, floorY);
    const doorHingeFrame = facingFrame([outerX, floorY, foreZ], sign > 0 ? "-y" : "+y", "-z");
    addMovingFrame(scene, "body", doorName, "hinge", doorHingeFrame, [0, S.doorSwing]);
    scene.framePorts[doorName]!.base = mkPort(doorHingeFrame, "base");

    const cosCut = rearSill && traits.passes ? AutoMovieArchetypeMeasure.cos(S.rearDoorCut) : 1;
    const sinCut = rearSill && traits.passes ? AutoMovieArchetypeMeasure.sin(S.rearDoorCut) : 0;
    const cutEdge = (ahead: E) => {
      const r = sum(S.lipRadius, gap, ahead);
      const footZ = sum(neg(halfWb), div(diff(r, prod(diff(floorY, S.archHeight), sinCut)), cosCut));
      const headY = sum(S.archHeight, div(diff(r, prod(sum(aftZ, ahead, halfWb), cosCut)), sinCut));
      return { footZ, headY };
    };

    const gripY = diff(beltY, build.handle.drop);
    const reach = half(build.handle.length);
    const pocketForeZ = sum(aftZ, build.handle.aft, reach);
    const pocketAftZ = diff(sum(aftZ, build.handle.aft), reach);
    const pocketHole = [
      { x: pocketAftZ, y: diff(gripY, half(pocket.height)) },
      { x: pocketForeZ, y: diff(gripY, half(pocket.height)) },
      { x: pocketForeZ, y: sum(gripY, half(pocket.height)) },
      { x: pocketAftZ, y: sum(gripY, half(pocket.height)) },
    ];

    const panelLeaf = rearSill && traits.passes
      ? (() => {
          const { footZ, headY } = cutEdge(rebate);
          const profile = (s: number) => {
            const across = sum(coreX, prod(0.5 * s, core));
            return [
              { x: across, y: floorY, z: foreZ },
              { x: across, y: floorY, z: footZ },
              { x: across, y: headY, z: sum(aftZ, rebate) },
              { x: across, y: beltY, z: sum(aftZ, rebate) },
              { x: across, y: beltY, z: foreZ },
            ];
          };
          return leafOf({ type: "loft", outer: [profile(-1), profile(1)] }, doorFinish);
        })()
      : leafOf({ type: "box", width: core, height: doorHeight, depth: diff(span, rebate) }, doorFinish);
    addFixedLeaf(
      scene,
      doorName,
      `door-${partKey}`,
      rearSill && traits.passes ? identityFrame() : identityFrame([coreX, half(sum(floorY, beltY)), sum(midZ, half(rebate))]),
      panelLeaf,
      `door-${partKey}`,
    );

    // Outer skin and backing frame, each carrying the handle pocket hole.
    for (const [layer, from, to, ahead] of [
      ["skin", skin, 0, 0],
      ["frame", pocket.depth, skin, rebate],
    ] as const) {
      const thickness = diff(from, to);
      const inside = diff(halfW, from);
      const layerZ = sum(aftZ, ahead);
      const outer = rearSill && traits.passes
        ? (() => {
            const { footZ, headY } = cutEdge(ahead);
            return [
              { x: foreZ, y: floorY },
              { x: foreZ, y: beltY },
              { x: layerZ, y: beltY },
              { x: layerZ, y: headY },
              { x: footZ, y: floorY },
            ];
          })()
        : [
            { x: foreZ, y: floorY },
            { x: foreZ, y: beltY },
            { x: layerZ, y: beltY },
            { x: layerZ, y: floorY },
          ];
      const sheetName = `door-${layer}-${partKey}`;
      addFixedLeaf(
        scene,
        doorName,
        sheetName,
        facingFrame([prod(sign, sum(inside, half(thickness))), 0, 0], "+y", "+z"),
        leafOf({ type: "extrusion", outer, holes: [pocketHole], depth: thickness }, doorFinish),
        sheetName,
      );
    }

    const handleName = `door-handle-${partKey}`;
    const gripX = prod(sign, diff(halfW, rod));
    addFixedLeaf(
      scene,
      doorName,
      handleName,
      identityFrame(),
      barBetween([gripX, gripY, pocketForeZ], [gripX, gripY, pocketAftZ], rod, metalFinish),
      handleName,
    );

    if (cockpit && !rearSill) {
      const m = build.doorMirror;
      const mirrorX = sum(outerX, prod(sign, m.outside));
      const mirrorZ = diff(foreZ, m.behind);
      addFixedLeaf(
        scene,
        doorName,
        `${prefix}MirrorArm`,
        identityFrame(),
        barBetween([sum(outerX, div(prod(neg(sign), build.door.panel), 8)), diff(beltY, m.root), mirrorZ], [mirrorX, sum(beltY, div(m.housing[1], 6)), mirrorZ], m.arm, trimFinish),
        `${doorName}-mirrorArm`,
      );
      fitCarMirror(scene, doorName, `${prefix}SideMirror`, `${prefix}SideMirror`, m, [mirrorX, sum(beltY, half(m.housing[1])), mirrorZ], paint.doors, paint.glass);
    }

    const openingSpan = rearSill && traits.passes
      ? diff(foreZ, AutoMovieArchetypeMeasure.greatest([aftZ, diff(S.sillAhead, halfWb)]))
      : span;
    const thresholdZ = rearSill && traits.passes
      ? half(sum(foreZ, AutoMovieArchetypeMeasure.greatest([aftZ, diff(S.sillAhead, halfWb)])))
      : midZ;
    addBodySite(scene, `${prefix}Aperture`, AutoMovieArchetypeContact.opening({
      frame: facingFrame([outerX, floorY, thresholdZ], "+y", sign > 0 ? "-x" : "+x"),
      width: openingSpan,
      height: diff(roofY, floorY),
    }));
    if (rearSill) {
      addBodySite(scene, `${prefix}SillEdge`, AutoMovieArchetypeContact.pad({
        frame: facingFrame([prod(sign, diff(halfW, half(panel))), floorY, thresholdZ], "+y"),
        width: build.door.panel,
        depth: openingSpan,
      }));
    }
    addMemberSite(scene, doorName, `${prefix}DoorGrip`, AutoMovieArchetypeContact.grip({
      frame: facingFrame([gripX, gripY, sum(aftZ, build.handle.aft)], sign > 0 ? "+x" : "-x", "+z"),
      length: build.handle.length,
      radius: build.door.rod,
    }));

    if (!cockpit) {
      scene.couplings.push(AutoMovieArchetypeCoupling.hold({ id: `${doorName}Catch`, held: doorName, while: [{ by: releaseName, from: 0, to: 0 }] }));
    } else {
      const latchName = `${prefix}InteriorDoorLatch`;
      const { latch } = build;
      const depth = sum(S.latchPull, latch.foot, latch.held);
      const stand = sum(depth, latch.off);
      const inside = sign > 0 ? "-x" : "+x";
      const localAt = (inset: E, ahead: E): Pt => [
        sum(outerX, prod(sign, neg(sum(build.door.panel, inset)))),
        diff(beltY, latch.drop),
        sum(aftZ, ahead),
      ];
      const stem = sum(latch.ahead, latch.stemAhead);
      const contactPt = localAt(diff(stand, div(latch.thickness, 2)), latch.ahead);
      addFixedLeaf(scene, doorName, `${doorName}Cup`, facingFrame(localAt(0, stem), inside, "+z"), tubeLeaf(latch.cup, latch.bore, depth, trimFinish), `${doorName}-cup`);
      addMovingFrame(scene, doorName, latchName, "slide", facingFrame(contactPt, inside, "+z"), [0, S.latchPull]);
      addFixedLeaf(scene, latchName, `${latchName}Lever`, identityFrame(), leafOf({ type: "box", width: latch.thickness, height: latch.height, depth: latch.length }, metalFinish), `${latchName}-lever`);
      addMemberSite(scene, latchName, `${latchName}Face`, AutoMovieArchetypeContact.pad({
        frame: facingFrame([0, 0, 0], sign > 0 ? "+x" : "-x", "+z"),
        width: latch.length,
        depth: latch.height,
      }));
      scene.couplings.push(shutUntilAny(doorName, [
        { by: releaseName },
        { by: latchName, freed: prod(latch.release, S.latchPull) },
      ]));
    }

    const winName = `${prefix}Window`;
    addMovingFrame(scene, doorName, winName, "slide", facingFrame([coreX, beltY, midZ], "-y"), [0, winTravel]);
    addFixedLeaf(scene, winName, `${winName}Glass`, identityFrame([0, neg(half(S.windowHeight)), 0]), leafOf({ type: "box", width: build.door.glass, height: S.windowHeight, depth: diff(span, 0.08) }, glassFinish), `${winName}-glass`);
    addMemberSite(scene, winName, `${prefix}WindowMouth`, AutoMovieArchetypeContact.edge({
      frame: facingFrame([0, neg(S.windowHeight), 0], "-y", "+z"),
      length: diff(span, 0.08),
    }));
  };

  addSideDoor("driver", driverSign, frontDoorFront, S.frontDoor, S.windowHeight);
  addSideDoor("passenger", driverSign === 1 ? -1 : 1, frontDoorFront, S.frontDoor, S.windowHeight);
  if (traits.rows === 2) {
    addSideDoor("rearLeft", 1, frontDoorBack, rearDoorSpan, S.rearWindowTravel, true);
    addSideDoor("rearRight", -1, frontDoorBack, rearDoorSpan, S.rearWindowTravel, true);
  }

  // Bonnet.
  addReleaseChannel(scene, "bonnetRelease");
  const bonnetLength = diff(frontZ, frontDoorFront);
  addMovingFrame(scene, "body", "bonnet", "hinge", facingFrame([0, beltY, frontDoorFront], "-x", "+z"), [0, S.bonnetSwing]);
  addFixedLeaf(
    scene,
    "bonnet",
    "bonnetLid",
    identityFrame([0, neg(sum(S.bonnetDrop, half(build.bonnet.lid))), half(bonnetLength)]),
    leafOf({ type: "box", width: diff(S.width, prod(2, build.bonnet.inset)), height: build.bonnet.lid, depth: bonnetLength }, bodyFinish),
    "bonnet-lid",
  );
  addMemberSite(scene, "bonnet", "bonnetGrip", AutoMovieArchetypeContact.grip({
    frame: facingFrame([0, neg(S.bonnetDrop), bonnetLength], "+z", "+x"),
    length: build.handle.length,
    radius: half(build.bonnet.lid),
  }));
  addMemberSite(scene, "bonnet", "perchEdge", AutoMovieArchetypeContact.edge({
    frame: facingFrame([0, neg(S.bonnetDrop), bonnetLength], "+y", "+x"),
    length: diff(S.width, prod(2, build.bonnet.inset)),
  }));
  scene.couplings.push(AutoMovieArchetypeCoupling.hold({ id: "bonnetCatch", held: "bonnet", while: [{ by: "bonnetRelease", from: 0, to: 0 }] }));

  // Rear closure (boot/hatch, pickup bed/tailgate, or van room/cargo doors/sliding door).
  const rearLen = diff(cabinBack, rearZ);
  const rearMidZ = half(sum(cabinBack, rearZ));
  if (traits.rear === "lid" || traits.rear === "hatch") {
    addReleaseChannel(scene, "bootRelease");
    const hingeY = traits.rear === "hatch" ? roofY : beltY;
    const lidThick = traits.rear === "hatch" ? build.boot.hatchLid : build.boot.sedanLid;
    addMovingFrame(scene, "body", "boot", "hinge", facingFrame([0, hingeY, cabinBack], "+x", "-z"), [0, S.bootSwing]);
    addFixedLeaf(
      scene,
      "boot",
      "bootLid",
      identityFrame([0, neg(half(lidThick)), neg(half(rearLen))]),
      leafOf({ type: "box", width: diff(S.width, prod(2, build.boot.inset)), height: lidThick, depth: rearLen }, bodyFinish),
      "boot-lid",
    );
    addMemberSite(scene, "boot", "bootGrip", AutoMovieArchetypeContact.grip({
      frame: facingFrame([0, neg(lidThick), neg(rearLen)], "-z", "+x"),
      length: build.handle.length,
      radius: half(lidThick),
    }));
    scene.couplings.push(AutoMovieArchetypeCoupling.hold({ id: "bootCatch", held: "boot", while: [{ by: "bootRelease", from: 0, to: 0 }] }));
    addBodySite(scene, "load", AutoMovieArchetypeContact.pad({ frame: facingFrame([0, floorY, rearMidZ], "+y"), width: diff(S.width, prod(2, S.rearWheelhouse)), depth: rearLen }));
  } else if (traits.rear === "bed") {
    addReleaseChannel(scene, "tailgateRelease");
    const bedFloorY = S.bedFloor;
    const inner = sum(rearZ, build.sheet.rear);
    addBlock("bedFloor", [neg(half(S.bedWidth)), diff(bedFloorY, build.sheet.bed), inner], [half(S.bedWidth), bedFloorY, cabinBack], bodyFinish);
    addBodySite(scene, "bed", AutoMovieArchetypeContact.pad({ frame: facingFrame([0, bedFloorY, sum(inner, half(S.bedLength))], "+y"), width: S.bedWidth, depth: S.bedLength }));
    addMovingFrame(scene, "body", "tailgate", "hinge", facingFrame([0, bedFloorY, rearZ], "-x", "+y"), [0, build.opening.tailgate]);
    addFixedLeaf(
      scene,
      "tailgate",
      "tailgateGate",
      identityFrame([0, half(S.bedDepth), half(build.sheet.rear)]),
      leafOf({ type: "box", width: S.bedWidth, height: S.bedDepth, depth: build.sheet.rear }, bodyFinish),
      "tailgate-gate",
    );
    addMemberSite(scene, "tailgate", "tailgateGrip", AutoMovieArchetypeContact.grip({
      frame: facingFrame([0, S.bedDepth, 0], "-z", "+x"),
      length: build.handle.length,
      radius: half(build.sheet.rear),
    }));
    scene.couplings.push(AutoMovieArchetypeCoupling.hold({ id: "tailgateCatch", held: "tailgate", while: [{ by: "tailgateRelease", from: 0, to: 0 }] }));
  } else {
    const loadStart = sum(rearZ, build.sheet.rear);
    const loadCenter = sum(loadStart, half(S.loadLength));
    const loadWidth = diff(S.width, prod(2, build.sheet.wall));
    addFixedLeaf(scene, "body", "cargoFloor", identityFrame([0, diff(S.cargoFloor, half(build.sheet.floor)), loadCenter]), leafOf({ type: "box", width: loadWidth, height: build.sheet.floor, depth: S.loadLength }, bodyFinish), "body-cargoFloor");
    addBodySite(scene, "cargo", AutoMovieArchetypeContact.pad({ frame: facingFrame([0, S.cargoFloor, loadCenter], "+y"), width: loadWidth, depth: S.loadLength }));
    const doorW = halfW;
    const doorH = diff(diff(roofY, S.cargoFloor), build.sheet.roof);
    const cargoGripY = diff(beltY, build.handle.drop);
    const cargoReach = half(build.handle.length);
    const { mount: post, depth: mountDepth, standoff } = build.cargoHandle;
    const mountOffset = sum(cargoReach, half(post));
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const sideLower = side.toLowerCase();
      const name = `cargo${side}Door`;
      const leafName = `rear-door-${sideLower}`;
      const handleName = `rear-door-handle-${sideLower}`;
      const rel = `${name}Release`;
      addReleaseChannel(scene, rel);
      const cargoDoorFrame = facingFrame([prod(sign, doorW), S.cargoFloor, sum(rearZ, build.sheet.rear)], sign > 0 ? "-y" : "+y", "+x");
      addMovingFrame(scene, "body", name, "hinge", cargoDoorFrame, [0, build.opening.cargoDoors]);
      scene.framePorts[name]!.base = mkPort(cargoDoorFrame, "base");
      addFixedLeaf(
        scene,
        name,
        leafName,
        identityFrame([prod(sign, half(doorW)), sum(S.cargoFloor, half(doorH)), sum(rearZ, half(build.sheet.rear))]),
        leafOf({ type: "box", width: doorW, height: doorH, depth: build.sheet.rear }, doorFinish),
        leafName,
      );
      const handleX = prod(sign, build.handle.aft);
      const handleZ = diff(rearZ, standoff);
      addFixedLeaf(
        scene,
        name,
        handleName,
        identityFrame(),
        barBetween([diff(handleX, cargoReach), cargoGripY, handleZ], [sum(handleX, cargoReach), cargoGripY, handleZ], build.door.rod, metalFinish),
        handleName,
      );
      for (const [end, endSign] of [["right", -1], ["left", 1]] as const) {
        const mountName = `${handleName}-${end}`;
        addFixedLeaf(
          scene,
          name,
          mountName,
          identityFrame([sum(handleX, prod(endSign, mountOffset)), cargoGripY, diff(rearZ, half(mountDepth))]),
          leafOf({ type: "box", width: post, height: post, depth: mountDepth }, metalFinish),
          mountName,
        );
      }
      addMemberSite(scene, name, `${name}Grip`, AutoMovieArchetypeContact.grip({
        frame: facingFrame([handleX, cargoGripY, handleZ], "-z", "+x"),
        length: build.handle.length,
        radius: build.door.rod,
      }));
      scene.couplings.push(AutoMovieArchetypeCoupling.hold({ id: `${name}Catch`, held: name, while: [{ by: rel, from: 0, to: 0 }] }));
    }
    if (traits.sliding) {
      addReleaseChannel(scene, "slidingDoorRelease");
      const kerbSign: 1 | -1 = driverSign === 1 ? -1 : 1;
      const kerbX = prod(kerbSign, halfW);
      const slideFront = frontDoorBack;
      const slideRear = diff(slideFront, S.sideDoorWidth);
      const slideMidZ = half(sum(slideFront, slideRear));
      const { gap, pocket, rod } = build.door;
      const { panel, release, arm } = build.sliding;
      const slideOut = sum(panel, gap);
      const slideHigh = diff(S.sideDoorHeight, gap);
      const slideCore = diff(panel, pocket.depth);
      const slideOutFrame = facingFrame([kerbX, floorY, slideMidZ], kerbSign > 0 ? "+x" : "-x", "+z");
      const slideFrame = facingFrame([kerbX, floorY, slideMidZ], "-z");
      addBodySite(scene, "slidingAperture", AutoMovieArchetypeContact.opening({
        frame: facingFrame([kerbX, S.cargoFloor, slideMidZ], "+y", kerbSign > 0 ? "-x" : "+x"),
        width: S.sideDoorWidth,
        height: S.sideDoorHeight,
      }));
      addMovingFrame(scene, "body", "slidingDoorOut", "slide", slideOutFrame, [0, slideOut], { drive: "follower" });
      scene.framePorts.slidingDoorOut!.base = mkPort(slideOutFrame, "base");
      addMovingFrame(scene, "slidingDoorOut", "slidingDoor", "slide", slideFrame, [0, S.sideDoorWidth]);
      scene.framePorts.slidingDoor!.base = mkPort(slideFrame, "base");
      addFixedLeaf(
        scene,
        "slidingDoor",
        "door-sliding",
        identityFrame([prod(kerbSign, diff(halfW, sum(pocket.depth, half(slideCore)))), sum(floorY, half(slideHigh)), slideMidZ]),
        leafOf({ type: "box", width: slideCore, height: slideHigh, depth: diff(S.sideDoorWidth, prod(2, gap)) }, doorFinish),
        "door-sliding",
      );
      const slideGripY = diff(beltY, build.handle.drop);
      const slideGripZ = diff(slideFront, build.handle.aft);
      const slideReach = half(build.handle.length);
      const slideForeZ = sum(slideGripZ, slideReach);
      const slideAftZ = diff(slideGripZ, slideReach);
      addFixedLeaf(
        scene,
        "slidingDoor",
        "door-skin-sliding",
        facingFrame([prod(kerbSign, diff(halfW, half(pocket.depth))), 0, 0], "+y", "+z"),
        leafOf({
          type: "extrusion",
          outer: [
            { x: diff(slideFront, gap), y: floorY },
            { x: diff(slideFront, gap), y: sum(floorY, slideHigh) },
            { x: sum(slideRear, gap), y: sum(floorY, slideHigh) },
            { x: sum(slideRear, gap), y: floorY },
          ],
          holes: [[
            { x: slideAftZ, y: diff(slideGripY, half(pocket.height)) },
            { x: slideForeZ, y: diff(slideGripY, half(pocket.height)) },
            { x: slideForeZ, y: sum(slideGripY, half(pocket.height)) },
            { x: slideAftZ, y: sum(slideGripY, half(pocket.height)) },
          ]],
          depth: pocket.depth,
        }, doorFinish),
        "door-skin-sliding",
      );
      const slideGripX = prod(kerbSign, diff(halfW, rod));
      addFixedLeaf(
        scene,
        "slidingDoor",
        "door-handle-sliding",
        identityFrame(),
        barBetween([slideGripX, slideGripY, slideForeZ], [slideGripX, slideGripY, slideAftZ], rod, metalFinish),
        "door-handle-sliding",
      );
      const armY = sum(beltY, half(build.sliding.groove));
      addFixedLeaf(
        scene,
        "slidingDoor",
        "sliding-arm",
        identityFrame([prod(kerbSign, diff(halfW, half(arm.depth))), armY, diff(sum(slideRear, gap), half(arm.length))]),
        leafOf({ type: "box", width: arm.depth, height: arm.height, depth: arm.length }, metalFinish),
        "sliding-arm",
      );
      addMemberSite(scene, "slidingDoor", "slidingDoorGrip", AutoMovieArchetypeContact.grip({
        frame: facingFrame([slideGripX, slideGripY, slideGripZ], kerbSign > 0 ? "+x" : "-x", "+z"),
        length: build.handle.length,
        radius: rod,
      }));
      scene.couplings.push(
        AutoMovieArchetypeCoupling.hold({ id: "slidingDoorCatch", held: "slidingDoor", while: [{ by: "slidingDoorRelease", from: 0, to: 0 }] }),
        {
          type: "table",
          id: "slidingDoorTrack",
          leader: { of: "slidingDoor" },
          follower: { of: "slidingDoorOut" },
          rows: [
            { leader: 0, follower: 0 },
            { leader: release, follower: slideOut },
            { leader: S.sideDoorWidth, follower: slideOut },
          ],
        },
      );
    }
  }

  // Materialize every frame use.
  for (const [fName, fPorts] of Object.entries(scene.framePorts)) {
    scene.uses[fName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame(fPorts, scene.frameSites[fName]),
    );
  }

  const pairs: readonly (readonly [string, string])[] = [
    ...carSidePairs(traits, cockpit !== undefined),
    ["driverSeatBackTop", "passengerSeatBackTop"],
    ...(cockpit
      ? [
          ["driverInteriorDoorLatchFace", "passengerInteriorDoorLatchFace"] as const,
          ...(traits.rows === 2
            ? ([["rearLeftInteriorDoorLatchFace", "rearRightInteriorDoorLatchFace"]] as const)
            : []),
        ]
      : []),
  ];

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: scene.uses,
    joins: scene.joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      ...scene.ports,
    },
    sites: scene.sites,
    controls: scene.controls,
    bands: scene.bands,
    lights: scene.lights,
    outputs: scene.outputs,
    totalKg: S.mass,
    rig: {
      channels: scene.channels,
      couplings: scene.couplings,
      restPairs: [
        { from: "leftSteeringGrip", to: "rightSteeringGrip" },
        ...pairs.filter(([a, b]) => scene.sites[a] && scene.sites[b])
          .map(([from, to]) => ({ from, to })),
      ],
    },
  });
}
