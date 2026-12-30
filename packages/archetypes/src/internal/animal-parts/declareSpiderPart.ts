import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import { scaled } from "../authored-measures/scaled";
import { turnedForm } from "../detail-forms/turnedForm";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { SPIDER_COLORS } from "../spider-geometry/SPIDER_COLORS";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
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

  const foreR = scaled(0.22, length);
  const abdR = scaled(0.3, length);
  const standH = scaled(0.45, length);
  const legLen = scaled(0.55, length);
  const legR = scaled(0.035, length);

  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standH, 0], "support", PART_FRAMES.IDENTITY),
  });

  const forePorts: Record<string, ReturnType<typeof partPort>> = {
    center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    abdomenRoot: partPort([0, 0, scaled(-1, foreR)], "support", PART_FRAMES.Y_TO_POS_X),
  };

  const foreBody = A.leaf({
    element: {
      shape: { type: "sphere", radius: foreR },
      material,
      color: SPIDER_COLORS.foreBody,
      weight: { type: "allocated", share: 0.3 },
    },
    ports: forePorts,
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

  const abdomen = A.leaf({
    element: {
      shape: { type: "sphere", radius: abdR },
      material,
      color: SPIDER_COLORS.abdomen,
      weight: { type: "allocated", share: 0.42 },
    },
    ports: {
      stalk: partPort([0, 0, abdR], "base", PART_FRAMES.Y_TO_POS_X),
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

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: A.use(ground),
    foreBody: A.use(foreBody),
    abdomen: A.use(abdomen),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    foreMount: A.fixed(A.ref("ground", "bodyOrigin"), A.ref("foreBody", "center")),
    abdomenJoint1: A.hinge(A.ref("foreBody", "abdomenRoot"), A.ref("abdomen", "stalk"), [-25, 25]),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    abdomenJoint1: { joint: "abdomenJoint1" },
  };
  const ports: Record<string, IAutoMoviePartRef> = { base: A.ref("ground", "base") };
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
  return A.assemble({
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
