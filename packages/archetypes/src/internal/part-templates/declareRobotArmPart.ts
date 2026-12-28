import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a 5-axis serial industrial robot arm with parallel-jaw gripper fingers.
 */
export function declareRobotArmPart(params: {
  readonly baseHeight?: Measure;
  readonly upperArm?: Measure;
  readonly forearm?: Measure;
  readonly fingerStroke?: Measure;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const baseHeight: Measure = params.baseHeight ?? 0.28;
  const upperArm: Measure = params.upperArm ?? 0.45;
  const forearm: Measure = params.forearm ?? 0.38;
  const fingerStroke: Measure = params.fingerStroke ?? 0.04;
  const material: string = params.material ?? "aluminum";

  const pedestal: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: 0.12, inner: 0 },
          { y: baseHeight, outer: 0.1, inner: 0 },
        ],
      },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: 12 },
    },
    ports: {
      base: partPort([0, 0, 0], "base"),
      waistMount: partPort([0, baseHeight, 0], "support"),
    },
    sites: {
      rest: {
        frame: partFrame([0, 0, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "round", radius: 0.12 },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const turret = A.frame({
    waist: partPort([0, 0, 0], "base"),
    shoulder: partPort([0, 0.08, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });

  const upper: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.09, height: upperArm, depth: 0.09 },
      material,
      weight: { type: "measured", kg: 5 },
    },
    ports: {
      shoulder: partPort([0, scaled(-0.5, upperArm), 0], "base", PART_FRAMES.Y_TO_POS_X),
      elbow: partPort([0, scaled(0.5, upperArm), 0], "support", PART_FRAMES.Y_TO_POS_X),
    },
  });

  const lower: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.075, height: forearm, depth: 0.075 },
      material,
      weight: { type: "measured", kg: 3.5 },
    },
    ports: {
      elbow: partPort([0, scaled(-0.5, forearm), 0], "base", PART_FRAMES.Y_TO_POS_X),
      wrist: partPort([0, scaled(0.5, forearm), 0], "support", PART_FRAMES.Y_TO_POS_X),
    },
  });

  const wristBlock: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.07, height: 0.09, depth: 0.07 },
      material,
      weight: { type: "measured", kg: 1.2 },
    },
    ports: {
      wrist: partPort([0, -0.045, 0], "base", PART_FRAMES.Y_TO_POS_X),
      roll: partPort([0, 0.045, 0], "support"),
    },
  });

  const palm: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.1, height: 0.04, depth: 0.05 },
      material: "steel",
      weight: { type: "measured", kg: 0.6 },
    },
    ports: {
      roll: partPort([0, -0.02, 0], "base"),
      leftGuide: partPort([0.02, 0.02, 0], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
      rightGuide: partPort([-0.02, 0.02, 0], "support", PART_FRAMES.Y_TO_NEG_X_ROLL),
      tip: partPort([0, 0.09, 0], "support"),
    },
    sites: {
      tip: {
        frame: partFrame([0, 0.09, 0]),
        surface: { type: "point" },
        material: "steel",
      },
    },
  });

  const finger = (side: "left" | "right"): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: 0.015, height: 0.07, depth: 0.025 },
        material: "steel",
        weight: { type: "measured", kg: 0.15 },
      },
      ports: {
        rail: partPort(
          [0, -0.035, 0],
          "base",
          side === "left" ? PART_FRAMES.Y_TO_POS_X_ROLL : PART_FRAMES.Y_TO_NEG_X_ROLL,
        ),
      },
    });

  return A.assemble({
    base: "pedestal",
    uses: {
      pedestal: A.use(pedestal),
      turret: A.use(turret),
      upper: A.use(upper),
      lower: A.use(lower),
      wristBlock: A.use(wristBlock),
      palm: A.use(palm),
      leftFinger: A.use(finger("left")),
      rightFinger: A.use(finger("right")),
    },
    joins: {
      waist: A.hinge(A.ref("pedestal", "waistMount"), A.ref("turret", "waist"), [-180, 180]),
      shoulder: A.hinge(A.ref("turret", "shoulder"), A.ref("upper", "shoulder"), [-110, 110]),
      elbow: A.hinge(A.ref("upper", "elbow"), A.ref("lower", "elbow"), [-135, 135]),
      wrist: A.hinge(A.ref("lower", "wrist"), A.ref("wristBlock", "wrist"), [-120, 120]),
      roll: A.hinge(A.ref("wristBlock", "roll"), A.ref("palm", "roll"), [-180, 180]),
      leftFinger: A.slide(A.ref("palm", "leftGuide"), A.ref("leftFinger", "rail"), [0, fingerStroke]),
      rightFinger: A.slide(A.ref("palm", "rightGuide"), A.ref("rightFinger", "rail"), [0, fingerStroke]),
    },
    ports: {
      base: A.ref("pedestal", "base"),
      tip: A.ref("palm", "tip"),
    },
    controls: {
      waist: { joint: "waist" },
      shoulder: { joint: "shoulder" },
      elbow: { joint: "elbow" },
      wrist: { joint: "wrist" },
      roll: { joint: "roll" },
      leftFinger: { joint: "leftFinger" },
      rightFinger: { joint: "rightFinger" },
    },
    sites: {
      rest: A.ref("pedestal", "rest"),
      tip: A.ref("palm", "tip"),
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
