import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { sum } from "../authored-measures/sum";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { MYRIAPOD_COLORS } from "../myriapod-geometry/MYRIAPOD_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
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
  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
  });

  const head = A.leaf({
    element: {
      shape: { type: "box", width: scaled(2, radius), height: scaled(1.2, radius), depth: segLen },
      material,
      color: MYRIAPOD_COLORS.body,
      weight: { type: "allocated", share: M.over(1, segments) },
    },
    ports: {
      front: partPort([0, 0, scaled(0.5, segLen)], "base", PART_FRAMES.IDENTITY),
      back: partPort([0, 0, scaled(-0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      leftFeelerRoot: partPort([scaled(0.5, radius), 0, scaled(0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      rightFeelerRoot: partPort([scaled(-0.5, radius), 0, scaled(0.5, segLen)], "support", PART_FRAMES.IDENTITY),
    },
    drawing: input.drawing ?? APPARATUS_DRESSES.sheetY,
  });

  const makeFeeler = (): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.6, legR), inner: 0 },
            { y: scaled(1.4, segLen), outer: scaled(0.25, legR), inner: 0 },
          ],
        },
        material,
        color: MYRIAPOD_COLORS.limbs,
        weight: { type: "allocated", share: 0.005 },
      },
      ports: {
        root: partPort([0, 0, 0], "base", PART_FRAMES.Y_TO_NEG_Z),
        tip: partPort([0, scaled(1.4, segLen), 0], "support", PART_FRAMES.IDENTITY),
      },
    });

  // Reusable legged body segment repeated with explicit keys for keyed edits.
  const segBody = A.leaf({
    element: {
      shape: { type: "box", width: scaled(2, radius), height: scaled(1.1, radius), depth: segLen },
      material,
      color: MYRIAPOD_COLORS.body,
      weight: { type: "allocated", share: M.over(0.8, segments) },
    },
    ports: {
      front: partPort([0, 0, scaled(0.5, segLen)], "base", PART_FRAMES.IDENTITY),
      back: partPort([0, 0, scaled(-0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      leftLegRoot: partPort([radius, hip, 0], "support", PART_FRAMES.IDENTITY),
      rightLegRoot: partPort([scaled(-1, radius), hip, 0], "support", PART_FRAMES.IDENTITY),
    },
    drawing: APPARATUS_DRESSES.sheetY,
  });

  const leftLeg = declareLimbChainPart({
    height: sum(standH, hip),
    material,
    color: MYRIAPOD_COLORS.limbs,
    bones: [
      {
        key: "hip", jointName: "leftJoint1", length: legLen,
        drop: scaled(0.24, segLen), toward: "left",
        radius: legR, range: [-45, 45], share: M.over(0.04, segments),
      },
      {
        key: "knee", jointName: "leftJoint2", length: legLen,
        drop: "ground", toward: "left",
        radius: scaled(0.7, legR), range: [-80, 20], share: M.over(0.04, segments),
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
        radius: legR, range: [-45, 45], share: M.over(0.04, segments),
      },
      {
        key: "knee", jointName: "rightJoint2", length: legLen,
        drop: "ground", toward: "right",
        radius: scaled(0.7, legR), range: [-80, 20], share: M.over(0.04, segments),
      },
    ],
  });

  const segmentUnit: IAutoMoviePartAssembly = A.assemble({
    base: "body",
    uses: {
      body: A.use(segBody),
      leftLeg: A.use(leftLeg),
      rightLeg: A.use(rightLeg),
    },
    joins: {
      leftLegMount: A.fixed(A.ref("body", "leftLegRoot"), A.ref("leftLeg", "base")),
      rightLegMount: A.fixed(A.ref("body", "rightLegRoot"), A.ref("rightLeg", "base")),
    },
    ports: {
      leftFoot: A.ref("leftLeg", "tip"),
      rightFoot: A.ref("rightLeg", "tip"),
      front: A.ref("body", "front"),
      back: A.ref("body", "back"),
    },
    controls: {
      leftJoint1: A.ref("leftLeg", "leftJoint1"),
      leftJoint2: A.ref("leftLeg", "leftJoint2"),
      rightJoint1: A.ref("rightLeg", "rightJoint1"),
      rightJoint2: A.ref("rightLeg", "rightJoint2"),
    },
    sites: {
      leftFoot: A.ref("leftLeg", "foot"),
      rightFoot: A.ref("rightLeg", "foot"),
    },
  });

  const key = "seg-{segment}";
  const joint = "segment{segment}";
  const feet = {
    "leftFoot{segment}": A.ref("segments", "leftFoot", key),
    "rightFoot{segment}": A.ref("segments", "rightFoot", key),
  };
  const mirror = declareMirrorSymmetry([
    ["leftFoot{segment}", "rightFoot{segment}"],
    ["leftJoint1Segment{segment}", "rightJoint1Segment{segment}"],
    ["leftJoint2Segment{segment}", "rightJoint2Segment{segment}"],
  ], [joint]);
  const front = A.ref("segments", "front", key);

  return A.assemble({
    base: "ground",
    uses: { ground: A.use(ground) },
    ports: { base: A.ref("ground", "base") },
    joins: {},
    groups: [{
      count, index: "segment", first: 2, extra: -1,
      atFirst: {
        totalKg: massKg,
        childPorts: { ground: { headMount: partPort([0, standH, 0], "support") } },
        uses: {
          head: A.use(head),
          leftFeeler: A.use(makeFeeler()),
          rightFeeler: A.use(makeFeeler()),
          segments: A.repeat(A.use(segmentUnit), []),
        },
        joins: {
          headMount: A.fixed(A.ref("ground", "headMount"), A.ref("head", "front")),
          leftFeelerJoint1: A.hinge(A.ref("head", "leftFeelerRoot"), A.ref("leftFeeler", "root"), [-60, 60]),
          rightFeelerJoint1: A.hinge(A.ref("head", "rightFeelerRoot"), A.ref("rightFeeler", "root"), [-60, 60]),
          [joint]: A.hinge(A.ref("head", "back"), front, [negBend, bend]),
        },
        controls: {
          leftFeelerJoint1: { joint: "leftFeelerJoint1" },
          rightFeelerJoint1: { joint: "rightFeelerJoint1" },
          [joint]: { joint },
        },
        ports: {
          leftFeelerTip: A.ref("leftFeeler", "tip"),
          rightFeelerTip: A.ref("rightFeeler", "tip"),
        },
        rig: {
          symmetries: [declareMirrorSymmetry(
            [["leftFeelerJoint1", "rightFeelerJoint1"]], ["leftFeelerJoint1", "rightFeelerJoint1"],
          )],
        },
      },
      afterFirst: {
        joins: {
          [joint]: A.hinge(A.ref("segments", "back", "seg-{segment.previous}"), front, [negBend, bend]),
        },
        controls: { [joint]: { joint } },
      },
      each: {
        copies: { segments: [{ key }] },
        controls: {
          "leftJoint1Segment{segment}": A.ref("segments", "leftJoint1", key),
          "leftJoint2Segment{segment}": A.ref("segments", "leftJoint2", key),
          "rightJoint1Segment{segment}": A.ref("segments", "rightJoint1", key),
          "rightJoint2Segment{segment}": A.ref("segments", "rightJoint2", key),
        },
        ports: feet,
        sites: feet,
        symmetries: { mirror: { parts: mirror.parts, values: mirror.values } },
      },
      atLast: { ports: { tail: A.ref("segments", "back", key) } },
    }],
  });
}
