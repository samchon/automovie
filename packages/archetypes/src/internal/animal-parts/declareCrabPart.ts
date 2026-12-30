import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { CRAB_COLORS } from "../crab-geometry/CRAB_COLORS";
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

  const shellDepth = scaled(0.76, width);
  const shellHeight = scaled(0.32, width);
  const legLength = scaled(0.45, width);
  const legRadius = scaled(0.055, width);
  const clawLen = scaled(0.35, width);
  const clawRadius = scaled(0.1, width);
  const standHeight = scaled(0.36, width);

  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standHeight, 0], "support", PART_FRAMES.IDENTITY),
  });

  const shellPorts: Record<string, ReturnType<typeof partPort>> = {
    center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftClawRoot: partPort([scaled(0.4, width), 0, scaled(0.35, width)], "support", PART_FRAMES.Y_TO_POS_Z),
    rightClawRoot: partPort([scaled(-0.4, width), 0, scaled(0.35, width)], "support", PART_FRAMES.Y_TO_POS_Z),
  };

  const shell: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: shellHeight, depth: shellDepth },
      material,
      color: CRAB_COLORS.shell,
      weight: { type: "allocated", share: 0.55 },
    },
    ports: shellPorts,
    sites: {
      top: {
        frame: { xyz: [0, scaled(0.5, shellHeight), 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "rectangle", width, depth: shellDepth },
        holds: {},
      },
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });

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
    const arm = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: clawRadius, inner: 0 },
            { y: clawLen, outer: scaled(1.15, clawRadius), inner: 0 },
          ],
        },
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.06 },
      },
      ports: {
        root: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_POS_X),
        elbow: partPort([0, clawLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    });
    const width: PartMeasure = scaled(1.5, clawRadius);
    const depth: PartMeasure = scaled(1.2, clawRadius);
    const tip = partPort([0, scaled(0.5, clawLen), 0], "support");
    const palm = A.leaf({
      element: {
        shape: { type: "box", width, height: clawLen, depth },
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.05 },
      },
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
    });
    const finger = A.leaf({
      element: {
        shape: { type: "box", width: scaled(0.6, clawRadius), height: scaled(0.7, clawLen), depth: scaled(0.6, clawRadius) },
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.02 },
      },
      ports: {
        tip: partPort([0, scaled(0.35, clawLen), 0], "support"),
        base: partPort([0, scaled(-0.35, clawLen), 0], "base", PART_FRAMES.Y_TO_POS_X),
      },
    });
    const j1: string = `${side}ClawJoint1`;
    const j2: string = `${side}ClawJoint2`;
    const j3: string = `${side}ClawJoint3`;
    const rootFrame = A.frame({
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      pivot: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
    });
    return A.assemble({
      base: "root",
      uses: {
        root: A.use(rootFrame),
        arm: A.use(arm),
        palm: A.use(palm),
        finger: A.use(finger),
      },
      joins: {
        [j1]: A.hinge(A.ref("root", "pivot"), A.ref("arm", "root"), [-45, 45]),
        [j2]: A.hinge(A.ref("arm", "elbow"), A.ref("palm", "base"), [-60, 60]),
        [j3]: A.hinge(A.ref("palm", "pin"), A.ref("finger", "base"), [0, 50]),
      },
      ports: {
        base: A.ref("root", "base"),
        tip: A.ref("palm", "tip"),
        fingerTip: A.ref("finger", "tip"),
      },
      controls: {
        [j1]: { joint: j1 },
        [j2]: { joint: j2 },
        [j3]: { joint: j3 },
      },
      sites: { tip: A.ref("palm", "tip") },
    });
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: A.use(ground),
    shell: A.use(shell),
    leftClaw: A.use(makeClaw("left")),
    rightClaw: A.use(makeClaw("right")),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    shellMount: A.fixed(A.ref("ground", "bodyOrigin"), A.ref("shell", "center")),
    leftClawMount: A.fixed(A.ref("shell", "leftClawRoot"), A.ref("leftClaw", "base")),
    rightClawMount: A.fixed(A.ref("shell", "rightClawRoot"), A.ref("rightClaw", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    leftClawJoint1: A.ref("leftClaw", "leftClawJoint1"),
    leftClawJoint2: A.ref("leftClaw", "leftClawJoint2"),
    leftClawJoint3: A.ref("leftClaw", "leftClawJoint3"),
    rightClawJoint1: A.ref("rightClaw", "rightClawJoint1"),
    rightClawJoint2: A.ref("rightClaw", "rightClawJoint2"),
    rightClawJoint3: A.ref("rightClaw", "rightClawJoint3"),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: A.ref("ground", "base"),
    leftClawTip: A.ref("leftClaw", "tip"),
    rightClawTip: A.ref("rightClaw", "tip"),
    leftFingerTip: A.ref("leftClaw", "fingerTip"),
    rightFingerTip: A.ref("rightClaw", "fingerTip"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    top: A.ref("shell", "top"),
    leftClawTip: A.ref("leftClaw", "tip"),
    rightClawTip: A.ref("rightClaw", "tip"),
  };
  const pairs: [string, string][] = [
    ["leftClawTip", "rightClawTip"],
    ["leftClawJoint1", "rightClawJoint1"],
    ["leftClawJoint2", "rightClawJoint2"],
    ["leftClawJoint3", "rightClawJoint3"],
  ];

  return A.assemble({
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
