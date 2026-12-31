import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Pt = readonly [E, E, E];

export type CoasterCarColored = "shell" | "upholstery" | "steel" | "wheels";
export type CoasterCarDimension =
  | "width" | "length" | "floorHeight" | "seatWidth" | "seatDepth" | "seatHeight"
  | "backHeight" | "seatAside" | "panelHeight" | "boardingDepth" | "wheelDiameter"
  | "wheelWidth" | "lapHeight" | "mass";
export type CoasterCarSlot = IAutoMoviePart | IAutoMoviePartUse;

export interface ICoasterCarBuild {
  readonly floor: number;
  readonly panel: number;
  readonly back: number;
  readonly front: number;
  readonly seatBehind: number;
  readonly boardingAhead: number;
  readonly threshold: number;
  readonly ground: number;
  readonly wheelRoom: Readonly<{ readonly beside: number; readonly above: number }>;
  readonly wheelbase: number;
  readonly bar: number;
  readonly lap: Readonly<{ readonly beside: number; readonly ahead: number; readonly over: number; readonly turn: number }>;
}

export interface ICoasterCarPartInput
  extends Readonly<Partial<Record<CoasterCarDimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
  readonly restraint?: boolean;
  readonly seat?: CoasterCarSlot;
  readonly wheel?: CoasterCarSlot;
  readonly restraintPart?: CoasterCarSlot;
  readonly build?: Readonly<Partial<ICoasterCarBuild>>;
  readonly colors?: Readonly<Partial<Record<CoasterCarColored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

interface IData {
  readonly colors: Readonly<Record<CoasterCarColored, string>>;
  readonly reference: Readonly<Record<CoasterCarDimension, number>>;
  readonly build: Readonly<ICoasterCarBuild>;
}

const half = (v: E): E => AutoMovieArchetypeMeasure.product([0.5, v]);
const prod = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.product(vs);
const sum = (...vs: [E, E, ...E[]]): E => AutoMovieArchetypeMeasure.sum(vs);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const neg = (v: E): E => AutoMovieArchetypeMeasure.product([-1, v]);
const idFrame = (xyz: Pt = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const anchor = ([x, y, z]: Pt) => ({ part: null, offset: { x, y, z } });
const xRoll = (xyz: Pt) => AutoMovieArchetypeLocalFrame.facing(xyz, [1, 0, 0], [0, 0, 1]);

function fitSlot(part: CoasterCarSlot, required: IAutoMoviePartSlot.IDemand): IAutoMoviePartUse {
  const use = "part" in part ? part : AutoMovieArchetypePart.use(part);
  const demand = use.slot?.demand;
  return {
    ...use,
    slot: {
      ...use.slot,
      demand: {
        ...demand,
        mount: demand?.mount ?? required.mount,
        ports: { ...required.ports, ...demand?.ports },
        sites: { ...required.sites, ...demand?.sites },
      },
    },
  };
}

/** Declare a single-seat coaster car on four rolling wheels with optional latched lap bar and clearance constraints. */
export function declareCoasterCarPart(params: ICoasterCarPartInput = {}, data: IData): IAutoMoviePartAssembly {
  const build: ICoasterCarBuild = { ...data.build, ...params.build };
  const colors: Readonly<Record<CoasterCarColored, string>> = { ...data.colors, ...params.colors };
  const ref = data.reference;
  const width: E = params.width ?? ref.width;
  const length: E = params.length ?? ref.length;
  const floorHeight: E = params.floorHeight ?? ref.floorHeight;
  const seatWidth: E = params.seatWidth ?? ref.seatWidth;
  const seatDepth: E = params.seatDepth ?? ref.seatDepth;
  const seatHeight: E = params.seatHeight ?? ref.seatHeight;
  const backHeight: E = params.backHeight ?? ref.backHeight;
  const seatAside: E = params.seatAside ?? ref.seatAside;
  const panelHeight: E = params.panelHeight ?? ref.panelHeight;
  const boardingDepth: E = params.boardingDepth ?? ref.boardingDepth;
  const wheelDiameter: E = params.wheelDiameter ?? ref.wheelDiameter;
  const wheelWidth: E = params.wheelWidth ?? ref.wheelWidth;
  const lapHeight: E = params.lapHeight ?? ref.lapHeight;

  const wheelRadius = half(wheelDiameter);
  const chassisWidth = diff(width, prod(2, sum(wheelWidth, build.wheelRoom.beside)));
  const chassisHeight = diff(floorHeight, build.floor + build.ground);
  const halfChassis = half(chassisHeight);
  const chassisCenterY = sum(build.ground, halfChassis);
  const axleY = diff(wheelRadius, chassisCenterY);
  const axleTrack = diff(width, wheelWidth);
  const axleHalfTrack = half(axleTrack);
  const axleHalfSpan = prod(0.5 * build.wheelbase, length);
  const floorTop = 0.5 * build.floor;
  const seatX = neg(seatAside);
  const weightOf = (share: number): IAutoMoviePartLeaf["element"]["weight"] =>
    params.mass !== undefined ? { type: "allocated", share } : { type: "drawing" };

  const installFrame = AutoMovieArchetypePart.frame(
    {
      base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
      chassisMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, chassisCenterY, 0]), "support"),
    },
    { running: AutoMovieArchetypeContact.point({ frame: idFrame() }) },
  );

  const shellM = { ...AutoMovieArchetypeMatter.shared("composite"), color: colors.shell };
  const chassisLeaf = AutoMovieArchetypePart.leaf({
    element: { ...shellM, shape: { type: "box", width: chassisWidth, height: chassisHeight, depth: length }, weight: weightOf(4) },
    ports: {
      mount: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
      floorMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, halfChassis, 0]), "support"),
      frontLeftAxle: AutoMovieArchetypeLocalFrame.port(xRoll([axleHalfTrack, axleY, axleHalfSpan]), "support"),
      frontRightAxle: AutoMovieArchetypeLocalFrame.port(xRoll([neg(axleHalfTrack), axleY, axleHalfSpan]), "support"),
      rearLeftAxle: AutoMovieArchetypeLocalFrame.port(xRoll([axleHalfTrack, axleY, neg(axleHalfSpan)]), "support"),
      rearRightAxle: AutoMovieArchetypeLocalFrame.port(xRoll([neg(axleHalfTrack), axleY, neg(axleHalfSpan)]), "support"),
    },
  });

  const floorLeaf = AutoMovieArchetypePart.leaf({
    element: { ...shellM, shape: { type: "box", width, height: build.floor, depth: length }, weight: weightOf(3) },
    ports: {
      mount: AutoMovieArchetypeLocalFrame.port(idFrame([0, -floorTop, 0]), "base"),
      seatMount: AutoMovieArchetypeLocalFrame.port(idFrame([seatX, floorTop, -build.seatBehind]), "support"),
      frontMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, floorTop, half(diff(length, build.front))]), "support"),
      sideMount: AutoMovieArchetypeLocalFrame.port(idFrame([half(diff(build.panel, width)), floorTop, -0.5 * build.front]), "support"),
      ...(params.restraint === true ? {
        lapPivot: AutoMovieArchetypeLocalFrame.port(xRoll([seatX, floorTop + build.bar, sum(diff(half(seatDepth), build.seatBehind), build.lap.ahead)]), "support"),
      } : {}),
    },
    sites: {
      boarding: AutoMovieArchetypeContact.pad({
        frame: idFrame([half(diff(width, build.threshold)), floorTop, build.boardingAhead]),
        width: build.threshold,
        depth: boardingDepth,
      }),
    },
  });

  const stockSeat = params.seat === undefined;
  const seatPart = params.seat ?? AutoMovieArchetypePart.assemble({
    base: "cushion",
    uses: {
      cushion: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.upholstery, shape: { type: "box", width: seatWidth, height: seatHeight, depth: seatDepth }, weight: weightOf(1.5) },
        ports: {
          mount: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, seatHeight), 0]), "base"),
          backMount: AutoMovieArchetypeLocalFrame.port(idFrame([0, half(seatHeight), prod(-0.5, seatDepth)]), "support"),
        },
        sites: {
          seat: AutoMovieArchetypeContact.seat({ frame: idFrame([0, half(seatHeight), half(seatDepth)]), width: seatWidth, depth: seatDepth }),
        },
      })),
      back: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.upholstery, shape: { type: "box", width: seatWidth, height: backHeight, depth: build.back }, weight: weightOf(0.8) },
        ports: { mount: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, backHeight), 0]), "base") },
      })),
    },
    joins: {
      backJoin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cushion", "backMount"), AutoMovieArchetypePart.ref("back", "mount")),
    },
    ports: { mount: AutoMovieArchetypePart.ref("cushion", "mount") },
    sites: { seat: AutoMovieArchetypePart.ref("cushion", "seat") },
  });

  const frontPanelLeaf = AutoMovieArchetypePart.leaf({
    element: { ...shellM, shape: { type: "box", width, height: panelHeight, depth: build.front }, weight: weightOf(1) },
    ports: { mount: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, panelHeight), 0]), "base") },
  });
  const sidePanelLeaf = AutoMovieArchetypePart.leaf({
    element: { ...shellM, shape: { type: "box", width: build.panel, height: panelHeight, depth: diff(length, build.front) }, weight: weightOf(1) },
    ports: { mount: AutoMovieArchetypeLocalFrame.port(idFrame([0, prod(-0.5, panelHeight), 0]), "base") },
  });

  const halfWheel = half(wheelWidth);
  const webInset = prod(0.55, halfWheel);
  const section = diff(wheelRadius, build.bar);
  const rimInner = sum(build.bar, prod(0.72, section));
  const hubOuter = sum(build.bar, prod(0.34, section));
  const treadEdge = prod(0.97, wheelRadius);
  const defaultWheelLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...AutoMovieArchetypeMatter.shared("nylon"),
      color: colors.wheels,
      shape: { type: "tube", stations: [{ y: neg(halfWheel), outer: wheelRadius, inner: build.bar }, { y: halfWheel, outer: wheelRadius, inner: build.bar }] },
      weight: weightOf(0.5),
    },
    drawing: {
      type: "revolve",
      profile: [
        { x: build.bar, y: neg(halfWheel) },
        { x: hubOuter, y: neg(halfWheel) },
        { x: hubOuter, y: neg(webInset) },
        { x: rimInner, y: neg(webInset) },
        { x: rimInner, y: neg(halfWheel) },
        { x: treadEdge, y: neg(halfWheel) },
        { x: wheelRadius, y: prod(-0.8, halfWheel) },
        { x: wheelRadius, y: prod(0.8, halfWheel) },
        { x: treadEdge, y: halfWheel },
        { x: rimInner, y: halfWheel },
        { x: rimInner, y: webInset },
        { x: hubOuter, y: webInset },
        { x: hubOuter, y: halfWheel },
        { x: build.bar, y: halfWheel },
      ],
    },
    ports: {
      hub: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
      tread: AutoMovieArchetypeLocalFrame.port(idFrame(), "both"),
    },
  });
  const wheelUse = fitSlot(params.wheel ?? defaultWheelLeaf, { mount: "hub", ports: { hub: {}, tread: {} } });
  const wheelBand = (wheelName: string, jointName: string): IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string> => ({
    at: AutoMovieArchetypePart.ref(wheelName, "tread"),
    axis: { joint: jointName },
    coaxialGap: 0,
    coaxialAngle: 0,
    radius: wheelRadius,
    interval: [prod(-0.4, wheelWidth), prod(0.4, wheelWidth)],
    material: "nylon",
  });

  // Note: uses.install keeps the wheel-room & doorway clearance draw rules active only on non-empty numeric bindings.
  const constraints = [
    { terms: { floorHeight: 1, wheelDiameter: -1 }, minimum: build.floor + build.wheelRoom.above, reason: "The wheels turn under the floor." },
    { terms: { length: 0.5, boardingDepth: -0.5 }, minimum: build.front + build.boardingAhead, reason: "The way in ends behind the car's front." },
    ...(stockSeat ? [
      { terms: { width: 0.5, seatWidth: -0.5, seatAside: -1 }, minimum: build.panel, reason: "The seat stands inside the far side's panel." },
      { terms: { width: 0.5, seatWidth: -0.5, seatAside: 1 }, minimum: build.threshold, reason: "A foot steps in between the seat and the threshold's edge." },
      { terms: { length: 0.5, seatDepth: -0.5 }, minimum: build.seatBehind + 0.5 * build.back, reason: "The seat's back stands on the floor's length." },
    ] : []),
  ];

  const uses: Record<string, IAutoMoviePartUse> = {
    install: AutoMovieArchetypePart.use(installFrame, {
      draw: {
        family: "coasterWheelRoom",
        units: {
          wheelDiameter: "m", floorHeight: "m", length: "m", boardingDepth: "m",
          ...(stockSeat ? { width: "m", seatWidth: "m", seatDepth: "m", seatAside: "m" } as const : {}),
        },
        fixed: {
          wheelDiameter: typeof wheelDiameter === "number" ? wheelDiameter : ref.wheelDiameter,
          floorHeight: typeof floorHeight === "number" ? floorHeight : ref.floorHeight,
          length: typeof length === "number" ? length : ref.length,
          boardingDepth: typeof boardingDepth === "number" ? boardingDepth : ref.boardingDepth,
          ...(stockSeat ? {
            width: typeof width === "number" ? width : ref.width,
            seatWidth: typeof seatWidth === "number" ? seatWidth : ref.seatWidth,
            seatDepth: typeof seatDepth === "number" ? seatDepth : ref.seatDepth,
            seatAside: typeof seatAside === "number" ? seatAside : ref.seatAside,
          } : {}),
        },
        constraints,
        ...(stockSeat ? {
          limits: {
            seatAside: { required: true, minimum: null, maximum: null, unit: "m", source: "The seat stands on either side of the car's middle." },
          },
        } : {}),
      },
    }),
    chassis: AutoMovieArchetypePart.use(chassisLeaf),
    floor: AutoMovieArchetypePart.use(floorLeaf),
    seat: fitSlot(seatPart, { mount: "mount", ports: { mount: {} }, sites: { seat: {} } }),
    frontPanel: AutoMovieArchetypePart.use(frontPanelLeaf),
    sidePanel: AutoMovieArchetypePart.use(sidePanelLeaf),
    wheelFrontLeft: wheelUse,
    wheelFrontRight: wheelUse,
    wheelRearLeft: wheelUse,
    wheelRearRight: wheelUse,
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    chassisMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("install", "chassisMount"), AutoMovieArchetypePart.ref("chassis", "mount")),
    floorMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("chassis", "floorMount"), AutoMovieArchetypePart.ref("floor", "mount")),
    seatMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("floor", "seatMount"), AutoMovieArchetypePart.ref("seat", "mount")),
    frontMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("floor", "frontMount"), AutoMovieArchetypePart.ref("frontPanel", "mount")),
    sideMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("floor", "sideMount"), AutoMovieArchetypePart.ref("sidePanel", "mount")),
    frontLeftSpin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("chassis", "frontLeftAxle"), AutoMovieArchetypePart.ref("wheelFrontLeft", "hub"), "endless"),
    frontRightSpin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("chassis", "frontRightAxle"), AutoMovieArchetypePart.ref("wheelFrontRight", "hub"), "endless"),
    rearLeftSpin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("chassis", "rearLeftAxle"), AutoMovieArchetypePart.ref("wheelRearLeft", "hub"), "endless"),
    rearRightSpin: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("chassis", "rearRightAxle"), AutoMovieArchetypePart.ref("wheelRearRight", "hub"), "endless"),
  };

  const axleUse = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.steel, shape: { type: "cylinder", radius: build.bar, height: axleTrack }, weight: { type: "drawing" } },
    ports: { end: AutoMovieArchetypeLocalFrame.port(idFrame([0, neg(axleHalfTrack), 0]), "base") },
  }));
  for (const end of ["front", "rear"] as const) {
    uses[`${end}Axle`] = axleUse;
    joins[`${end}Axle`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("chassis", `${end}RightAxle`), AutoMovieArchetypePart.ref(`${end}Axle`, "end"));
  }

  const controls: Record<string, IAutoMoviePartRef | { readonly joint: string } | { readonly channel: string }> = {
    frontLeftSpin: { joint: "frontLeftSpin" },
    frontRightSpin: { joint: "frontRightSpin" },
    rearLeftSpin: { joint: "rearLeftSpin" },
    rearRightSpin: { joint: "rearRightSpin" },
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    running: AutoMovieArchetypePart.ref("install", "running"),
    seat: AutoMovieArchetypePart.ref("seat", "seat"),
    boarding: AutoMovieArchetypePart.ref("floor", "boarding"),
  };
  const bands: NonNullable<IAutoMoviePartAssembly["bands"]> = {
    frontLeftRail: wheelBand("wheelFrontLeft", "frontLeftSpin"),
    frontRightRail: wheelBand("wheelFrontRight", "frontRightSpin"),
    rearLeftRail: wheelBand("wheelRearLeft", "rearLeftSpin"),
    rearRightRail: wheelBand("wheelRearRight", "rearRightSpin"),
  };

  if (params.restraint === true) {
    const span = sum(seatWidth, 2 * build.lap.beside);
    const halfSpan = half(span);
    const armRise = diff(sum(seatHeight, lapHeight), build.bar);
    const overReach = build.lap.ahead + build.lap.over;
    const defaultLapBar = AutoMovieArchetypePart.assemble({
      base: "frame",
      uses: {
        frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(
          { pivot: AutoMovieArchetypeLocalFrame.port(xRoll([0, neg(armRise), overReach]), "base") },
          { grip: AutoMovieArchetypeContact.grip({ frame: idFrame(), length: span, radius: build.bar }) },
        )),
        left: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.steel, shape: { type: "strut", from: anchor([halfSpan, neg(armRise), overReach]), to: anchor([halfSpan, 0, 0]), radius: build.bar }, weight: { type: "drawing" } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        })),
        right: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: { ...AutoMovieArchetypeMatter.shared("steel"), color: colors.steel, shape: { type: "strut", from: anchor([neg(halfSpan), neg(armRise), overReach]), to: anchor([neg(halfSpan), 0, 0]), radius: build.bar }, weight: { type: "drawing" } },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        })),
        bar: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
          element: { ...AutoMovieArchetypeMatter.shared("foamRubber"), color: colors.upholstery, shape: { type: "strut", from: anchor([neg(halfSpan), 0, 0]), to: anchor([halfSpan, 0, 0]), radius: build.bar }, weight: weightOf(0.6) },
          ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
        })),
      },
      joins: {
        left: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "pivot"), AutoMovieArchetypePart.ref("left", "origin")),
        right: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "pivot"), AutoMovieArchetypePart.ref("right", "origin")),
        bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "pivot"), AutoMovieArchetypePart.ref("bar", "origin")),
      },
      ports: { pivot: AutoMovieArchetypePart.ref("frame", "pivot") },
      sites: { grip: AutoMovieArchetypePart.ref("frame", "grip") },
    });
    uses.restraintBar = fitSlot(params.restraintPart ?? defaultLapBar, { mount: "pivot", ports: { pivot: {} }, sites: { grip: {} } });
    joins.restraint = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("floor", "lapPivot"), AutoMovieArchetypePart.ref("restraintBar", "pivot"), [0, build.lap.turn]);
    controls.restraint = { joint: "restraint" };
    controls.restraintRelease = { channel: "restraintRelease" };
    sites.restraintBar = AutoMovieArchetypePart.ref("restraintBar", "grip");
  }

  return AutoMovieArchetypePart.assemble({
    base: "install",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("install", "base"),
      floorCenter: AutoMovieArchetypePart.ref("floor", "mount"),
    },
    sites,
    controls,
    bands,
    ...(params.mass !== undefined ? { totalKg: params.mass } : {}),
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [
            ["frontLeftSpin", "frontRightSpin"],
            ["rearLeftSpin", "rearRightSpin"],
          ],
        }),
      ],
      ...(params.restraint === true ? {
        channels: [{ id: "restraintRelease", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
        couplings: [{ type: "latch", id: "restraintLatch", locked: { of: "restraint" }, by: { of: "restraintRelease" }, free: { least: 0.5, most: 1 } }],
      } : {}),
    },
  });
}
