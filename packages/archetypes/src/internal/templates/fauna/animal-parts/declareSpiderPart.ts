import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../../../templates/animals/AutoMovieArchetypeSpider";
import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { SPIDER_BUILD } from "../spider-geometry/SPIDER_BUILD";
import { SPIDER_COLORS } from "../spider-geometry/SPIDER_COLORS";
import { declareJointedBuildPart } from "../jointed-legs/declareJointedBuildPart";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { walkingLegPairs } from "./walkingLegPairs";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative ground-spider assembly with cephalothorax, hinged abdomen,
 * four pairs of articulated legs, floor foot sites, and sagittal mirror symmetry.
 */
export function declareSpiderPart(
  input: AutoMovieArchetypeSpider.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.05;
  const massKg = input.massKg ?? 0.025;
  const material: string = input.material ?? "chitin";

  if (input.build !== undefined) {
    return declareJointedBuildPart({
      build: { ...SPIDER_BUILD, ...input.build },
      size: length,
      massKg,
      material,
      colors: { ...SPIDER_COLORS, ...input.colors },
      ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
    });
  }

  const foreR = scaled(0.22, length);
  const abdR = scaled(0.3, length);
  const standH = scaled(0.45, length);
  const legLen = scaled(0.55, length);
  const legR = scaled(0.035, length);

  const ground = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standH, 0], "support", PART_FRAMES.IDENTITY),
  });

  const forePorts: Record<string, ReturnType<typeof partPort>> = {
    center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    abdomenRoot: partPort([0, 0, scaled(-1, foreR)], "support", PART_FRAMES.Y_TO_POS_X),
  };

  const foreBall = AutoMovieArchetypeTurned.ball({
    radius: foreR,
    matter: {
      material,
      color: SPIDER_COLORS.foreBody,
      weight: { type: "allocated", share: 0.3 },
    },
    drawing:
      input.drawing ??
      turnedForm([
        [0, 0],
        [0.65, 0.12],
        [0.96, 0.35],
        [1, 0.55],
        [0.82, 0.85],
        [0, 1],
      ]),
  });
  const foreBody = { ...foreBall, ports: forePorts };

  const abdomenBall = AutoMovieArchetypeTurned.ball({
    radius: abdR,
    matter: {
      material,
      color: SPIDER_COLORS.abdomen,
      weight: { type: "allocated", share: 0.42 },
    },
    drawing: turnedForm([
      [0, 0],
      [0.6, 0.1],
      [0.95, 0.32],
      [1, 0.56],
      [0.86, 0.84],
      [0, 1],
    ]),
  });
  const abdomen = {
    ...abdomenBall,
    ports: {
      stalk: partPort([0, 0, abdR], "base", PART_FRAMES.Y_TO_POS_X),
    },
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: AutoMovieArchetypePart.use(ground),
    foreBody: AutoMovieArchetypePart.use(foreBody),
    abdomen: AutoMovieArchetypePart.use(abdomen),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis | ReturnType<typeof AutoMovieArchetypePart.ball>> = {
    foreMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ground", "bodyOrigin"), AutoMovieArchetypePart.ref("foreBody", "center")),
    // Matches SPIDER_BUILD: bone along world -Z (local -X in Y_TO_POS_X), lateral along world +X (local +Y).
    abdomenJoint1: AutoMovieArchetypePart.ball(
      AutoMovieArchetypePart.ref("foreBody", "abdomenRoot"),
      AutoMovieArchetypePart.ref("abdomen", "stalk"),
      {
        axis: { x: -1, y: 0, z: 0 },
        side: { x: 0, y: 1, z: 0 },
        x: { range: null, rest: 0 },
        y: { range: null, rest: 0 },
        twist: { range: null, rest: 0 },
      },
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    abdomenJoint1: { joint: "abdomenJoint1", axis: "x" },
  };
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("ground", "base") };
  const makeWalkingLeg = (side: "left" | "right"): IAutoMoviePartAssembly => {
    const k = side + "Leg{pair}";
    return declareLimbChainPart({
      height: standH,
      material,
      color: SPIDER_COLORS.legs,
      bones: [
        {
          key: "femur", jointName: `${k}Joint1`, length: legLen,
          drop: scaled(-0.12, length), toward: side,
          radius: legR, range: [-55, 55], share: 0.02,
        },
        {
          key: "tibia", jointName: `${k}Joint2`, length: scaled(1.15, legLen),
          drop: "ground", toward: side,
          radius: scaled(0.7, legR), range: [-110, 20], share: 0.015,
        },
      ],
    });
  };
  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses,
    joins,
    ports,
    controls,
    totalKg: massKg,
    rig: { symmetries: [declareMirrorSymmetry([])] },
    groups: [
      walkingLegPairs({
        count: input.legPairs ?? 4, body: "foreBody", side: foreR,
        height: 0, front: scaled(0.65, foreR),
        left: makeWalkingLeg("left"), right: makeWalkingLeg("right"),
      }),
    ],
  });
}
