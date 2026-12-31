import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrab } from "../../../../templates/animals/AutoMovieArchetypeCrab";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { scaled } from "../authored-measures/scaled";
import { CRAB_BUILD } from "../crab-geometry/CRAB_BUILD";
import { CRAB_COLORS } from "../crab-geometry/CRAB_COLORS";
import { declareJointedBuildPart } from "../jointed-legs/declareJointedBuildPart";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { walkingLegPairs } from "./walkingLegPairs";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/** A shell on paired walking legs with a separate arm, palm and finger on each side. */
export function declareCrabPart(
  input: AutoMovieArchetypeCrab.IPartParams = {},
): IAutoMoviePartAssembly {
  const width = input.width ?? 0.08;
  const massKg = input.massKg ?? 0.15;
  const material: string = input.material ?? "chitin";

  if (input.build !== undefined) {
    return declareJointedBuildPart({
      build: { ...CRAB_BUILD, ...input.build },
      size: width,
      massKg,
      material,
      colors: { ...CRAB_COLORS, ...input.colors },
      ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
    });
  }

  const shellDepth = scaled(0.76, width);
  const shellHeight = scaled(0.32, width);
  const legLength = scaled(0.45, width);
  const legRadius = scaled(0.055, width);
  const clawLen = scaled(0.35, width);
  const clawRadius = scaled(0.1, width);
  const standHeight = scaled(0.36, width);

  const ground = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standHeight, 0], "support", PART_FRAMES.IDENTITY),
  });

  const shellPorts: Record<string, ReturnType<typeof partPort>> = {
    center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftClawRoot: partPort([scaled(0.4, width), 0, scaled(0.35, width)], "support", PART_FRAMES.Y_TO_POS_Z),
    rightClawRoot: partPort([scaled(-0.4, width), 0, scaled(0.35, width)], "support", PART_FRAMES.Y_TO_POS_Z),
  };

  const shellBlock = AutoMovieArchetypeBlock.part({
    width,
    height: shellHeight,
    depth: shellDepth,
    matter: {
      material,
      color: CRAB_COLORS.shell,
      weight: { type: "allocated", share: 0.55 },
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });
  const shell: IAutoMoviePartLeaf = {
    ...shellBlock,
    ports: shellPorts,
    sites: {
      top: {
        frame: { xyz: [0, scaled(0.5, shellHeight), 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width, depth: shellDepth },
        holds: {},
      },
    },
  };

  const makeWalkingLeg = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      height: standHeight,
      material,
      color: CRAB_COLORS.legs,
      bones: [
        {
          key: "upper",
          jointName: `${side}Leg{pair}Joint1`,
          length: legLength,
          drop: scaled(-0.06, width),
          toward: side,
          radius: legRadius,
          range: [-45, 45],
          share: 0.025,
        },
        {
          key: "lower",
          jointName: `${side}Leg{pair}Joint2`,
          length: legLength,
          drop: "ground",
          toward: side,
          radius: scaled(0.75, legRadius),
          range: [-85, 25],
          share: 0.02,
        },
      ],
    });

  const makeClaw = (side: "left" | "right"): IAutoMoviePartAssembly => {
    const armTurned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: clawRadius },
        { y: clawLen, radius: scaled(1.15, clawRadius) },
      ],
      matter: {
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.06 },
      },
    });
    const arm: IAutoMoviePartLeaf = {
      ...armTurned,
      ports: {
        root: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X),
        elbow: partPort([0, clawLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    };
    const width: PartMeasure = scaled(1.5, clawRadius);
    const depth: PartMeasure = scaled(1.2, clawRadius);
    const tip = partPort([0, scaled(0.5, clawLen), 0], "support");
    const palmBlock = AutoMovieArchetypeBlock.part({
      width,
      height: clawLen,
      depth,
      matter: {
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.05 },
      },
    });
    const palm: IAutoMoviePartLeaf = {
      ...palmBlock,
      ports: {
        base: partPort([0, scaled(-0.5, clawLen), 0], "base", PART_FRAMES.Y_TO_POS_X),
        tip,
        pin: partPort([0, scaled(0.2, clawLen), scaled(0.9, clawRadius)], "support", PART_FRAMES.Y_TO_POS_X),
      },
      sites: {
        tip: {
          frame: tip.frame,
          surface: { type: "rectangle", width, depth },
          holds: {},
        },
      },
    };
    const fingerBlock = AutoMovieArchetypeBlock.part({
      width: scaled(0.6, clawRadius),
      height: scaled(0.7, clawLen),
      depth: scaled(0.6, clawRadius),
      matter: {
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.02 },
      },
    });
    const finger: IAutoMoviePartLeaf = {
      ...fingerBlock,
      ports: {
        tip: partPort([0, scaled(0.35, clawLen), 0], "support"),
        base: partPort([0, scaled(-0.35, clawLen), 0], "base", PART_FRAMES.Y_TO_POS_X),
      },
    };
    const j1: string = `${side}ClawJoint1`;
    const j2: string = `${side}ClawJoint2`;
    const j3: string = `${side}ClawJoint3`;
    const rootFrame = AutoMovieArchetypePart.frame({
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      pivot: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    });
    return AutoMovieArchetypePart.assemble({
      base: "root",
      uses: {
        root: AutoMovieArchetypePart.use(rootFrame),
        arm: AutoMovieArchetypePart.use(arm),
        palm: AutoMovieArchetypePart.use(palm),
        finger: AutoMovieArchetypePart.use(finger),
      },
      joins: {
        [j1]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("root", "pivot"), AutoMovieArchetypePart.ref("arm", "root"), [-45, 45]),
        [j2]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("arm", "elbow"), AutoMovieArchetypePart.ref("palm", "base"), [-60, 60]),
        [j3]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("palm", "pin"), AutoMovieArchetypePart.ref("finger", "base"), [0, 50]),
      },
      ports: {
        base: AutoMovieArchetypePart.ref("root", "base"),
        tip: AutoMovieArchetypePart.ref("palm", "tip"),
        fingerTip: AutoMovieArchetypePart.ref("finger", "tip"),
      },
      controls: {
        [j1]: { joint: j1 },
        [j2]: { joint: j2 },
        [j3]: { joint: j3 },
      },
      sites: { tip: AutoMovieArchetypePart.ref("palm", "tip") },
    });
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: AutoMovieArchetypePart.use(ground),
    shell: AutoMovieArchetypePart.use(shell),
    leftClaw: AutoMovieArchetypePart.use(makeClaw("left")),
    rightClaw: AutoMovieArchetypePart.use(makeClaw("right")),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    shellMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ground", "bodyOrigin"), AutoMovieArchetypePart.ref("shell", "center")),
    leftClawMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("shell", "leftClawRoot"), AutoMovieArchetypePart.ref("leftClaw", "base")),
    rightClawMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("shell", "rightClawRoot"), AutoMovieArchetypePart.ref("rightClaw", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    leftClawJoint1: AutoMovieArchetypePart.ref("leftClaw", "leftClawJoint1"),
    leftClawJoint2: AutoMovieArchetypePart.ref("leftClaw", "leftClawJoint2"),
    leftClawJoint3: AutoMovieArchetypePart.ref("leftClaw", "leftClawJoint3"),
    rightClawJoint1: AutoMovieArchetypePart.ref("rightClaw", "rightClawJoint1"),
    rightClawJoint2: AutoMovieArchetypePart.ref("rightClaw", "rightClawJoint2"),
    rightClawJoint3: AutoMovieArchetypePart.ref("rightClaw", "rightClawJoint3"),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("ground", "base"),
    leftClawTip: AutoMovieArchetypePart.ref("leftClaw", "tip"),
    rightClawTip: AutoMovieArchetypePart.ref("rightClaw", "tip"),
    leftFingerTip: AutoMovieArchetypePart.ref("leftClaw", "fingerTip"),
    rightFingerTip: AutoMovieArchetypePart.ref("rightClaw", "fingerTip"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    top: AutoMovieArchetypePart.ref("shell", "top"),
    leftClawTip: AutoMovieArchetypePart.ref("leftClaw", "tip"),
    rightClawTip: AutoMovieArchetypePart.ref("rightClaw", "tip"),
  };
  const pairs: [string, string][] = [
    ["leftClawTip", "rightClawTip"],
    ["leftClawJoint1", "rightClawJoint1"],
    ["leftClawJoint2", "rightClawJoint2"],
    ["leftClawJoint3", "rightClawJoint3"],
  ];

  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses,
    joins,
    ports,
    controls,
    sites,
    totalKg: massKg,
    rig: { symmetries: [declareMirrorSymmetry(pairs)] },
    groups: [
      walkingLegPairs({
        count: input.legPairs ?? 4, body: "shell", side: scaled(0.48, width),
        height: 0, front: scaled(0.25, width),
        left: makeWalkingLeg("left"), right: makeWalkingLeg("right"),
      }),
    ],
  });
}
