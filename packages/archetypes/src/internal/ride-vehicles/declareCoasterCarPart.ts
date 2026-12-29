import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { barSolid } from "../part-templates/mechanism/barSolid";
import { partPort } from "../part-templates/partPort";
import { COASTER_CAR_BUILD } from "./COASTER_CAR_BUILD";
import { COASTER_CAR_COLORS } from "./COASTER_CAR_COLORS";
import { COASTER_CAR_REFERENCE } from "./COASTER_CAR_REFERENCE";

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
  const wheelDiameter: number =
    params.wheelDiameter ?? COASTER_CAR_REFERENCE.wheelDiameter;
  const wheelWidth: number =
    params.wheelWidth ?? COASTER_CAR_REFERENCE.wheelWidth;
  const lapHeight: number = params.lapHeight ?? COASTER_CAR_REFERENCE.lapHeight;

  const wheelRadius: number = wheelDiameter / 2;
  const chassisWidth: number =
    width - 2 * (wheelWidth + build.wheelRoom.beside);
  const chassisHeight: number = floorHeight - build.floor - build.ground;
  const chassisCenterY: number = build.ground + chassisHeight / 2;
  const axleHalfTrack: number = (width - wheelWidth) / 2;
  const axleHalfSpan: number = (build.wheelbase * length) / 2;

  const weightOf = (share: number): IAutoMoviePartLeaf["element"]["weight"] =>
    params.mass !== undefined
      ? { type: "allocated", share }
      : { type: "drawing" };

  const installFrame = A.frame({
    base: partPort([0, 0, 0], "base"),
    chassisMount: partPort([0, chassisCenterY, 0], "support"),
  }, { running: { frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY }, surface: { type: "point" } } });

  const chassisLeaf: IAutoMoviePartLeaf = A.leaf({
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
      floorMount: partPort([0, chassisHeight / 2, 0], "support"),
      frontLeftAxle: partPort([axleHalfTrack, wheelRadius - chassisCenterY, axleHalfSpan], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      frontRightAxle: partPort([-axleHalfTrack, wheelRadius - chassisCenterY, axleHalfSpan], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      rearLeftAxle: partPort([axleHalfTrack, wheelRadius - chassisCenterY, -axleHalfSpan], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      rearRightAxle: partPort([-axleHalfTrack, wheelRadius - chassisCenterY, -axleHalfSpan], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
    },
  });

  const floorLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: build.floor, depth: length },
      material: "composite",
      color: colors.shell,
      weight: weightOf(3),
    },
    ports: {
      mount: partPort([0, -build.floor / 2, 0], "base"),
      seatMount: partPort([-seatAside, build.floor / 2, -build.seatBehind], "support"),
      frontMount: partPort([0, build.floor / 2, length / 2 - build.front / 2], "support"),
      sideMount: partPort([-width / 2 + build.panel / 2, build.floor / 2, -build.front / 2], "support"),
      lapPivot: partPort([-seatAside, build.floor / 2 + build.bar, seatDepth / 2 - build.seatBehind + build.lap.ahead], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
    },
    sites: {
      boarding: {
        frame: { xyz: [width / 2 - build.threshold / 2, build.floor / 2, build.boardingAhead], xyzw: PART_FRAMES.IDENTITY },
        surface: {
          type: "rectangle",
          width: build.threshold,
          depth: boardingDepth,
        },
        material: "composite",
      },
    },
  });

  const seatPart: IAutoMoviePart =
    params.seat !== undefined
      ? params.seat
      : buildDefaultSeat(seatWidth, seatHeight, seatDepth, backHeight, build.back, colors.upholstery, weightOf);

  const frontPanelLeaf: IAutoMoviePartLeaf = A.leaf({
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
      mount: partPort([0, -panelHeight / 2, 0], "base"),
    },
  });

  const sidePanelLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: build.panel,
        height: panelHeight,
        depth: length - build.front,
      },
      material: "composite",
      color: colors.shell,
      weight: weightOf(1),
    },
    ports: {
      mount: partPort([0, -panelHeight / 2, 0], "base"),
    },
  });

  const halfWheel: number = wheelWidth / 2;
  const webInset: number = halfWheel * 0.55;
  const rimInner: number = build.bar + (wheelRadius - build.bar) * 0.72;
  const hubOuter: number = build.bar + (wheelRadius - build.bar) * 0.34;
  const treadEdge: number = wheelRadius * 0.97;
  const defaultWheelLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: -halfWheel, outer: wheelRadius, inner: build.bar },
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
        { x: build.bar, y: -halfWheel },
        { x: hubOuter, y: -halfWheel },
        { x: hubOuter, y: -webInset },
        { x: rimInner, y: -webInset },
        { x: rimInner, y: -halfWheel },
        { x: treadEdge, y: -halfWheel },
        { x: wheelRadius, y: -halfWheel * 0.8 },
        { x: wheelRadius, y: halfWheel * 0.8 },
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
  const wheelUse: IAutoMoviePartUse =
    params.wheel !== undefined
      ? ("part" in params.wheel ? params.wheel : { part: params.wheel })
      : A.use(defaultWheelLeaf);

  const bandShoulder: number = wheelWidth * 0.1;
  const bandInterval: readonly [number, number] = [
    -wheelWidth / 2 + bandShoulder,
    wheelWidth / 2 - bandShoulder,
  ];
  const wheelBand = (
    wheelName: string,
    jointName: string,
  ): IAutoMoviePartBand => ({
    at: A.ref(wheelName, "tread"),
    axis: { joint: jointName },
    coaxialGap: 0,
    coaxialAngle: 0,
    radius: wheelRadius,
    interval: bandInterval,
    material: "nylon",
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    install: A.use(installFrame, {
      draw: {
        family: "coasterWheelRoom",
        units: { wheelDiameter: "m", floorHeight: "m" },
        fixed: { wheelDiameter, floorHeight },
        constraints: [{
          terms: { floorHeight: 1, wheelDiameter: -1 },
          minimum: build.floor + build.wheelRoom.above,
          reason: "The wheels turn under the floor.",
        }],
      },
    }),
    chassis: A.use(chassisLeaf),
    floor: A.use(floorLeaf),
    seat: A.use(seatPart),
    frontPanel: A.use(frontPanelLeaf),
    sidePanel: A.use(sidePanelLeaf),
    wheelFrontLeft: wheelUse,
    wheelFrontRight: wheelUse,
    wheelRearLeft: wheelUse,
    wheelRearRight: wheelUse,
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    chassisMount: A.fixed(
      A.ref("install", "chassisMount"),
      A.ref("chassis", "mount"),
    ),
    floorMount: A.fixed(
      A.ref("chassis", "floorMount"),
      A.ref("floor", "mount"),
    ),
    seatMount: A.fixed(
      A.ref("floor", "seatMount"),
      A.ref("seat", "mount"),
    ),
    frontMount: A.fixed(
      A.ref("floor", "frontMount"),
      A.ref("frontPanel", "mount"),
    ),
    sideMount: A.fixed(
      A.ref("floor", "sideMount"),
      A.ref("sidePanel", "mount"),
    ),
    frontLeftSpin: A.hinge(
      A.ref("chassis", "frontLeftAxle"),
      A.ref("wheelFrontLeft", "hub"),
      "endless",
    ),
    frontRightSpin: A.hinge(
      A.ref("chassis", "frontRightAxle"),
      A.ref("wheelFrontRight", "hub"),
      "endless",
    ),
    rearLeftSpin: A.hinge(
      A.ref("chassis", "rearLeftAxle"),
      A.ref("wheelRearLeft", "hub"),
      "endless",
    ),
    rearRightSpin: A.hinge(
      A.ref("chassis", "rearRightAxle"),
      A.ref("wheelRearRight", "hub"),
      "endless",
    ),
  };

  // Each fixed axle runs from the right hub centre to the left one.
  const axle = A.use(A.leaf({
    element: {
      shape: { type: "cylinder", radius: build.bar, height: 2 * axleHalfTrack },
      material: "steel",
      color: colors.steel,
      weight: { type: "drawing" },
    },
    ports: { end: partPort([0, -axleHalfTrack, 0], "base") },
  }));
  for (const end of ["front", "rear"]) {
    const name = end + "Axle";
    uses[name] = axle;
    joins[name] = A.fixed(A.ref("chassis", end + "RightAxle"), A.ref(name, "end"));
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
    running: A.ref("install", "running"),
    seat: A.ref("seat", "seat"),
    boarding: A.ref("floor", "boarding"),
  };

  const bands: Record<string, IAutoMoviePartBand> = {
    frontLeftRail: wheelBand("wheelFrontLeft", "frontLeftSpin"),
    frontRightRail: wheelBand("wheelFrontRight", "frontRightSpin"),
    rearLeftRail: wheelBand("wheelRearLeft", "rearLeftSpin"),
    rearRightRail: wheelBand("wheelRearRight", "rearRightSpin"),
  };

  if (params.restraint === true) {
    const lapBarPart: IAutoMoviePart =
      params.restraintPart ??
      buildDefaultLapBar(
        seatWidth + 2 * build.lap.beside,
        seatHeight + lapHeight - build.bar,
        build.bar,
        build.lap.ahead + build.lap.over,
        colors,
        weightOf,
      );
    uses["restraintBar"] = A.use(lapBarPart);
    joins["restraint"] = A.hinge(
      A.ref("floor", "lapPivot"),
      A.ref("restraintBar", "pivot"),
      [0, build.lap.turn],
    );
    controls["restraint"] = { joint: "restraint" };
    controls["restraintRelease"] = { channel: "restraintRelease" };
    sites["restraintBar"] = A.ref("restraintBar", "grip");
  }

  return A.assemble({
    base: "install",
    uses,
    joins,
    ports: {
      base: A.ref("install", "base"),
      floorCenter: A.ref("floor", "mount"),
    },
    sites,
    controls,
    bands,
    ...(params.mass !== undefined ? { totalKg: params.mass } : {}),
    ...(params.restraint === true
      ? {
          rig: {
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
          },
        }
      : {}),
  });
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
  const cushion: IAutoMoviePartLeaf = A.leaf({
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
      mount: partPort([0, -seatHeight / 2, 0], "base"),
      backMount: partPort([0, seatHeight / 2, -seatDepth / 2 + backThickness / 2], "support"),
    },
    sites: {
      seat: {
        frame: { xyz: [0, seatHeight / 2, seatDepth / 2], xyzw: PART_FRAMES.IDENTITY },
        surface: {
          type: "rectangle",
          width: seatWidth,
          depth: seatDepth,
        },
        material: "foamRubber",
      },
    },
  });
  const back: IAutoMoviePartLeaf = A.leaf({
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
      mount: partPort([0, -backHeight / 2, 0], "base"),
    },
  });
  return A.assemble({
    base: "cushion",
    uses: {
      cushion: A.use(cushion),
      back: A.use(back),
    },
    joins: {
      backJoin: A.fixed(A.ref("cushion", "backMount"), A.ref("back", "mount")),
    },
    ports: { mount: A.ref("cushion", "mount") },
    sites: { seat: A.ref("cushion", "seat") },
  });
}

function buildDefaultLapBar(
  span: number,
  armRise: number,
  barRadius: number,
  overReach: number,
  colors: Readonly<Record<AutoMovieArchetypeCoasterCar.CarColored, string>>,
  weightOf: (share: number) => IAutoMoviePartLeaf["element"]["weight"],
): IAutoMoviePartAssembly {
  const arm = (x: number) => ({
    ...barSolid("steel", [barRadius, 0], [x, -armRise, overReach], [x, 0, 0]),
    color: colors.steel,
    weight: { type: "drawing" as const },
  });
  return declareStandingBodies({
    base: "restraint",
    bodies: {
      restraint: {
        solids: {
          left: arm(span / 2),
          right: arm(-span / 2),
          bar: {
            ...barSolid("foamRubber", [barRadius, 0], [-span / 2, 0, 0], [span / 2, 0, 0]),
            color: colors.upholstery,
            weight: weightOf(0.6),
          },
        },
        ports: {
          pivot: { at: [0, -armRise, overReach], turn: PART_FRAMES.Y_TO_POS_X_ROLL, accepts: "base" },
        },
        sites: {
          grip: { surface: { type: "span", radius: barRadius, length: span }, material: "foamRubber" },
        },
      },
    },
  });
}
