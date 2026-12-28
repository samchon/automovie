import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { BIRD_COLORS } from "../bird-geometry/BIRD_COLORS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative bird assembly with trunk, neck/head/bill, tail, articulated
 * two-segment wings (`Shoulder`/`Wrist`), articulated legs (`Knee`/`Hock`/`Foot`),
 * and sagittal mirror symmetry.
 */
export function declareBirdPart(input: {
  readonly length?: PartMeasure;
  readonly span?: PartMeasure;
  readonly massKg?: number;
  readonly stroke?: PartMeasure;
  readonly tuck?: PartMeasure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.33;
  const span = input.span ?? 0.65;
  const massKg: number = input.massKg ?? 0.35;
  const stroke = input.stroke ?? 65;
  const tuck = input.tuck ?? 135;
  const material: string = input.material ?? "feather";

  const trunkR = scaled(0.14, length);
  const trunkLen = scaled(0.42, length);
  const legHeight = scaled(0.32, length);
  const armSpan = scaled(0.22, span);
  const handSpan = scaled(0.24, span);
  const wingChord = scaled(0.16, span);
  const wingThick = scaled(0.025, length);
  const negStroke = scaled(-1, stroke);

  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, legHeight, 0], "support", PART_FRAMES.IDENTITY),
  });

  const trunk = A.leaf({
    element: {
      shape: { type: "box", width: scaled(2, trunkR), height: scaled(2, trunkR), depth: trunkLen },
      material,
      color: BIRD_COLORS.plumage,
      weight: { type: "allocated", share: 0.56 },
    },
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      neckRoot: partPort([0, trunkR, scaled(0.45, trunkLen)], "support", PART_FRAMES.IDENTITY),
      tailRoot: partPort([0, 0, scaled(-0.5, trunkLen)], "support", PART_FRAMES.Y_TO_NEG_Z),
      leftShoulder: partPort([trunkR, scaled(0.3, trunkR), scaled(0.15, trunkLen)], "support", PART_FRAMES.Y_TO_POS_Z),
      rightShoulder: partPort([scaled(-1, trunkR), scaled(0.3, trunkR), scaled(0.15, trunkLen)], "support", PART_FRAMES.Y_TO_NEG_Z),
      leftLegRoot: partPort([scaled(0.45, trunkR), scaled(-0.7, trunkR), 0], "support", PART_FRAMES.IDENTITY),
      rightLegRoot: partPort([scaled(-0.45, trunkR), scaled(-0.7, trunkR), 0], "support", PART_FRAMES.IDENTITY),
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });

  const head = A.leaf({
    element: {
      shape: { type: "sphere", radius: scaled(0.09, length) },
      material,
      color: BIRD_COLORS.hood,
      weight: { type: "allocated", share: 0.08 },
    },
    ports: {
      base: partPort([0, scaled(-0.09, length), 0], "base", PART_FRAMES.IDENTITY),
      billRoot: partPort([0, 0, scaled(0.08, length)], "support", PART_FRAMES.Y_TO_POS_Z),
    },
  });

  const bill = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: scaled(0.03, length), inner: 0 },
          { y: scaled(0.09, length), outer: scaled(0.008, length), inner: 0 },
        ],
      },
      material: "keratin",
      color: BIRD_COLORS.bill,
      weight: { type: "allocated", share: 0.02 },
    },
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      tip: partPort([0, scaled(0.09, length), 0], "support", PART_FRAMES.IDENTITY),
    },
  });

  const tail = A.leaf({
    element: {
      shape: { type: "box", width: scaled(0.24, length), height: scaled(0.32, length), depth: wingThick },
      material,
      color: BIRD_COLORS.primaries,
      weight: { type: "allocated", share: 0.06 },
    },
    ports: {
      base: partPort([0, scaled(-0.16, length), 0], "base", PART_FRAMES.IDENTITY),
    },
    drawing: APPARATUS_DRESSES.sheetZ,
  });

  const makeWing = (side: "left" | "right"): IAutoMoviePartAssembly => {
    const dir: number = side === "left" ? 1 : -1;
    const shoulder = dir === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z;
    const wrist = dir === 1 ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y;
    const arm = A.leaf({
      element: {
        shape: { type: "box", width: armSpan, height: wingThick, depth: wingChord },
        material,
        color: BIRD_COLORS.plumage,
        weight: { type: "allocated", share: 0.06 },
      },
      ports: {
        root: partPort([scaled(-0.5 * dir, armSpan), 0, 0], "base", shoulder),
        wrist: partPort([scaled(0.5 * dir, armSpan), 0, 0], "support", wrist),
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });
    const hand = A.leaf({
      element: {
        shape: { type: "box", width: handSpan, height: wingThick, depth: scaled(0.85, wingChord) },
        material,
        color: BIRD_COLORS.primaries,
        weight: { type: "allocated", share: 0.04 },
      },
      ports: {
        root: partPort([scaled(-0.5 * dir, handSpan), 0, 0], "base", wrist),
        tip: partPort([scaled(0.5 * dir, handSpan), 0, 0], "support", PART_FRAMES.IDENTITY),
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });
    const wristJoint: string = `${side}Wrist`;
    return A.assemble({
      base: "arm",
      uses: { arm: A.use(arm), hand: A.use(hand) },
      joins: {
        [wristJoint]: A.hinge(A.ref("arm", "wrist"), A.ref("hand", "root"), [0, tuck]),
      },
      ports: { base: A.ref("arm", "root"), tip: A.ref("hand", "tip") },
      controls: { [wristJoint]: { joint: wristJoint } },
    });
  };

  const makeLeg = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      material: "keratin",
      color: BIRD_COLORS.legs,
      footMaterial: "keratin",
      bones: [
        {
          key: "tibia", jointName: `${side}Knee`, length: scaled(0.14, length),
          drop: 0.1 / 0.14, toward: "back",
          radius: scaled(0.018, length), range: [-45, 45], share: 0.018,
        },
        {
          key: "tarsus", jointName: `${side}Hock`, length: scaled(0.12, length),
          drop: 0.095 / 0.12, toward: "front",
          radius: scaled(0.014, length), range: [-90, 20], share: 0.012,
        },
        {
          key: "toes", jointName: `${side}Foot`, length: scaled(0.08, length),
          drop: 0.015 / 0.08, toward: "front",
          radius: scaled(0.012, length), range: [-45, 45], share: 0.01,
        },
      ],
    });

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    trunkMount: A.fixed(A.ref("ground", "bodyOrigin"), A.ref("trunk", "center")),
    headMount: A.fixed(A.ref("trunk", "neckRoot"), A.ref("head", "base")),
    billMount: A.fixed(A.ref("head", "billRoot"), A.ref("bill", "base")),
    tailMount: A.fixed(A.ref("trunk", "tailRoot"), A.ref("tail", "base")),
    leftShoulder: A.hinge(A.ref("trunk", "leftShoulder"), A.ref("leftWing", "base"), [negStroke, stroke]),
    rightShoulder: A.hinge(A.ref("trunk", "rightShoulder"), A.ref("rightWing", "base"), [negStroke, stroke]),
    leftLegMount: A.fixed(A.ref("trunk", "leftLegRoot"), A.ref("leftLeg", "base")),
    rightLegMount: A.fixed(A.ref("trunk", "rightLegRoot"), A.ref("rightLeg", "base")),
  };

  return A.assemble({
    base: "ground",
    uses: {
      ground: A.use(ground),
      trunk: A.use(trunk),
      head: A.use(head),
      bill: A.use(bill),
      tail: A.use(tail),
      leftWing: A.use(makeWing("left")),
      rightWing: A.use(makeWing("right")),
      leftLeg: A.use(makeLeg("left")),
      rightLeg: A.use(makeLeg("right")),
    },
    joins,
    ports: {
      base: A.ref("ground", "base"),
      leftFoot: A.ref("leftLeg", "tip"),
      rightFoot: A.ref("rightLeg", "tip"),
      billTip: A.ref("bill", "tip"),
      leftWingTip: A.ref("leftWing", "tip"),
      rightWingTip: A.ref("rightWing", "tip"),
    },
    controls: {
      leftShoulder: { joint: "leftShoulder" },
      rightShoulder: { joint: "rightShoulder" },
      leftWrist: A.ref("leftWing", "leftWrist"),
      rightWrist: A.ref("rightWing", "rightWrist"),
      leftKnee: A.ref("leftLeg", "leftKnee"),
      leftHock: A.ref("leftLeg", "leftHock"),
      leftFoot: A.ref("leftLeg", "leftFoot"),
      rightKnee: A.ref("rightLeg", "rightKnee"),
      rightHock: A.ref("rightLeg", "rightHock"),
      rightFoot: A.ref("rightLeg", "rightFoot"),
    },
    sites: {
      leftFoot: A.ref("leftLeg", "foot"),
      rightFoot: A.ref("rightLeg", "foot"),
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftShoulder", "rightShoulder"],
          ["leftWrist", "rightWrist"],
          ["leftKnee", "rightKnee"],
          ["leftHock", "rightHock"],
          ["leftFoot", "rightFoot"],
        ]),
      ],
    },
  });
}
