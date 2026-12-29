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
import { COASTER_CAR_BUILD } from "./COASTER_CAR_BUILD";
import { COASTER_CAR_REFERENCE } from "./COASTER_CAR_REFERENCE";
import { SPACE_QUATERNIONS } from "../space-templates/SPACE_QUATERNIONS";
import { asPartUse } from "../space-templates/asPartUse";
import { spaceFrame } from "../space-templates/spaceFrame";
import { spacePort } from "../space-templates/spacePort";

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
    base: spacePort(0, 0, 0, "base"),
    chassisMount: spacePort(0, chassisCenterY, 0, "support"),
  }, { running: { frame: spaceFrame(0, 0, 0), surface: { type: "point" } } });

  const chassisLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: chassisWidth,
        height: chassisHeight,
        depth: length,
      },
      material: "composite",
      weight: weightOf(4),
    },
    ports: {
      mount: spacePort(0, 0, 0, "base"),
      floorMount: spacePort(0, chassisHeight / 2, 0, "support"),
      frontLeftAxle: spacePort(
        axleHalfTrack,
        wheelRadius - chassisCenterY,
        axleHalfSpan,
        "support",
        SPACE_QUATERNIONS.Y_TO_POS_X,
      ),
      frontRightAxle: spacePort(
        -axleHalfTrack,
        wheelRadius - chassisCenterY,
        axleHalfSpan,
        "support",
        SPACE_QUATERNIONS.Y_TO_POS_X,
      ),
      rearLeftAxle: spacePort(
        axleHalfTrack,
        wheelRadius - chassisCenterY,
        -axleHalfSpan,
        "support",
        SPACE_QUATERNIONS.Y_TO_POS_X,
      ),
      rearRightAxle: spacePort(
        -axleHalfTrack,
        wheelRadius - chassisCenterY,
        -axleHalfSpan,
        "support",
        SPACE_QUATERNIONS.Y_TO_POS_X,
      ),
    },
  });

  const floorLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: build.floor, depth: length },
      material: "composite",
      weight: weightOf(3),
    },
    ports: {
      mount: spacePort(0, -build.floor / 2, 0, "base"),
      seatMount: spacePort(-seatAside, build.floor / 2, -build.seatBehind, "support"),
      frontMount: spacePort(
        0,
        build.floor / 2,
        length / 2 - build.front / 2,
        "support",
      ),
      sideMount: spacePort(
        -width / 2 + build.panel / 2,
        build.floor / 2,
        -build.front / 2,
        "support",
      ),
      lapPivot: spacePort(
        -seatAside,
        build.floor / 2 + build.bar,
        seatDepth / 2 - build.seatBehind + build.lap.ahead,
        "support",
        SPACE_QUATERNIONS.Y_TO_POS_X,
      ),
    },
    sites: {
      boarding: {
        frame: spaceFrame(
          width / 2 - build.threshold / 2,
          build.floor / 2,
          build.boardingAhead,
        ),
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
      : buildDefaultSeat(seatWidth, seatHeight, seatDepth, backHeight, build.back, weightOf);

  const frontPanelLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width,
        height: panelHeight,
        depth: build.front,
      },
      material: "composite",
      weight: weightOf(1),
    },
    ports: {
      mount: spacePort(0, -panelHeight / 2, 0, "base"),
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
      weight: weightOf(1),
    },
    ports: {
      mount: spacePort(0, -panelHeight / 2, 0, "base"),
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
      hub: spacePort(0, 0, 0, "base"),
      tread: spacePort(0, 0, 0, "both"),
    },
  });
  const wheelUse: IAutoMoviePartUse =
    params.wheel !== undefined
      ? asPartUse(params.wheel)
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
    install: A.use(installFrame),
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
        seatWidth,
        seatHeight + lapHeight - build.bar,
        build.bar,
        build.lap.ahead + build.lap.over,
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
      floorCenter: spacePortRef("floor", "mount"),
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

function spacePortRef(use: string, name: string): IAutoMoviePartRef {
  return A.ref(use, name);
}

function buildDefaultSeat(
  seatWidth: number,
  seatHeight: number,
  seatDepth: number,
  backHeight: number,
  backThickness: number,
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
      weight: weightOf(1.5),
    },
    ports: {
      mount: spacePort(0, -seatHeight / 2, 0, "base"),
      backMount: spacePort(
        0,
        seatHeight / 2,
        -seatDepth / 2 + backThickness / 2,
        "support",
      ),
    },
    sites: {
      seat: {
        frame: spaceFrame(0, seatHeight / 2, seatDepth / 2),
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
      weight: weightOf(0.8),
    },
    ports: {
      mount: spacePort(0, -backHeight / 2, 0, "base"),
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
  seatWidth: number,
  armRise: number,
  barRadius: number,
  overReach: number,
  weightOf: (share: number) => IAutoMoviePartLeaf["element"]["weight"],
): IAutoMoviePartLeaf {
  return A.leaf({
    element: {
      shape: {
        type: "box",
        width: seatWidth,
        height: 2 * barRadius,
        depth: 2 * barRadius,
      },
      material: "steel",
      weight: weightOf(0.6),
    },
    ports: {
      pivot: spacePort(
        0,
        -armRise,
        overReach,
        "base",
        SPACE_QUATERNIONS.Y_TO_POS_X,
      ),
    },
    sites: {
      grip: {
        frame: spaceFrame(0, 0, 0),
        surface: {
          type: "span",
          radius: barRadius,
          length: seatWidth,
        },
        material: "foamRubber",
      },
    },
  });
}
