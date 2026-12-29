import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartCopy,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { MYRIAPOD_COLORS } from "../myriapod-geometry/MYRIAPOD_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { statedCounts } from "../part-templates/statedCounts";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative myriapod (centipede) assembly using keyed `A.repeat` body segments
 * with articulated segment hinges, paired feelers, and paired walking legs.
 */
export function declareMyriapodPart(input: {
  readonly length?: PartMeasure;
  readonly massKg?: number;
  readonly segments?: number;
  readonly bend?: PartMeasure;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.18;
  const massKg: number = input.massKg ?? 0.04;
  const counts = {
    segments: { count: input.segments ?? 12, least: 2, reason: "A head and a legged segment form the body." },
  };
  const segments: number = builtCount(counts.segments.count, counts.segments.least);
  if (segments === 0) {
    // Even the head takes its length from the division into segments.
    const ground = A.frame({ base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY) });
    return statedCounts(
      A.assemble({
        base: "ground",
        uses: { ground: A.use(ground) },
        joins: {},
        ports: { base: A.ref("ground", "base") },
      }),
      "myriapod",
      counts,
    );
  }
  const bend = input.bend ?? 30;
  const material: string = input.material ?? "chitin";

  const segLen = scaled(1 / segments, length);
  const radius = scaled(0.42, segLen);
  const legLen = scaled(0.55, segLen);
  const legR = scaled(0.1, segLen);
  const negBend = scaled(-1, bend);

  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    headMount: partPort([0, scaled(0.9, segLen), 0], "support", PART_FRAMES.IDENTITY),
  });

  const head = A.leaf({
    element: {
      shape: { type: "box", width: scaled(2, radius), height: scaled(1.2, radius), depth: segLen },
      material,
      color: MYRIAPOD_COLORS.body,
      weight: { type: "allocated", share: 1 / segments },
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
      weight: { type: "allocated", share: 0.8 / segments },
    },
    ports: {
      front: partPort([0, 0, scaled(0.5, segLen)], "base", PART_FRAMES.IDENTITY),
      back: partPort([0, 0, scaled(-0.5, segLen)], "support", PART_FRAMES.IDENTITY),
      leftLegRoot: partPort([radius, scaled(-0.2, radius), 0], "support", PART_FRAMES.IDENTITY),
      rightLegRoot: partPort([scaled(-1, radius), scaled(-0.2, radius), 0], "support", PART_FRAMES.IDENTITY),
    },
    drawing: APPARATUS_DRESSES.sheetY,
  });

  const leftLeg = declareLimbChainPart({
    material,
    color: MYRIAPOD_COLORS.limbs,
    bones: [
      {
        key: "hip", jointName: "leftJoint1", length: legLen,
        drop: 0.24 / 0.55, toward: "left",
        radius: legR, range: [-45, 45], share: 0.04 / segments,
      },
      {
        key: "knee", jointName: "leftJoint2", length: legLen,
        drop: 0.506 / 0.55, toward: "left",
        radius: scaled(0.7, legR), range: [-80, 20], share: 0.04 / segments,
      },
    ],
  });
  const rightLeg = declareLimbChainPart({
    material,
    color: MYRIAPOD_COLORS.limbs,
    bones: [
      {
        key: "hip", jointName: "rightJoint1", length: legLen,
        drop: 0.24 / 0.55, toward: "right",
        radius: legR, range: [-45, 45], share: 0.04 / segments,
      },
      {
        key: "knee", jointName: "rightJoint2", length: legLen,
        drop: 0.506 / 0.55, toward: "right",
        radius: scaled(0.7, legR), range: [-80, 20], share: 0.04 / segments,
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

  const tailCount: number = segments - 1;
  const copies: readonly IAutoMoviePartCopy[] = Array.from(
    { length: tailCount },
    (_, i): IAutoMoviePartCopy => ({ key: `seg-${i + 2}` }),
  );

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: A.use(ground),
    head: A.use(head),
    leftFeeler: A.use(makeFeeler()),
    rightFeeler: A.use(makeFeeler()),
    segments: A.repeat(A.use(segmentUnit), copies),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    headMount: A.fixed(A.ref("ground", "headMount"), A.ref("head", "front")),
    leftFeelerJoint1: A.hinge(A.ref("head", "leftFeelerRoot"), A.ref("leftFeeler", "root"), [-60, 60]),
    rightFeelerJoint1: A.hinge(A.ref("head", "rightFeelerRoot"), A.ref("rightFeeler", "root"), [-60, 60]),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    leftFeelerJoint1: { joint: "leftFeelerJoint1" },
    rightFeelerJoint1: { joint: "rightFeelerJoint1" },
  };

  const feet: Record<string, IAutoMoviePartRef> = {};
  const pairs: [string, string][] = [["leftFeelerJoint1", "rightFeelerJoint1"]];
  const opposed = Object.keys(controls);
  for (let i: number = 0; i < copies.length; i += 1) {
    const key: string = copies[i]!.key;
    const jointName: string = `segment${i + 2}`;
    const fromRef = i === 0 ? A.ref("head", "back") : A.ref("segments", "back", copies[i - 1]!.key);
    joins[jointName] = A.hinge(fromRef, A.ref("segments", "front", key), [negBend, bend]);
    controls[jointName] = { joint: jointName };
    opposed.push(jointName);
    for (const side of ["left", "right"]) {
      feet[`${side}Foot${i + 2}`] = A.ref("segments", `${side}Foot`, key);
      for (const joint of ["Joint1", "Joint2"])
        controls[`${side}${joint}Segment${i + 2}`] = A.ref("segments", side + joint, key);
    }
    for (const suffix of [`Foot${i + 2}`, `Joint1Segment${i + 2}`, `Joint2Segment${i + 2}`])
      pairs.push([`left${suffix}`, `right${suffix}`]);
  }

  const assembly: IAutoMoviePartAssembly = A.assemble({
    base: "ground",
    uses,
    joins,
    ports: {
      base: A.ref("ground", "base"),
      ...feet,
      leftFeelerTip: A.ref("leftFeeler", "tip"),
      rightFeelerTip: A.ref("rightFeeler", "tip"),
      tail: A.ref("segments", "back", copies[copies.length - 1]!.key),
    },
    controls,
    sites: feet,
    totalKg: massKg,
    rig: { symmetries: [declareMirrorSymmetry(pairs, opposed)] },
  });
  return statedCounts(assembly, "myriapod", counts);
}
