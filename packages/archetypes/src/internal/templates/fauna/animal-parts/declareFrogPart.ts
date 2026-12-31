import type {
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeFrog } from "../../../../templates/animals/AutoMovieArchetypeFrog";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { FROG_BUILD } from "../frog-geometry/FROG_BUILD";
import { FROG_COLORS } from "../frog-geometry/FROG_COLORS";
import { declareJointedBuildPart } from "../jointed-legs/declareJointedBuildPart";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative frog assembly with round trunk/head, three-segment articulated hind legs,
 * two-segment forelegs, floor foot sites, and sagittal symmetry.
 */
export function declareFrogPart(
  input: AutoMovieArchetypeFrog.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.08;
  const massKg = input.massKg ?? 0.05;
  const material: string = input.material ?? "skin";

  if (input.build !== undefined) {
    return declareJointedBuildPart({
      build: { ...FROG_BUILD, ...input.build },
      size: length,
      massKg,
      material,
      colors: { ...FROG_COLORS, ...input.colors },
      ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
    });
  }

  const bodyR = scaled(0.28, length);
  const standH = scaled(0.32, length);
  const legR = scaled(0.075, length);

  const foreRoot = scaled(-0.25, bodyR);
  const hindRoot = scaled(-0.2, bodyR);
  const ground = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standH, 0], "support", PART_FRAMES.IDENTITY),
  });

  const trunkBlock = AutoMovieArchetypeBlock.part({
    width: scaled(1.4, bodyR),
    height: scaled(1.2, bodyR),
    depth: scaled(0.7, length),
    matter: {
      material,
      color: FROG_COLORS.skin,
      weight: { type: "allocated", share: 0.48 },
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });
  const trunk = {
    ...trunkBlock,
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      headRoot: partPort([0, scaled(0.15, bodyR), scaled(0.35, length)], "support", PART_FRAMES.IDENTITY),
      leftForeRoot: partPort([scaled(0.65, bodyR), foreRoot, scaled(0.22, length)], "support", PART_FRAMES.IDENTITY),
      rightForeRoot: partPort([scaled(-0.65, bodyR), foreRoot, scaled(0.22, length)], "support", PART_FRAMES.IDENTITY),
      leftHindRoot: partPort([scaled(0.65, bodyR), hindRoot, scaled(-0.28, length)], "support", PART_FRAMES.IDENTITY),
      rightHindRoot: partPort([scaled(-0.65, bodyR), hindRoot, scaled(-0.28, length)], "support", PART_FRAMES.IDENTITY),
    },
  };

  const headBall = AutoMovieArchetypeTurned.ball({
    radius: scaled(0.24, length),
    matter: {
      material,
      color: FROG_COLORS.skin,
      weight: { type: "allocated", share: 0.16 },
    },
  });
  const head = {
    ...headBall,
    ports: {
      base: partPort([0, 0, scaled(-0.18, length)], "base", PART_FRAMES.IDENTITY),
    },
  };

  const makeHind = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      height: sum(standH, hindRoot),
      material,
      color: FROG_COLORS.skin,
      bones: [
        {
          key: "thigh", jointName: `${side}HindJoint1`, length: scaled(0.42, length),
          drop: scaled(0.09, length), toward: "front",
          radius: legR, range: [-80, 60], share: 0.06,
        },
        {
          key: "shank", jointName: `${side}HindJoint2`, length: scaled(0.44, length),
          drop: scaled(0.105, length), toward: "back",
          radius: scaled(0.8, legR), range: [-130, 15], share: 0.05,
        },
        {
          key: "foot", jointName: `${side}HindJoint3`, length: scaled(0.36, length),
          drop: "ground", toward: "front",
          radius: scaled(0.65, legR), range: [-45, 90], share: 0.03,
        },
      ],
    });

  const makeFore = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      height: sum(standH, foreRoot),
      material,
      color: FROG_COLORS.skin,
      bones: [
        {
          key: "arm", jointName: `${side}ForeJoint1`, length: scaled(0.24, length),
          drop: scaled(0.125, length), toward: "back",
          radius: scaled(0.65, legR), range: [-60, 60], share: 0.025,
        },
        {
          key: "hand", jointName: `${side}ForeJoint2`, length: scaled(0.22, length),
          drop: "ground", toward: "front",
          radius: scaled(0.55, legR), range: [-80, 30], share: 0.015,
        },
      ],
    });

  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses: {
      ground: AutoMovieArchetypePart.use(ground),
      trunk: AutoMovieArchetypePart.use(trunk),
      head: AutoMovieArchetypePart.use(head),
      leftFore: AutoMovieArchetypePart.use(makeFore("left")),
      rightFore: AutoMovieArchetypePart.use(makeFore("right")),
      leftHind: AutoMovieArchetypePart.use(makeHind("left")),
      rightHind: AutoMovieArchetypePart.use(makeHind("right")),
    },
    joins: {
      trunkMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ground", "bodyOrigin"), AutoMovieArchetypePart.ref("trunk", "center")),
      headMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "headRoot"), AutoMovieArchetypePart.ref("head", "base")),
      leftForeMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "leftForeRoot"), AutoMovieArchetypePart.ref("leftFore", "base")),
      rightForeMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "rightForeRoot"), AutoMovieArchetypePart.ref("rightFore", "base")),
      leftHindMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "leftHindRoot"), AutoMovieArchetypePart.ref("leftHind", "base")),
      rightHindMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("trunk", "rightHindRoot"), AutoMovieArchetypePart.ref("rightHind", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("ground", "base"),
      leftFore: AutoMovieArchetypePart.ref("leftFore", "tip"),
      rightFore: AutoMovieArchetypePart.ref("rightFore", "tip"),
      leftHind: AutoMovieArchetypePart.ref("leftHind", "tip"),
      rightHind: AutoMovieArchetypePart.ref("rightHind", "tip"),
    },
    controls: {
      leftForeJoint1: AutoMovieArchetypePart.ref("leftFore", "leftForeJoint1"),
      leftForeJoint2: AutoMovieArchetypePart.ref("leftFore", "leftForeJoint2"),
      rightForeJoint1: AutoMovieArchetypePart.ref("rightFore", "rightForeJoint1"),
      rightForeJoint2: AutoMovieArchetypePart.ref("rightFore", "rightForeJoint2"),
      leftHindJoint1: AutoMovieArchetypePart.ref("leftHind", "leftHindJoint1"),
      leftHindJoint2: AutoMovieArchetypePart.ref("leftHind", "leftHindJoint2"),
      leftHindJoint3: AutoMovieArchetypePart.ref("leftHind", "leftHindJoint3"),
      rightHindJoint1: AutoMovieArchetypePart.ref("rightHind", "rightHindJoint1"),
      rightHindJoint2: AutoMovieArchetypePart.ref("rightHind", "rightHindJoint2"),
      rightHindJoint3: AutoMovieArchetypePart.ref("rightHind", "rightHindJoint3"),
    },
    sites: {
      leftFore: AutoMovieArchetypePart.ref("leftFore", "foot"),
      rightFore: AutoMovieArchetypePart.ref("rightFore", "foot"),
      leftHind: AutoMovieArchetypePart.ref("leftHind", "foot"),
      rightHind: AutoMovieArchetypePart.ref("rightHind", "foot"),
    },
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry([
          ["leftForeJoint1", "rightForeJoint1"],
          ["leftForeJoint2", "rightForeJoint2"],
          ["leftHindJoint1", "rightHindJoint1"],
          ["leftHindJoint2", "rightHindJoint2"],
          ["leftHindJoint3", "rightHindJoint3"],
          ["leftFore", "rightFore"],
          ["leftHind", "rightHind"],
        ]),
      ],
    },
  });
}
