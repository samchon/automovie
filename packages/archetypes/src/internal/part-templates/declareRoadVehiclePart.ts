import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareHelmPart } from "./declareHelmPart";
import { declarePairedAxlePart } from "./declarePairedAxlePart";
import { declarePanelLeafPart } from "./declarePanelLeafPart";
import { declareSpokedRingPart } from "./declareSpokedRingPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a four-wheeled road vehicle (car classes or transit bus) composing
 * replaceable front/rear paired axles, bounded steering wheel, doors and cabin seats.
 */
export function declareRoadVehiclePart(params: {
  readonly kind: "sedan" | "hatchback" | "van" | "pickup" | "bus" | "own";
  readonly drive?: "left" | "right";
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly wheelbase?: Measure;
  readonly track?: Measure;
  readonly steerRange?: readonly [Measure, Measure];
  readonly engine?: boolean;
  readonly fareReader?: boolean;
  readonly material?: string;
  readonly frontAxle?: IAutoMoviePart | IAutoMoviePartUse;
  readonly rearAxle?: IAutoMoviePart | IAutoMoviePartUse;
  readonly steeringWheel?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const isBus: boolean = params.kind === "bus";
  const drive: "left" | "right" = params.drive ?? "left";
  const length: Measure = params.length ?? (isBus ? 11.8 : 4.6);
  const width: Measure = params.width ?? (isBus ? 2.55 : 1.82);
  const height: Measure = params.height ?? (isBus ? 3.1 : 1.46);
  const wheelbase: Measure = params.wheelbase ?? (isBus ? 6.0 : 2.75);
  const track: Measure = params.track ?? (isBus ? 2.1 : 1.56);
  const steerRange = params.steerRange ?? ([-34, 34] as const);
  const material: string = params.material ?? "steel";

  const halfWheelbase: Measure = scaled(0.5, wheelbase);
  const negHalfWheelbase: Measure = scaled(-0.5, wheelbase);
  const halfWidth: Measure = scaled(0.5, width);
  const negHalfWidth: Measure = scaled(-0.5, width);
  const negHalfHeight: Measure = scaled(-0.5, height);
  const driverSign: number = drive === "left" ? 1 : -1;

  const chassis: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: isBus ? 9800 : 1280 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      frontAxleMount: partPort([0, negHalfHeight, halfWheelbase], "support"),
      rearAxleMount: partPort([0, negHalfHeight, negHalfWheelbase], "support"),
      helmMount: partPort(
        [scaled(0.22 * driverSign, width), scaled(-0.1, height), scaled(0.2, length)],
        "support",
      ),
      driverDoorMount: partPort(
        [driverSign > 0 ? halfWidth : negHalfWidth, 0, scaled(0.18, length)],
        "support",
        driverSign > 0 ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y,
      ),
      passengerDoorMount: partPort(
        [driverSign > 0 ? negHalfWidth : halfWidth, 0, scaled(0.18, length)],
        "support",
        driverSign > 0 ? PART_FRAMES.Y_TO_NEG_Y : PART_FRAMES.IDENTITY,
      ),
      bonnetMount: partPort(
        [0, scaled(0.12, height), scaled(0.22, length)],
        "support",
        PART_FRAMES.Y_TO_POS_X,
      ),
      rearLidMount: partPort(
        [0, scaled(0.12, height), scaled(-0.46, length)],
        "support",
        PART_FRAMES.Y_TO_POS_X,
      ),
      engineBay: partPort([0, 0, scaled(0.36, length)], "support"),
    },
    sites: {
      driverSeat: {
        frame: partFrame([scaled(0.22 * driverSign, width), scaled(-0.22, height), 0]),
        surface: { type: "rectangle", width: 0.52, depth: 0.5 },
        material: "fabric",
      },
      passengerSeat: {
        frame: partFrame([scaled(-0.22 * driverSign, width), scaled(-0.22, height), 0]),
        surface: { type: "rectangle", width: 0.52, depth: 0.5 },
        material: "fabric",
      },
      cargo: {
        frame: partFrame([0, scaled(-0.25, height), scaled(-0.34, length)]),
        surface: {
          type: "rectangle",
          width: scaled(0.75, width),
          depth: scaled(0.28, length),
        },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const frontAxleUse: IAutoMoviePartUse =
    params.frontAxle !== undefined
      ? asPartUse(params.frontAxle)
      : A.use(
          declarePairedAxlePart({
            track,
            carrierWidth: track,
            steerRange,
          }),
        );
  const rearAxleUse: IAutoMoviePartUse =
    params.rearAxle !== undefined
      ? asPartUse(params.rearAxle)
      : A.use(
          declarePairedAxlePart({
            track,
            carrierWidth: track,
          }),
        );
  const steeringUse: IAutoMoviePartUse =
    params.steeringWheel !== undefined
      ? asPartUse(params.steeringWheel)
      : A.use(
          declareHelmPart({
            columnHeight: 0.32,
            columnRadius: 0.025,
            range: [-540, 540],
            wheel: declareSpokedRingPart({
              outerRadius: 0.185,
              innerRadius: 0.165,
              thickness: 0.028,
              spokes: 4,
              material: "leather",
            }),
          }),
        );

  const driverDoorLeaf = declarePanelLeafPart({
    width: 1.05,
    height: scaled(0.65, height),
    thickness: 0.08,
    hingeSide: drive,
    material,
  });
  const passengerDoorLeaf = declarePanelLeafPart({
    width: 1.05,
    height: scaled(0.65, height),
    thickness: 0.08,
    hingeSide: drive === "left" ? "right" : "left",
    material,
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    chassis: A.use(chassis),
    frontAxle: frontAxleUse,
    rearAxle: rearAxleUse,
    steering: steeringUse,
    driverDoor: A.use(driverDoorLeaf),
    passengerDoor: A.use(passengerDoorLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    frontAxleJoin: A.fixed(A.ref("chassis", "frontAxleMount"), A.ref("frontAxle", "base")),
    rearAxleJoin: A.fixed(A.ref("chassis", "rearAxleMount"), A.ref("rearAxle", "base")),
    steeringJoin: A.fixed(A.ref("chassis", "helmMount"), A.ref("steering", "base")),
    driverDoor: A.hinge(A.ref("chassis", "driverDoorMount"), A.ref("driverDoor", "hinge"), [0, 70]),
    passengerDoor: A.hinge(
      A.ref("chassis", "passengerDoorMount"),
      A.ref("passengerDoor", "hinge"),
      [0, 70],
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    wheel: A.ref("steering", "steer"),
    frontLeftSpin: A.ref("frontAxle", "leftSpin"),
    frontRightSpin: A.ref("frontAxle", "rightSpin"),
    frontLeftSteer: A.ref("frontAxle", "leftSteer"),
    frontRightSteer: A.ref("frontAxle", "rightSteer"),
    rearLeftSpin: A.ref("rearAxle", "leftSpin"),
    rearRightSpin: A.ref("rearAxle", "rightSpin"),
    driverDoor: { joint: "driverDoor" },
    passengerDoor: { joint: "passengerDoor" },
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    driverSeat: A.ref("chassis", "driverSeat"),
    passengerSeat: A.ref("chassis", "passengerSeat"),
    cargo: A.ref("chassis", "cargo"),
    steeringGrip: A.ref("steering", "grip"),
    driverDoorGrip: A.ref("driverDoor", "push"),
    passengerDoorGrip: A.ref("passengerDoor", "push"),
  };

  if (params.engine !== false && !isBus) {
    const engineBlock: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.65, height: 0.55, depth: 0.65 },
        material: "aluminum",
        weight: { type: "measured", kg: 145 },
      },
      ports: { base: partPort([0, -0.275, 0], "base") },
    });
    uses["engine"] = A.use(engineBlock);
    joins["engineJoin"] = A.fixed(A.ref("chassis", "engineBay"), A.ref("engine", "base"));
  }

  if (isBus && params.fareReader) {
    const reader: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.16, height: 0.24, depth: 0.14 },
        material: "plastic",
        weight: { type: "measured", kg: 3.5 },
      },
      ports: { base: partPort([0, -0.12, 0], "base") },
      sites: {
        fareFace: {
          frame: partFrame([0, 0.12, 0]),
          surface: { type: "rectangle", width: 0.14, depth: 0.12 },
          material: "plastic",
        },
      },
    });
    uses["fareReader"] = A.use(reader);
    joins["fareReaderJoin"] = A.fixed(
      A.ref("chassis", "passengerDoorMount"),
      A.ref("fareReader", "base"),
    );
    sites["fareReader"] = A.ref("fareReader", "fareFace");
  }

  return A.assemble({
    base: "chassis",
    uses,
    joins,
    ports: { base: A.ref("chassis", "base") },
    controls,
    sites,
    bands: {
      frontLeftRoad: A.ref("frontAxle", "leftRoad"),
      frontRightRoad: A.ref("frontAxle", "rightRoad"),
      rearLeftRoad: A.ref("rearAxle", "leftRoad"),
      rearRightRoad: A.ref("rearAxle", "rightRoad"),
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
