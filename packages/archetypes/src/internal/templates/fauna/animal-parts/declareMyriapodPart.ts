import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../../../templates/animals/AutoMovieArchetypeMyriapod";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { MYRIAPOD_COLORS } from "../myriapod-geometry/MYRIAPOD_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { declareMyriapodBuildPart } from "./declareMyriapodBuildPart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative myriapod (centipede) assembly using keyed `A.repeat` body segments
 * with articulated segment hinges, paired feelers, and paired walking legs.
 */
export function declareMyriapodPart(
  input: AutoMovieArchetypeMyriapod.IPartParams = {},
): IAutoMoviePartAssembly {
  if (input.build !== undefined) {
    return declareMyriapodBuildPart({ ...input, build: input.build });
  }
  const length = input.length ?? 0.18;
  const massKg = input.massKg ?? 0.04;
  const count = {
    name: "segments", value: input.segments ?? 12, least: 2, most: MOST_COPIES,
    reason: "A head and a legged segment form the body.",
  };
  const segments = { dimension: "{segment.count}" };
  const bend = input.bend ?? 30;
  const material: string = input.material ?? "chitin";

  const segLen: PartMeasure = { operator: "/", left: length, right: segments };
  const radius = scaled(0.42, segLen);
  const legLen = scaled(0.55, segLen);
  const legR = scaled(0.1, segLen);
  const negBend = scaled(-1, bend);

  const standH = scaled(0.9, segLen);
  const hip = scaled(-0.2, radius);
  const ground = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
  });

  const headBlock = AutoMovieArchetypeBlock.part({
    width: scaled(2, radius),
    height: scaled(1.2, radius),
    depth: segLen,
    matter: {
      material,
      color: MYRIAPOD_COLORS.body,
      weight: { type: "allocated", share: MEASURE.over(1, segments) },
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.sheetY,
  });
  const head: IAutoMoviePartLeaf = {
    ...headBlock,
    ports: {
      front: partPort([0, 0, scaled(0.5, segLen)], "base", PART_FRAMES.IDENTITY),
      back: partPort([0, 0, scaled(-0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      leftFeelerRoot: partPort([scaled(0.5, radius), 0, scaled(0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      rightFeelerRoot: partPort([scaled(-0.5, radius), 0, scaled(0.5, segLen)], "support", PART_FRAMES.IDENTITY),
    },
  };

  const makeFeeler = (): IAutoMoviePartLeaf => {
    const turned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: scaled(0.6, legR) },
        { y: scaled(1.4, segLen), radius: scaled(0.25, legR) },
      ],
      matter: {
        material,
        color: MYRIAPOD_COLORS.limbs,
        weight: { type: "allocated", share: 0.005 },
      },
    });
    return {
      ...turned,
      ports: {
        root: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z),
        tip: partPort([0, scaled(1.4, segLen), 0], "support", PART_FRAMES.IDENTITY),
      },
    };
  };

  // Reusable legged body segment repeated with explicit keys for keyed edits.
  const segBlock = AutoMovieArchetypeBlock.part({
    width: scaled(2, radius),
    height: scaled(1.1, radius),
    depth: segLen,
    matter: {
      material,
      color: MYRIAPOD_COLORS.body,
      weight: { type: "allocated", share: MEASURE.over(0.8, segments) },
    },
    drawing: APPARATUS_DRESSES.sheetY,
  });
  const segBody: IAutoMoviePartLeaf = {
    ...segBlock,
    ports: {
      front: partPort([0, 0, scaled(0.5, segLen)], "base", PART_FRAMES.IDENTITY),
      back: partPort([0, 0, scaled(-0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      leftLegRoot: partPort([radius, hip, 0], "support", PART_FRAMES.IDENTITY),
      rightLegRoot: partPort([scaled(-1, radius), hip, 0], "support", PART_FRAMES.IDENTITY),
    },
  };

  const leftLeg = declareLimbChainPart({
    height: sum(standH, hip),
    material,
    color: MYRIAPOD_COLORS.limbs,
    bones: [
      {
        key: "hip", jointName: "leftJoint1", length: legLen,
        drop: scaled(0.24, segLen), toward: "left",
        radius: legR, range: [-45, 45], share: MEASURE.over(0.04, segments),
      },
      {
        key: "knee", jointName: "leftJoint2", length: legLen,
        drop: "ground", toward: "left",
        radius: scaled(0.7, legR), range: [-80, 20], share: MEASURE.over(0.04, segments),
      },
    ],
  });
  const rightLeg = declareLimbChainPart({
    height: sum(standH, hip),
    material,
    color: MYRIAPOD_COLORS.limbs,
    bones: [
      {
        key: "hip", jointName: "rightJoint1", length: legLen,
        drop: scaled(0.24, segLen), toward: "right",
        radius: legR, range: [-45, 45], share: MEASURE.over(0.04, segments),
      },
      {
        key: "knee", jointName: "rightJoint2", length: legLen,
        drop: "ground", toward: "right",
        radius: scaled(0.7, legR), range: [-80, 20], share: MEASURE.over(0.04, segments),
      },
    ],
  });

  const segmentUnit: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(segBody),
      leftLeg: AutoMovieArchetypePart.use(leftLeg),
      rightLeg: AutoMovieArchetypePart.use(rightLeg),
    },
    joins: {
      leftLegMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "leftLegRoot"), AutoMovieArchetypePart.ref("leftLeg", "base")),
      rightLegMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "rightLegRoot"), AutoMovieArchetypePart.ref("rightLeg", "base")),
    },
    ports: {
      leftFoot: AutoMovieArchetypePart.ref("leftLeg", "tip"),
      rightFoot: AutoMovieArchetypePart.ref("rightLeg", "tip"),
      front: AutoMovieArchetypePart.ref("body", "front"),
      back: AutoMovieArchetypePart.ref("body", "back"),
    },
    controls: {
      leftJoint1: AutoMovieArchetypePart.ref("leftLeg", "leftJoint1"),
      leftJoint2: AutoMovieArchetypePart.ref("leftLeg", "leftJoint2"),
      rightJoint1: AutoMovieArchetypePart.ref("rightLeg", "rightJoint1"),
      rightJoint2: AutoMovieArchetypePart.ref("rightLeg", "rightJoint2"),
    },
    sites: {
      leftFoot: AutoMovieArchetypePart.ref("leftLeg", "foot"),
      rightFoot: AutoMovieArchetypePart.ref("rightLeg", "foot"),
    },
  });

  const key = "seg-{segment}";
  const joint = "segment{segment}";
  const feet = {
    "leftFoot{segment}": AutoMovieArchetypePart.ref("segments", "leftFoot", key),
    "rightFoot{segment}": AutoMovieArchetypePart.ref("segments", "rightFoot", key),
  };
  const mirror = declareMirrorSymmetry([
    ["leftFoot{segment}", "rightFoot{segment}"],
    ["leftJoint1Segment{segment}", "rightJoint1Segment{segment}"],
    ["leftJoint2Segment{segment}", "rightJoint2Segment{segment}"],
  ], [joint]);
  const front = AutoMovieArchetypePart.ref("segments", "front", key);

  return AutoMovieArchetypePart.assemble({
    base: "ground",
    uses: { ground: AutoMovieArchetypePart.use(ground) },
    ports: { base: AutoMovieArchetypePart.ref("ground", "base") },
    joins: {},
    groups: [{
      count, index: "segment", first: 2, extra: -1,
      atFirst: {
        totalKg: massKg,
        childPorts: { ground: { headMount: partPort([0, standH, 0], "support") } },
        uses: {
          head: AutoMovieArchetypePart.use(head),
          leftFeeler: AutoMovieArchetypePart.use(makeFeeler()),
          rightFeeler: AutoMovieArchetypePart.use(makeFeeler()),
          segments: AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(segmentUnit), []),
        },
        joins: {
          headMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ground", "headMount"), AutoMovieArchetypePart.ref("head", "front")),
          leftFeelerJoint1: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("head", "leftFeelerRoot"), AutoMovieArchetypePart.ref("leftFeeler", "root"), [-60, 60]),
          rightFeelerJoint1: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("head", "rightFeelerRoot"), AutoMovieArchetypePart.ref("rightFeeler", "root"), [-60, 60]),
          [joint]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("head", "back"), front, [negBend, bend]),
        },
        controls: {
          leftFeelerJoint1: { joint: "leftFeelerJoint1" },
          rightFeelerJoint1: { joint: "rightFeelerJoint1" },
          [joint]: { joint },
        },
        ports: {
          leftFeelerTip: AutoMovieArchetypePart.ref("leftFeeler", "tip"),
          rightFeelerTip: AutoMovieArchetypePart.ref("rightFeeler", "tip"),
        },
        rig: {
          symmetries: [declareMirrorSymmetry(
            [["leftFeelerJoint1", "rightFeelerJoint1"]], ["leftFeelerJoint1", "rightFeelerJoint1"],
          )],
        },
      },
      afterFirst: {
        joins: {
          [joint]: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("segments", "back", "seg-{segment.previous}"), front, [negBend, bend]),
        },
        controls: { [joint]: { joint } },
      },
      each: {
        copies: { segments: [{ key }] },
        controls: {
          "leftJoint1Segment{segment}": AutoMovieArchetypePart.ref("segments", "leftJoint1", key),
          "leftJoint2Segment{segment}": AutoMovieArchetypePart.ref("segments", "leftJoint2", key),
          "rightJoint1Segment{segment}": AutoMovieArchetypePart.ref("segments", "rightJoint1", key),
          "rightJoint2Segment{segment}": AutoMovieArchetypePart.ref("segments", "rightJoint2", key),
        },
        ports: feet,
        sites: feet,
        symmetries: { mirror: { parts: mirror.parts, values: mirror.values } },
      },
      atLast: { ports: { tail: AutoMovieArchetypePart.ref("segments", "back", key) } },
    }],
  });
}
