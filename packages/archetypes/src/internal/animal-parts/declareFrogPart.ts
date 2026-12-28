import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { FROG_COLORS } from "../frog-geometry/FROG_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative frog assembly with round trunk/head, three-segment articulated hind legs,
 * two-segment forelegs, floor foot sites, and sagittal symmetry.
 */
export function declareFrogPart(input: {
  readonly length?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.08;
  const massKg: number = input.massKg ?? 0.05;
  const material: string = input.material ?? "skin";

  const bodyR = scaled(0.28, length);
  const standH = scaled(0.32, length);
  const legR = scaled(0.075, length);

  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standH, 0], "support", PART_FRAMES.IDENTITY),
  });

  const trunk = A.leaf({
    element: {
      shape: { type: "box", width: scaled(1.4, bodyR), height: scaled(1.2, bodyR), depth: scaled(0.7, length) },
      material,
      color: FROG_COLORS.skin,
      weight: { type: "allocated", share: 0.48 },
    },
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      headRoot: partPort([0, scaled(0.15, bodyR), scaled(0.35, length)], "support", PART_FRAMES.IDENTITY),
      leftForeRoot: partPort([scaled(0.65, bodyR), scaled(-0.25, bodyR), scaled(0.22, length)], "support", PART_FRAMES.IDENTITY),
      rightForeRoot: partPort([scaled(-0.65, bodyR), scaled(-0.25, bodyR), scaled(0.22, length)], "support", PART_FRAMES.IDENTITY),
      leftHindRoot: partPort([scaled(0.65, bodyR), scaled(-0.2, bodyR), scaled(-0.28, length)], "support", PART_FRAMES.IDENTITY),
      rightHindRoot: partPort([scaled(-0.65, bodyR), scaled(-0.2, bodyR), scaled(-0.28, length)], "support", PART_FRAMES.IDENTITY),
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.cushionY,
  });

  const head = A.leaf({
    element: {
      shape: { type: "sphere", radius: scaled(0.24, length) },
      material,
      color: FROG_COLORS.skin,
      weight: { type: "allocated", share: 0.16 },
    },
    ports: {
      base: partPort([0, 0, scaled(-0.18, length)], "base", PART_FRAMES.IDENTITY),
    },
  });

  const makeHind = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      material,
      color: FROG_COLORS.skin,
      bones: [
        {
          key: "thigh", jointName: `${side}HindJoint1`, length: scaled(0.42, length),
          drop: 0.09 / 0.42, toward: "front",
          radius: legR, range: [-80, 60], share: 0.06,
        },
        {
          key: "shank", jointName: `${side}HindJoint2`, length: scaled(0.44, length),
          drop: 0.105 / 0.44, toward: "back",
          radius: scaled(0.8, legR), range: [-130, 15], share: 0.05,
        },
        {
          key: "foot", jointName: `${side}HindJoint3`, length: scaled(0.36, length),
          drop: 0.02025 / 0.36, toward: "front",
          radius: scaled(0.65, legR), range: [-45, 90], share: 0.03,
        },
      ],
    });

  const makeFore = (side: "left" | "right"): IAutoMoviePartAssembly =>
    declareLimbChainPart({
      material,
      color: FROG_COLORS.skin,
      bones: [
        {
          key: "arm", jointName: `${side}ForeJoint1`, length: scaled(0.24, length),
          drop: 0.125 / 0.24, toward: "back",
          radius: scaled(0.65, legR), range: [-60, 60], share: 0.025,
        },
        {
          key: "hand", jointName: `${side}ForeJoint2`, length: scaled(0.22, length),
          drop: 0.08375 / 0.22, toward: "front",
          radius: scaled(0.55, legR), range: [-80, 30], share: 0.015,
        },
      ],
    });

  return A.assemble({
    base: "ground",
    uses: {
      ground: A.use(ground),
      trunk: A.use(trunk),
      head: A.use(head),
      leftFore: A.use(makeFore("left")),
      rightFore: A.use(makeFore("right")),
      leftHind: A.use(makeHind("left")),
      rightHind: A.use(makeHind("right")),
    },
    joins: {
      trunkMount: A.fixed(A.ref("ground", "bodyOrigin"), A.ref("trunk", "center")),
      headMount: A.fixed(A.ref("trunk", "headRoot"), A.ref("head", "base")),
      leftForeMount: A.fixed(A.ref("trunk", "leftForeRoot"), A.ref("leftFore", "base")),
      rightForeMount: A.fixed(A.ref("trunk", "rightForeRoot"), A.ref("rightFore", "base")),
      leftHindMount: A.fixed(A.ref("trunk", "leftHindRoot"), A.ref("leftHind", "base")),
      rightHindMount: A.fixed(A.ref("trunk", "rightHindRoot"), A.ref("rightHind", "base")),
    },
    ports: {
      base: A.ref("ground", "base"),
      leftFore: A.ref("leftFore", "tip"),
      rightFore: A.ref("rightFore", "tip"),
      leftHind: A.ref("leftHind", "tip"),
      rightHind: A.ref("rightHind", "tip"),
    },
    controls: {
      leftForeJoint1: A.ref("leftFore", "leftForeJoint1"),
      leftForeJoint2: A.ref("leftFore", "leftForeJoint2"),
      rightForeJoint1: A.ref("rightFore", "rightForeJoint1"),
      rightForeJoint2: A.ref("rightFore", "rightForeJoint2"),
      leftHindJoint1: A.ref("leftHind", "leftHindJoint1"),
      leftHindJoint2: A.ref("leftHind", "leftHindJoint2"),
      leftHindJoint3: A.ref("leftHind", "leftHindJoint3"),
      rightHindJoint1: A.ref("rightHind", "rightHindJoint1"),
      rightHindJoint2: A.ref("rightHind", "rightHindJoint2"),
      rightHindJoint3: A.ref("rightHind", "rightHindJoint3"),
    },
    sites: {
      leftFore: A.ref("leftFore", "foot"),
      rightFore: A.ref("rightFore", "foot"),
      leftHind: A.ref("leftHind", "foot"),
      rightHind: A.ref("rightHind", "foot"),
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
