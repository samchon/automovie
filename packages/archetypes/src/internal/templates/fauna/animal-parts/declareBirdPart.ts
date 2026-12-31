import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
} from "@automovie/interface";

import type { AutoMovieArchetypeBird } from "../../../../templates/animals/AutoMovieArchetypeBird";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { BIRD_COLORS } from "../bird-geometry/BIRD_COLORS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeOutline } from "../../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { declareBirdBuildPart } from "./declareBirdBuildPart";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative bird assembly with trunk, neck/head/bill, tail, articulated
 * two-segment wings (`Shoulder`/`Wrist`), articulated legs (`Knee`/`Hock`/`Foot`),
 * and sagittal mirror symmetry.
 */
export function declareBirdPart(
  input: AutoMovieArchetypeBird.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.build !== undefined) {
    return declareBirdBuildPart({ ...input, build: input.build });
  }
  const length = input.length ?? 0.33;
  const span = input.span ?? 0.65;
  const massKg = input.massKg ?? 0.35;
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

  const hip = scaled(-0.7, trunkR);
  const ground = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, legHeight, 0], "support", PART_FRAMES.IDENTITY),
  });

  const trunkBlock = AutoMovieArchetypeBlock.part({
    width: scaled(2, trunkR),
    height: scaled(2, trunkR),
    depth: trunkLen,
    matter: {
      material,
      color: BIRD_COLORS.plumage,
      weight: { type: "allocated", share: 0.56 },
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });
  const trunk = {
    ...trunkBlock,
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      neckRoot: partPort([0, trunkR, scaled(0.45, trunkLen)], "support", PART_FRAMES.IDENTITY),
      tailRoot: partPort([0, 0, scaled(-0.5, trunkLen)], "support", PART_FRAMES.Y_TO_NEG_Z),
      leftShoulder: partPort([trunkR, scaled(0.3, trunkR), scaled(0.15, trunkLen)], "support", PART_FRAMES.Y_TO_POS_Z),
      rightShoulder: partPort([scaled(-1, trunkR), scaled(0.3, trunkR), scaled(0.15, trunkLen)], "support", PART_FRAMES.Y_TO_NEG_Z),
      leftLegRoot: partPort([scaled(0.45, trunkR), hip, 0], "support", PART_FRAMES.IDENTITY),
      rightLegRoot: partPort([scaled(-0.45, trunkR), hip, 0], "support", PART_FRAMES.IDENTITY),
    },
  };

  const headBall = AutoMovieArchetypeTurned.ball({
    radius: scaled(0.09, length),
    matter: {
      material,
      color: BIRD_COLORS.hood,
      weight: { type: "allocated", share: 0.08 },
    },
  });
  const head = {
    ...headBall,
    ports: {
      base: partPort([0, scaled(-0.09, length), 0], "base", PART_FRAMES.IDENTITY),
      billRoot: partPort([0, 0, scaled(0.08, length)], "support", PART_FRAMES.Y_TO_POS_Z),
    },
  };

  const billTurned = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: 0, radius: scaled(0.03, length) },
      { y: scaled(0.09, length), radius: scaled(0.008, length) },
    ],
    matter: {
      material: "keratin",
      color: BIRD_COLORS.bill,
      weight: { type: "allocated", share: 0.02 },
    },
  });
  const bill = {
    ...billTurned,
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      tip: partPort([0, scaled(0.09, length), 0], "support", PART_FRAMES.IDENTITY),
    },
  };

  const tailPlate = AutoMovieArchetypePlate.part({
    outline: AutoMovieArchetypeOutline.rectangle({ width: scaled(0.24, length), height: scaled(0.32, length) }),
    thickness: wingThick,
    matter: {
      material,
      color: BIRD_COLORS.primaries,
      weight: { type: "allocated", share: 0.06 },
    },
    drawing: APPARATUS_DRESSES.sheetZ,
  });
  const tail = {
    ...tailPlate,
    ports: {
      base: partPort([0, scaled(-0.16, length), 0], "base", PART_FRAMES.IDENTITY),
    },
  };

  const makeWing = (side: "left" | "right"): IAutoMoviePartAssembly => {
    const dir: number = side === "left" ? 1 : -1;
    const shoulder = dir === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z;
    const wrist = dir === 1 ? PART_FRAMES.IDENTITY : PART_FRAMES.Y_TO_NEG_Y;
    const armPlate = AutoMovieArchetypePlate.part({
      outline: AutoMovieArchetypeOutline.rectangle({ width: armSpan, height: wingThick }),
      thickness: wingChord,
      matter: {
        material,
        color: BIRD_COLORS.plumage,
        weight: { type: "allocated", share: 0.06 },
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });
    const arm = {
      ...armPlate,
      ports: {
        root: partPort([scaled(-0.5, scaled(dir, armSpan)), 0, 0], "base", shoulder),
        wrist: partPort([scaled(0.5, scaled(dir, armSpan)), 0, 0], "support", wrist),
      },
    };
    const handPlate = AutoMovieArchetypePlate.part({
      outline: AutoMovieArchetypeOutline.rectangle({ width: handSpan, height: wingThick }),
      thickness: scaled(0.85, wingChord),
      matter: {
        material,
        color: BIRD_COLORS.primaries,
        weight: { type: "allocated", share: 0.04 },
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });
    const hand = {
      ...handPlate,
      ports: {
        root: partPort([scaled(-0.5, scaled(dir, handSpan)), 0, 0], "base", wrist),
        tip: partPort([scaled(0.5, scaled(dir, handSpan)), 0, 0], "support", PART_FRAMES.IDENTITY),
      },
    };
    const wristJoint: string = `${side}Wrist`;
    return AutoMovieArchetypePart.assemble({
      base: "arm",
      uses: { arm: AutoMovieArchetypePart.use(arm), hand: AutoMovieArchetypePart.use(hand) },
      joins: {
        [wristJoint]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("arm", "wrist"), AutoMovieArchetypePart.ref("hand", "root"), [0, tuck]),
      },
      ports: { base: AutoMovieArchetypePart.ref("arm", "root"), tip: AutoMovieArchetypePart.ref("hand", "tip") },
      controls: { [wristJoint]: { joint: wristJoint } },
    });
  };

  const makeLeg = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      height: sum(legHeight, hip),
      material: "keratin",
      color: BIRD_COLORS.legs,
      footMaterial: "keratin",
      bones: [
        {
          key: "tibia", jointName: `${side}Knee`, length: scaled(0.14, length),
          drop: scaled(0.1, length), toward: "back",
          radius: scaled(0.018, length), range: [-45, 45], share: 0.018,
        },
        {
          key: "tarsus", jointName: `${side}Hock`, length: scaled(0.12, length),
          drop: scaled(0.095, length), toward: "front",
          radius: scaled(0.014, length), range: [-90, 20], share: 0.012,
        },
        {
          key: "toes", jointName: `${side}Foot`, length: scaled(0.08, length),
          drop: "ground", toward: "front",
          radius: scaled(0.012, length), range: [-45, 45], share: 0.01,
        },
      ],
    });

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    trunkMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ground", "bodyOrigin"), AutoMovieArchetypePart.ref("trunk", "center")),
    headMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "neckRoot"), AutoMovieArchetypePart.ref("head", "base")),
    billMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("head", "billRoot"), AutoMovieArchetypePart.ref("bill", "base")),
    tailMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "tailRoot"), AutoMovieArchetypePart.ref("tail", "base")),
    leftShoulder: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("trunk", "leftShoulder"), AutoMovieArchetypePart.ref("leftWing", "base"), [negStroke, stroke]),
    rightShoulder: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("trunk", "rightShoulder"), AutoMovieArchetypePart.ref("rightWing", "base"), [negStroke, stroke]),
    leftLegMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "leftLegRoot"), AutoMovieArchetypePart.ref("leftLeg", "base")),
    rightLegMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "rightLegRoot"), AutoMovieArchetypePart.ref("rightLeg", "base")),
  };

  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses: {
      ground: AutoMovieArchetypePart.use(ground),
      trunk: AutoMovieArchetypePart.use(trunk),
      head: AutoMovieArchetypePart.use(head),
      bill: AutoMovieArchetypePart.use(bill),
      tail: AutoMovieArchetypePart.use(tail),
      leftWing: AutoMovieArchetypePart.use(makeWing("left")),
      rightWing: AutoMovieArchetypePart.use(makeWing("right")),
      leftLeg: AutoMovieArchetypePart.use(makeLeg("left")),
      rightLeg: AutoMovieArchetypePart.use(makeLeg("right")),
    },
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("ground", "base"),
      leftFoot: AutoMovieArchetypePart.ref("leftLeg", "tip"),
      rightFoot: AutoMovieArchetypePart.ref("rightLeg", "tip"),
      billTip: AutoMovieArchetypePart.ref("bill", "tip"),
      leftWingTip: AutoMovieArchetypePart.ref("leftWing", "tip"),
      rightWingTip: AutoMovieArchetypePart.ref("rightWing", "tip"),
    },
    controls: {
      leftShoulder: { joint: "leftShoulder" },
      rightShoulder: { joint: "rightShoulder" },
      leftWrist: AutoMovieArchetypePart.ref("leftWing", "leftWrist"),
      rightWrist: AutoMovieArchetypePart.ref("rightWing", "rightWrist"),
      leftKnee: AutoMovieArchetypePart.ref("leftLeg", "leftKnee"),
      leftHock: AutoMovieArchetypePart.ref("leftLeg", "leftHock"),
      leftFoot: AutoMovieArchetypePart.ref("leftLeg", "leftFoot"),
      rightKnee: AutoMovieArchetypePart.ref("rightLeg", "rightKnee"),
      rightHock: AutoMovieArchetypePart.ref("rightLeg", "rightHock"),
      rightFoot: AutoMovieArchetypePart.ref("rightLeg", "rightFoot"),
    },
    sites: {
      leftFoot: AutoMovieArchetypePart.ref("leftLeg", "foot"),
      rightFoot: AutoMovieArchetypePart.ref("rightLeg", "foot"),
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
