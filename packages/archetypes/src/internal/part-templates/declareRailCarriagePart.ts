import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { declarePairedAxlePart } from "./declarePairedAxlePart";
import { declareSlidePanelPart } from "./declareSlidePanelPart";
import { declareTyrePart } from "./declareTyrePart";
import { declareWheelModulePart } from "./declareWheelModulePart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a passenger rail carriage with pivoting bogie trucks, steel-band wheelsets,
 * sliding boarding doors and interior aisle/seat/rail sites.
 */
export function declareRailCarriagePart(params: {
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly bogieSpacing?: Measure;
  readonly railGauge?: Measure;
  readonly wheelRadius?: Measure;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 20.0;
  const width: Measure = params.width ?? 2.95;
  const height: Measure = params.height ?? 3.6;
  const bogieSpacing: Measure = params.bogieSpacing ?? 13.8;
  const railGauge: Measure = params.railGauge ?? 1.435;
  const wheelRadius: Measure = params.wheelRadius ?? 0.43;
  const material: string = params.material ?? "steel";

  const negHalfHeight: Measure = scaled(-0.5, height);
  const halfBogie: Measure = scaled(0.5, bogieSpacing);
  const negHalfBogie: Measure = scaled(-0.5, bogieSpacing);

  const carBody: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: 28000 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      frontBogiePivot: partPort([0, negHalfHeight, halfBogie], "support"),
      rearBogiePivot: partPort([0, negHalfHeight, negHalfBogie], "support"),
      frontDoorMount: partPort([scaled(0.5, width), negHalfHeight, scaled(0.28, length)], "support"),
      rearDoorMount: partPort([scaled(0.5, width), negHalfHeight, scaled(-0.28, length)], "support"),
    },
    sites: {
      aisle: {
        frame: partFrame([0, scaled(-0.32, height), 0]),
        surface: { type: "rectangle", width: scaled(0.35, width), depth: scaled(0.9, length) },
        material: "rubber",
      },
      seat: {
        frame: partFrame([scaled(-0.3, width), scaled(-0.22, height), 0]),
        surface: { type: "rectangle", width: 0.48, depth: 0.48 },
        material: "fabric",
      },
      grabRail: {
        frame: partFrame([scaled(0.22, width), 0, 0]),
        surface: { type: "round", radius: 0.018, thickness: 1.6 },
        material,
      },
      overheadRail: {
        frame: partFrame([0, scaled(0.25, height), 0], PART_FRAMES.Y_TO_POS_Z),
        surface: { type: "round", radius: 0.018, thickness: scaled(0.8, length) },
        material,
      },
      threshold: {
        frame: partFrame([scaled(0.5, width), scaled(-0.32, height), scaled(0.28, length)]),
        surface: { type: "rectangle", width: 0.25, depth: 1.3 },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const steelWheel = (): IAutoMoviePartAssembly =>
    declareWheelModulePart({
      wheel: declareTyrePart({
        radius: wheelRadius,
        width: 0.135,
        boreRadius: 0.08,
        material: "steel",
        weight: { type: "measured", kg: 320 },
      }),
      band: {
        radius: wheelRadius,
        interval: [0.02, 0.115],
        material: "steel",
      },
    });

  const bogie = (): IAutoMoviePartAssembly => {
    const bolster = A.frame({
      pivot: partPort([0, 0, 0], "base"),
      frontAxle: partPort([0, 0, 1.15], "support"),
      rearAxle: partPort([0, 0, -1.15], "support"),
    });
    const front = declarePairedAxlePart({
      track: railGauge,
      carrierWidth: railGauge,
      left: steelWheel(),
      right: steelWheel(),
    });
    const rear = declarePairedAxlePart({
      track: railGauge,
      carrierWidth: railGauge,
      left: steelWheel(),
      right: steelWheel(),
    });
    return A.assemble({
      base: "bolster",
      uses: {
        bolster: A.use(bolster),
        front: A.use(front),
        rear: A.use(rear),
      },
      joins: {
        frontJoin: A.fixed(A.ref("bolster", "frontAxle"), A.ref("front", "base")),
        rearJoin: A.fixed(A.ref("bolster", "rearAxle"), A.ref("rear", "base")),
      },
      ports: { pivot: A.ref("bolster", "pivot") },
      controls: {
        frontLeftSpin: A.ref("front", "leftSpin"),
        frontRightSpin: A.ref("front", "rightSpin"),
        rearLeftSpin: A.ref("rear", "leftSpin"),
        rearRightSpin: A.ref("rear", "rightSpin"),
      },
      bands: {
        frontLeftRail: A.ref("front", "leftRoad"),
        frontRightRail: A.ref("front", "rightRoad"),
        rearLeftRail: A.ref("rear", "leftRoad"),
        rearRightRail: A.ref("rear", "rightRoad"),
      },
    });
  };

  const frontDoor = declareSlidePanelPart({
    openingWidth: 1.3,
    openingHeight: 2.0,
    travel: 0.65,
    material,
  });
  const rearDoor = declareSlidePanelPart({
    openingWidth: 1.3,
    openingHeight: 2.0,
    travel: 0.65,
    material,
  });

  return A.assemble({
    base: "body",
    uses: {
      body: A.use(carBody),
      frontTruck: A.use(bogie()),
      rearTruck: A.use(bogie()),
      frontDoor: A.use(frontDoor),
      rearDoor: A.use(rearDoor),
    },
    joins: {
      frontTruck: A.hinge(A.ref("body", "frontBogiePivot"), A.ref("frontTruck", "pivot"), [-12, 12]),
      rearTruck: A.hinge(A.ref("body", "rearBogiePivot"), A.ref("rearTruck", "pivot"), [-12, 12]),
      frontDoorJoin: A.fixed(A.ref("body", "frontDoorMount"), A.ref("frontDoor", "mount")),
      rearDoorJoin: A.fixed(A.ref("body", "rearDoorMount"), A.ref("rearDoor", "mount")),
    },
    ports: {
      base: A.ref("body", "base"),
      top: A.ref("body", "base"),
    },
    controls: {
      frontTruck: { joint: "frontTruck" },
      rearTruck: { joint: "rearTruck" },
      frontDoor: A.ref("frontDoor", "open"),
      rearDoor: A.ref("rearDoor", "open"),
      frontTruckFrontAxle: A.ref("frontTruck", "frontLeftSpin"),
      frontTruckRearAxle: A.ref("frontTruck", "rearLeftSpin"),
      rearTruckFrontAxle: A.ref("rearTruck", "frontLeftSpin"),
      rearTruckRearAxle: A.ref("rearTruck", "rearLeftSpin"),
      stopButton: { channel: "stopButton" },
    },
    sites: {
      aisle: A.ref("body", "aisle"),
      seat: A.ref("body", "seat"),
      grabRail: A.ref("body", "grabRail"),
      overheadRail: A.ref("body", "overheadRail"),
      threshold: A.ref("body", "threshold"),
    },
    bands: {
      frontLeftRail: A.ref("frontTruck", "frontLeftRail"),
      frontRightRail: A.ref("frontTruck", "frontRightRail"),
      rearLeftRail: A.ref("rearTruck", "rearLeftRail"),
      rearRightRail: A.ref("rearTruck", "rearRightRail"),
    },
    rig: {
      channels: [
        { id: "stopButton", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
      ],
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
