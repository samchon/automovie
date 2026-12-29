import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { scaled } from "../authored-measures/scaled";
import { CRAB_COLORS } from "../crab-geometry/CRAB_COLORS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { statedCounts } from "../part-templates/statedCounts";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative shore-crab assembly with a carapace shell, four pairs of articulated
 * walking legs, two hinged pincers, and explicit left/right mirror symmetry.
 */
export function declareCrabPart(input: {
  readonly width?: PartMeasure;
  readonly massKg?: number;
  readonly legPairs?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.08;
  const massKg: number = input.massKg ?? 0.15;
  const counts = {
    legPairs: { count: input.legPairs ?? 4, least: 1, reason: "Walking legs come in pairs." },
  };
  const legPairs: number = builtCount(counts.legPairs.count, counts.legPairs.least);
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
  for (let i: number = 1; i <= legPairs; i += 1) {
    const zShare: number = 0.25 - ((i - 1) / Math.max(1, legPairs - 1)) * 0.5;
    shellPorts[`leftLeg${i}Root`] = partPort(
      [scaled(0.48, width), 0, scaled(zShare, width)],
      "support",
      PART_FRAMES.IDENTITY,
    );
    shellPorts[`rightLeg${i}Root`] = partPort(
      [scaled(-0.48, width), 0, scaled(zShare, width)],
      "support",
      PART_FRAMES.IDENTITY,
    );
  }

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
      },
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });

  const makeWalkingLeg = (side: "left" | "right", idx: number): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      material,
      color: CRAB_COLORS.legs,
      bones: [
        {
          key: "upper",
          jointName: `${side}Leg${idx}Joint1`,
          length: legLength,
          drop: -0.06 / 0.45,
          toward: side,
          radius: legRadius,
          range: [-45, 45],
          share: 0.025,
        },
        {
          key: "lower",
          jointName: `${side}Leg${idx}Joint2`,
          length: legLength,
          drop: 0.37875 / 0.45,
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
    const palm = A.leaf({
      element: {
        shape: { type: "box", width: scaled(1.5, clawRadius), height: clawLen, depth: scaled(1.2, clawRadius) },
        material,
        color: CRAB_COLORS.claws,
        weight: { type: "allocated", share: 0.05 },
      },
      ports: {
        base: partPort([0, scaled(-0.5, clawLen), 0], "base", PART_FRAMES.Y_TO_POS_X),
        tip: partPort([0, scaled(0.5, clawLen), 0], "support"),
        pin: partPort([0, scaled(0.2, clawLen), scaled(0.9, clawRadius)], "support", PART_FRAMES.Y_TO_POS_X),
      },
      sites: {
        tip: {
          frame: { xyz: [0, scaled(0.5, clawLen), 0], xyzw: PART_FRAMES.IDENTITY },
          surface: { type: "round", radius: clawRadius },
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

  for (let i: number = 1; i <= legPairs; i += 1) {
    const lk: string = `leftLeg${i}`;
    const rk: string = `rightLeg${i}`;
    uses[lk] = A.use(makeWalkingLeg("left", i));
    uses[rk] = A.use(makeWalkingLeg("right", i));
    joins[`${lk}Mount`] = A.fixed(A.ref("shell", `${lk}Root`), A.ref(lk, "base"));
    joins[`${rk}Mount`] = A.fixed(A.ref("shell", `${rk}Root`), A.ref(rk, "base"));
    controls[`${lk}Joint1`] = A.ref(lk, `${lk}Joint1`);
    controls[`${lk}Joint2`] = A.ref(lk, `${lk}Joint2`);
    controls[`${rk}Joint1`] = A.ref(rk, `${rk}Joint1`);
    controls[`${rk}Joint2`] = A.ref(rk, `${rk}Joint2`);
    ports[lk] = A.ref(lk, "tip");
    ports[rk] = A.ref(rk, "tip");
    sites[lk] = A.ref(lk, "foot");
    sites[rk] = A.ref(rk, "foot");
    pairs.push([`${lk}Joint1`, `${rk}Joint1`], [`${lk}Joint2`, `${rk}Joint2`], [lk, rk]);
  }

  const assembly: IAutoMoviePartAssembly = A.assemble({
    base: "ground",
    uses,
    joins,
    ports,
    controls,
    sites,
    totalKg: massKg,
    ...(pairs.length === 0 ? {} : { rig: { symmetries: [declareMirrorSymmetry(pairs)] } }),
  });
  return statedCounts(assembly, "crab", counts);
}
