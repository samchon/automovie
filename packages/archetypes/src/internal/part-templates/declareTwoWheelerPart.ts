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
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareTyrePart } from "./declareTyrePart";
import { declareWheelModulePart } from "./declareWheelModulePart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare an inline two-wheeled vehicle (bicycle, motorcycle, or scooter) with
 * steerable front wheel, rolling bands, seat, handlebar grips and optional pedals.
 */
export function declareTwoWheelerPart(params: {
  readonly kind: "bicycle" | "motorcycle" | "scooter";
  readonly wheelbase?: Measure;
  readonly wheelRadius?: Measure;
  readonly tyreWidth?: Measure;
  readonly seatHeight?: Measure;
  readonly handlebarWidth?: Measure;
  readonly steeringLimit?: Measure;
  readonly feet?: "pegs" | "board";
  readonly material?: string;
  readonly frontWheel?: IAutoMoviePart | IAutoMoviePartUse;
  readonly rearWheel?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  const isCycle: boolean = params.kind === "bicycle";
  const wheelbase: Measure = params.wheelbase ?? (isCycle ? 1.04 : 1.42);
  const wheelRadius: Measure = params.wheelRadius ?? (isCycle ? 0.34 : 0.31);
  const tyreWidth: Measure = params.tyreWidth ?? (isCycle ? 0.032 : 0.13);
  const seatHeight: Measure = params.seatHeight ?? (isCycle ? 0.92 : 0.79);
  const handlebarWidth: Measure = params.handlebarWidth ?? (isCycle ? 0.62 : 0.78);
  const steeringLimit: Measure = params.steeringLimit ?? 42;
  const material: string = params.material ?? "aluminum";
  const halfWheelbase: Measure = scaled(0.5, wheelbase);
  const negHalfWheelbase: Measure = scaled(-0.5, wheelbase);
  const halfBar: Measure = scaled(0.5, handlebarWidth);
  const shoulder: Measure = scaled(0.15, tyreWidth);

  const frameLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: params.feet === "board" ? 0.36 : 0.14,
        height: scaled(0.55, seatHeight),
        depth: wheelbase,
      },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: isCycle ? 6 : 120 },
    },
    ports: {
      base: partPort([0, 0, 0], "base"),
      headTube: partPort([0, seatHeight, halfWheelbase], "support"),
      rearAxle: partPort(
        [0, wheelRadius, negHalfWheelbase],
        "support",
        PART_FRAMES.Y_TO_POS_X,
      ),
      crankPivot: partPort([0, wheelRadius, 0], "support", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      seat: {
        frame: partFrame([0, seatHeight, scaled(-0.15, wheelbase)]),
        surface: {
          type: "rectangle",
          width: isCycle ? 0.16 : 0.32,
          depth: isCycle ? 0.27 : 0.52,
        },
        material: "leather",
      },
      ...(params.feet === "board"
        ? {
            footboard: {
              frame: partFrame([0, scaled(0.28, seatHeight), scaled(0.12, wheelbase)]),
              surface: { type: "rectangle", width: 0.36, depth: 0.42 },
              material: "rubber",
            },
          }
        : {}),
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const forkLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "box",
        width: handlebarWidth,
        height: 0.04,
        depth: 0.06,
      },
      material,
      weight: { type: "measured", kg: isCycle ? 1.4 : 9 },
    },
    ports: {
      steerer: partPort([0, 0, 0], "base"),
      frontAxle: partPort(
        [0, difference(wheelRadius, seatHeight), 0],
        "support",
        PART_FRAMES.Y_TO_POS_X,
      ),
    },
    sites: {
      leftGrip: {
        frame: partFrame([halfBar, 0, 0], PART_FRAMES.Y_TO_POS_X),
        surface: { type: "round", radius: 0.016, thickness: 0.13 },
        material: "rubber",
      },
      rightGrip: {
        frame: partFrame([scaled(-1, halfBar), 0, 0], PART_FRAMES.Y_TO_NEG_X),
        surface: { type: "round", radius: 0.016, thickness: 0.13 },
        material: "rubber",
      },
    },
  });

  const defaultWheel = (): IAutoMoviePartAssembly =>
    declareWheelModulePart({
      wheel: declareTyrePart({
        radius: wheelRadius,
        width: tyreWidth,
        boreRadius: 0.012,
        material: "rubber",
        weight: { type: "measured", kg: isCycle ? 1.5 : 14 },
      }),
      band: {
        radius: wheelRadius,
        interval: [shoulder, difference(tyreWidth, shoulder)],
        material: "rubber",
      },
    });

  const uses: Record<string, IAutoMoviePartUse> = {
    frame: A.use(frameLeaf),
    fork: A.use(forkLeaf),
    frontWheel:
      params.frontWheel !== undefined
        ? asPartUse(params.frontWheel)
        : A.use(defaultWheel()),
    rearWheel:
      params.rearWheel !== undefined
        ? asPartUse(params.rearWheel)
        : A.use(defaultWheel()),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    steering: A.hinge(
      A.ref("frame", "headTube"),
      A.ref("fork", "steerer"),
      [scaled(-1, steeringLimit), steeringLimit],
    ),
    frontMount: A.fixed(
      A.ref("fork", "frontAxle"),
      A.ref("frontWheel", "base"),
    ),
    rearMount: A.fixed(
      A.ref("frame", "rearAxle"),
      A.ref("rearWheel", "base"),
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    steering: { joint: "steering" },
    frontSpin: A.ref("frontWheel", "spin"),
    rearSpin: A.ref("rearWheel", "spin"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    seat: A.ref("frame", "seat"),
    leftGrip: A.ref("fork", "leftGrip"),
    rightGrip: A.ref("fork", "rightGrip"),
    ...(params.feet === "board"
      ? { footboard: A.ref("frame", "footboard") }
      : {}),
  };

  if (isCycle) {
    const crankArm: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width: 0.16, height: 0.34, depth: 0.04 },
        material: "steel",
        weight: { type: "measured", kg: 0.9 },
      },
      ports: {
        axis: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X),
        leftPin: partPort([0.08, 0.17, 0], "support", PART_FRAMES.Y_TO_POS_X),
        rightPin: partPort([-0.08, -0.17, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    });
    const pedalLeaf = (side: "left" | "right"): IAutoMoviePartLeaf =>
      A.leaf({
        element: {
          shape: { type: "box", width: 0.09, height: 0.024, depth: 0.1 },
          material: "steel",
          weight: { type: "measured", kg: 0.25 },
        },
        ports: {
          spindle: partPort(
            [side === "left" ? -0.045 : 0.045, 0, 0],
            "base",
            PART_FRAMES.Y_TO_POS_X,
          ),
        },
        sites: {
          pedal: {
            frame: partFrame([0, 0.012, 0]),
            surface: { type: "rectangle", width: 0.09, depth: 0.1 },
            material: "rubber",
          },
        },
      });
    uses["crank"] = A.use(crankArm);
    uses["leftPedal"] = A.use(pedalLeaf("left"));
    uses["rightPedal"] = A.use(pedalLeaf("right"));
    joins["crank"] = A.hinge(A.ref("frame", "crankPivot"), A.ref("crank", "axis"), "endless");
    joins["leftSpindle"] = A.hinge(A.ref("crank", "leftPin"), A.ref("leftPedal", "spindle"), "endless");
    joins["rightSpindle"] = A.hinge(A.ref("crank", "rightPin"), A.ref("rightPedal", "spindle"), "endless");
    controls["crank"] = { joint: "crank" };
    controls["leftSpindle"] = { joint: "leftSpindle" };
    controls["rightSpindle"] = { joint: "rightSpindle" };
    sites["leftPedal"] = A.ref("leftPedal", "pedal");
    sites["rightPedal"] = A.ref("rightPedal", "pedal");
  }

  return A.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: A.ref("frame", "base") },
    controls,
    sites,
    bands: {
      frontRoad: A.ref("frontWheel", "road"),
      rearRoad: A.ref("rearWheel", "road"),
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
