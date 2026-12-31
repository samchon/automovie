import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { barSolid } from "../part-templates/mechanism/barSolid";
import { partPort } from "../part-templates/partPort";
import { COASTER_CAR_BUILD } from "./COASTER_CAR_BUILD";
import { COASTER_CAR_COLORS } from "./COASTER_CAR_COLORS";
import { COASTER_CAR_REFERENCE } from "./COASTER_CAR_REFERENCE";
import { coasterCarRoom } from "./coasterCarRoom";

/**
 * Declare a single-seat amusement coaster car as a composable `IAutoMoviePartAssembly`.
 *
 * The installation origin lies at track height (`y = 0`), with `+Z` forward and
 * `+X` toward the level boarding threshold. Four wheels turn on independent
 * coaxial hinges with declared rail contact bands, and an optional lap bar adds
 * a latched `restraint` hinge controlled by the `restraintRelease` channel.
 */
export function declareCoasterCarPart(
  params: AutoMovieArchetypeCoasterCar.ICarPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeCoasterCar.ICarBuild = {
    ...COASTER_CAR_BUILD,
    ...params.build,
  };
  const colors = { ...COASTER_CAR_COLORS, ...params.colors };
  const width: number = params.width ?? COASTER_CAR_REFERENCE.width;
  const length: number = params.length ?? COASTER_CAR_REFERENCE.length;
  const floorHeight: number =
    params.floorHeight ?? COASTER_CAR_REFERENCE.floorHeight;
  const seatWidth: number = params.seatWidth ?? COASTER_CAR_REFERENCE.seatWidth;
  const seatDepth: number = params.seatDepth ?? COASTER_CAR_REFERENCE.seatDepth;
  const seatHeight: number =
    params.seatHeight ?? COASTER_CAR_REFERENCE.seatHeight;
  const backHeight: number =
    params.backHeight ?? COASTER_CAR_REFERENCE.backHeight;
  const seatAside: number = params.seatAside ?? COASTER_CAR_REFERENCE.seatAside;
  const panelHeight: number =
    params.panelHeight ?? COASTER_CAR_REFERENCE.panelHeight;
  const boardingDepth: number =
    params.boardingDepth ?? COASTER_CAR_REFERENCE.boardingDepth;
  const wheelDiameter = params.wheel === undefined
    ? params.wheelDiameter ?? COASTER_CAR_REFERENCE.wheelDiameter : params.wheelDiameter;
  const wheelWidth = params.wheel === undefined
    ? params.wheelWidth ?? COASTER_CAR_REFERENCE.wheelWidth : params.wheelWidth;
  const lapHeight: number = params.lapHeight ?? COASTER_CAR_REFERENCE.lapHeight;

  const wheelRadius: PartMeasure = scaled(0.5, wheelDiameter);
  const chassisWidth: PartMeasure = difference(width, scaled(2, sum(wheelWidth, build.wheelRoom.beside)));
  const chassisHeight: PartMeasure = difference(floorHeight, sum(build.floor, build.ground));
  const halfChassis: PartMeasure = scaled(0.5, chassisHeight);
  const chassisCenterY: PartMeasure = sum(build.ground, halfChassis);
  const axleY: PartMeasure = difference(wheelRadius, chassisCenterY);
  const axleTrack: PartMeasure = difference(width, wheelWidth);
  const axleHalfTrack: PartMeasure = scaled(0.5, axleTrack);
  const axleHalfSpan: PartMeasure = scaled(0.5, scaled(build.wheelbase, length));
  const floorTop: PartMeasure = scaled(0.5, build.floor);
  const seatX: PartMeasure = scaled(-1, seatAside);
  const weightOf = (share: number): IAutoMoviePartLeaf["element"]["weight"] =>
    params.mass !== undefined
      ? { type: "allocated", share }
      : { type: "drawing" };

  const installFrame = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base"),
    chassisMount: partPort([0, chassisCenterY, 0], "support"),
  }, { running: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, surface: { type: "point" } } });

  const chassisLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: chassisWidth,
        height: chassisHeight,
        depth: length,
      },
      material: "composite",
      color: colors.shell,
      weight: weightOf(4),
    },
    ports: {
      mount: partPort([0, 0, 0], "base"),
      floorMount: partPort([0, halfChassis, 0], "support"),
      frontLeftAxle: partPort([axleHalfTrack, axleY, axleHalfSpan], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      frontRightAxle: partPort([scaled(-1, axleHalfTrack), axleY, axleHalfSpan], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      rearLeftAxle: partPort([axleHalfTrack, axleY, scaled(-1, axleHalfSpan)], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      rearRightAxle: partPort([scaled(-1, axleHalfTrack), axleY, scaled(-1, axleHalfSpan)], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
    },
  });

  const floorLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height: build.floor, depth: length },
      material: "composite",
      color: colors.shell,
      weight: weightOf(3),
    },
    ports: {
      mount: partPort([0, scaled(-1, floorTop), 0], "base"),
      seatMount: partPort([seatX, floorTop, scaled(-1, build.seatBehind)], "support"),
      frontMount: partPort([0, floorTop, scaled(0.5, difference(length, build.front))], "support"),
      sideMount: partPort([scaled(0.5, difference(build.panel, width)), floorTop, scaled(-0.5, build.front)], "support"),
      ...(params.restraint === true ? {
        lapPivot: partPort([
          seatX,
          sum(floorTop, build.bar),
          sum(difference(scaled(0.5, seatDepth), build.seatBehind), build.lap.ahead),
        ], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      } : {}),
    },
    sites: {
      boarding: {
        frame: { xyz: [scaled(0.5, difference(width, build.threshold)), floorTop, build.boardingAhead], xyzw: PART_FRAMES.IDENTITY },
        surface: {
          type: "rectangle",
          width: build.threshold,
          depth: boardingDepth,
        },
        material: "composite",
      },
    },
  });

  const seatPart: AutoMovieArchetypeCoasterCar.IRidePartSlot =
    params.seat !== undefined
      ? params.seat
      : buildDefaultSeat(seatWidth, seatHeight, seatDepth, backHeight, build.back, colors.upholstery, weightOf);

  const frontPanelLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width,
        height: panelHeight,
        depth: build.front,
      },
      material: "composite",
      color: colors.shell,
      weight: weightOf(1),
    },
    ports: {
      mount: partPort([0, scaled(-0.5, panelHeight), 0], "base"),
    },
  });

  const sidePanelLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: build.panel,
        height: panelHeight,
        depth: difference(length, build.front),
      },
      material: "composite",
      color: colors.shell,
      weight: weightOf(1),
    },
    ports: {
      mount: partPort([0, scaled(-0.5, panelHeight), 0], "base"),
    },
  });

  const halfWheel: PartMeasure = scaled(0.5, wheelWidth);
  const webInset: PartMeasure = scaled(0.55, halfWheel);
  const section: PartMeasure = difference(wheelRadius, build.bar);
  const rimInner: PartMeasure = sum(build.bar, scaled(0.72, section));
  const hubOuter: PartMeasure = sum(build.bar, scaled(0.34, section));
  const treadEdge: PartMeasure = scaled(0.97, wheelRadius);
  const defaultWheelLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-1, halfWheel), outer: wheelRadius, inner: build.bar },
          { y: halfWheel, outer: wheelRadius, inner: build.bar },
        ],
      },
      material: "nylon",
      color: colors.wheels,
      weight: weightOf(0.5),
    },
    drawing: {
      type: "revolve",
      profile: [
        { x: build.bar, y: scaled(-1, halfWheel) },
        { x: hubOuter, y: scaled(-1, halfWheel) },
        { x: hubOuter, y: scaled(-1, webInset) },
        { x: rimInner, y: scaled(-1, webInset) },
        { x: rimInner, y: scaled(-1, halfWheel) },
        { x: treadEdge, y: scaled(-1, halfWheel) },
        { x: wheelRadius, y: scaled(-0.8, halfWheel) },
        { x: wheelRadius, y: scaled(0.8, halfWheel) },
        { x: treadEdge, y: halfWheel },
        { x: rimInner, y: halfWheel },
        { x: rimInner, y: webInset },
        { x: hubOuter, y: webInset },
        { x: hubOuter, y: halfWheel },
        { x: build.bar, y: halfWheel },
      ],
    },
    ports: {
      hub: partPort([0, 0, 0], "base"),
      tread: partPort([0, 0, 0], "both"),
    },
  });
  const wheelUse = fitting(params.wheel ?? defaultWheelLeaf, {
    mount: "hub", ports: { hub: {}, tread: {} },
  });

  const bandInterval: readonly [PartMeasure, PartMeasure] = [
    scaled(-0.4, wheelWidth), scaled(0.4, wheelWidth),
  ];
  const wheelBand = (
    wheelName: string,
    jointName: string,
  ): IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string> => ({
    at: AutoMovieArchetypePart.ref(wheelName, "tread"),
    axis: { joint: jointName },
    coaxialGap: 0,
    coaxialAngle: 0,
    radius: wheelRadius,
    interval: bandInterval,
    material: "nylon",
  });

  const stockSeat = params.seat === undefined;
  const uses: Record<string, IAutoMoviePartUse> = {
    install: AutoMovieArchetypePart.use(installFrame, {
      draw: {
        family: "coasterWheelRoom",
        units: {
          wheelDiameter: "m", floorHeight: "m", length: "m", boardingDepth: "m",
          ...(stockSeat ? { width: "m", seatWidth: "m", seatDepth: "m", seatAside: "m" } as const : {}),
        },
        fixed: {
          wheelDiameter, floorHeight, length, boardingDepth,
          ...(stockSeat ? { width, seatWidth, seatDepth, seatAside } : {}),
        },
        ...coasterCarRoom(build, stockSeat),
      },
    }),
    chassis: AutoMovieArchetypePart.use(chassisLeaf),
    floor: AutoMovieArchetypePart.use(floorLeaf),
    seat: fitting(seatPart, { mount: "mount", ports: { mount: {} }, sites: { seat: {} } }),
    frontPanel: AutoMovieArchetypePart.use(frontPanelLeaf),
    sidePanel: AutoMovieArchetypePart.use(sidePanelLeaf),
    wheelFrontLeft: wheelUse,
    wheelFrontRight: wheelUse,
    wheelRearLeft: wheelUse,
    wheelRearRight: wheelUse,
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    chassisMount: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("install", "chassisMount"),
      AutoMovieArchetypePart.ref("chassis", "mount"),
    ),
    floorMount: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("chassis", "floorMount"),
      AutoMovieArchetypePart.ref("floor", "mount"),
    ),
    seatMount: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("floor", "seatMount"),
      AutoMovieArchetypePart.ref("seat", "mount"),
    ),
    frontMount: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("floor", "frontMount"),
      AutoMovieArchetypePart.ref("frontPanel", "mount"),
    ),
    sideMount: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("floor", "sideMount"),
      AutoMovieArchetypePart.ref("sidePanel", "mount"),
    ),
    frontLeftSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "frontLeftAxle"),
      AutoMovieArchetypePart.ref("wheelFrontLeft", "hub"),
      "endless",
    ),
    frontRightSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "frontRightAxle"),
      AutoMovieArchetypePart.ref("wheelFrontRight", "hub"),
      "endless",
    ),
    rearLeftSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "rearLeftAxle"),
      AutoMovieArchetypePart.ref("wheelRearLeft", "hub"),
      "endless",
    ),
    rearRightSpin: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("chassis", "rearRightAxle"),
      AutoMovieArchetypePart.ref("wheelRearRight", "hub"),
      "endless",
    ),
  };

  // Each fixed axle runs from the right hub centre to the left one.
  const axle = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "cylinder", radius: build.bar, height: axleTrack },
      material: "steel",
      color: colors.steel,
      weight: { type: "drawing" },
    },
    ports: { end: partPort([0, scaled(-1, axleHalfTrack), 0], "base") },
  }));
  for (const end of ["front", "rear"]) {
    const name = end + "Axle";
    uses[name] = axle;
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("chassis", end + "RightAxle"), AutoMovieArchetypePart.ref(name, "end"));
  }

  const controls: Record<
    string,
    IAutoMoviePartRef | { readonly joint: string } | { readonly channel: string }
  > = {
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
    const lapBarPart: AutoMovieArchetypeCoasterCar.IRidePartSlot =
      params.restraintPart ??
      buildDefaultLapBar(
        sum(seatWidth, scaled(2, build.lap.beside)),
        difference(sum(seatHeight, lapHeight), build.bar),
        build.bar,
        sum(build.lap.ahead, build.lap.over),
        colors,
        weightOf,
      );
    uses["restraintBar"] = fitting(lapBarPart, {
      mount: "pivot", ports: { pivot: {} }, sites: { grip: {} },
    });
    joins["restraint"] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("floor", "lapPivot"),
      AutoMovieArchetypePart.ref("restraintBar", "pivot"),
      [0, build.lap.turn],
    );
    controls["restraint"] = { joint: "restraint" };
    controls["restraintRelease"] = { channel: "restraintRelease" };
    sites["restraintBar"] = AutoMovieArchetypePart.ref("restraintBar", "grip");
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
      symmetries: sidesAlike([
        ["frontLeftSpin", "frontRightSpin"],
        ["rearLeftSpin", "rearRightSpin"],
      ]),
      ...(params.restraint === true && {
        channels: [
          {
            id: "restraintRelease",
            unit: "share",
            range: { least: 0, most: 1 },
            rest: 0,
          },
        ],
        couplings: [
          {
            type: "latch",
            id: "restraintLatch",
            locked: { of: "restraint" },
            by: { of: "restraintRelease" },
            free: { least: 0.5, most: 1 },
          },
        ],
      }),
    },
  });
}

/** Preserve the caller's port map and any additional demands on a supplied fitting. */
function fitting(
  part: AutoMovieArchetypeCoasterCar.IRidePartSlot,
  required: IAutoMoviePartSlot.IDemand,
): IAutoMoviePartUse {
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

function buildDefaultSeat(
  seatWidth: number,
  seatHeight: number,
  seatDepth: number,
  backHeight: number,
  backThickness: number,
  color: string,
  weightOf: (share: number) => IAutoMoviePartLeaf["element"]["weight"],
): IAutoMoviePartAssembly {
  const cushion: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: seatWidth,
        height: seatHeight,
        depth: seatDepth,
      },
      material: "foamRubber",
      color,
      weight: weightOf(1.5),
    },
    ports: {
      mount: partPort([0, scaled(-0.5, seatHeight), 0], "base"),
      backMount: partPort([0, scaled(0.5, seatHeight), scaled(-0.5, seatDepth)], "support"),
    },
    sites: {
      seat: {
        frame: { xyz: [0, scaled(0.5, seatHeight), scaled(0.5, seatDepth)], xyzw: PART_FRAMES.IDENTITY },
        ...sitting({ width: seatWidth, depth: seatDepth }),
        material: "foamRubber",
      },
    },
  });
  const back: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "box",
        width: seatWidth,
        height: backHeight,
        depth: backThickness,
      },
      material: "foamRubber",
      color,
      weight: weightOf(0.8),
    },
    ports: {
      mount: partPort([0, scaled(-0.5, backHeight), 0], "base"),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "cushion",
    uses: {
      cushion: AutoMovieArchetypePart.use(cushion),
      back: AutoMovieArchetypePart.use(back),
    },
    joins: {
      backJoin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cushion", "backMount"), AutoMovieArchetypePart.ref("back", "mount")),
    },
    ports: { mount: AutoMovieArchetypePart.ref("cushion", "mount") },
    sites: { seat: AutoMovieArchetypePart.ref("cushion", "seat") },
  });
}

function buildDefaultLapBar(
  span: PartMeasure,
  armRise: PartMeasure,
  barRadius: number,
  overReach: PartMeasure,
  colors: Readonly<Record<AutoMovieArchetypeCoasterCar.CarColored, string>>,
  weightOf: (share: number) => IAutoMoviePartLeaf["element"]["weight"],
): IAutoMoviePartAssembly {
  const halfSpan: PartMeasure = scaled(0.5, span);
  const right: PartMeasure = scaled(-1, halfSpan);
  const pivotY: PartMeasure = scaled(-1, armRise);
  const arm = (x: PartMeasure) => ({
    ...barSolid("steel", [barRadius, 0], [x, pivotY, overReach], [x, 0, 0]),
    color: colors.steel,
    weight: { type: "drawing" as const },
  });
  return declareStandingBodies({
    base: "restraint",
    bodies: {
      restraint: {
        solids: {
          left: arm(halfSpan),
          right: arm(right),
          bar: {
            ...barSolid("foamRubber", [barRadius, 0], [right, 0, 0], [halfSpan, 0, 0]),
            color: colors.upholstery,
            weight: weightOf(0.6),
          },
        },
        ports: {
          pivot: { at: [0, pivotY, overReach], turn: PART_FRAMES.Y_TO_POS_X_ROLL, accepts: "base" },
        },
        sites: {
          grip: { surface: { type: "span", radius: barRadius, length: span }, material: "foamRubber" },
        },
      },
    },
  });
}
