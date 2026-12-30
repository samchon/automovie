import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { sum } from "../authored-measures/sum";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import { INSECT_COLORS } from "../insect-geometry/INSECT_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { walkingLegPairs } from "./walkingLegPairs";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/** A grounded thorax with independently counted pairs of walking legs and wings. */
export function declareInsectPart(
  input: AutoMovieArchetypeInsect.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.014;
  const massKg = input.massKg ?? 0.0001;
  const material: string = input.material ?? "chitin";

  const thoraxR = scaled(0.14, length);
  const headR = scaled(0.11, length);
  const abdomenLen = scaled(0.48, length);
  const standH = scaled(0.28, length);
  const legLen = scaled(0.26, length);
  const legR = scaled(0.02, length);
  const wingSpan = scaled(0.55, length);
  const wingChord = scaled(0.18, length);
  const wingThick = scaled(0.006, length);

  const hip = scaled(-0.5, thoraxR);
  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standH, 0], "support", PART_FRAMES.IDENTITY),
  });

  const thoraxPorts: Record<string, ReturnType<typeof partPort>> = {
    center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    headRoot: partPort([0, 0, thoraxR], "support", PART_FRAMES.IDENTITY),
    abdomenRoot: partPort([0, 0, scaled(-1, thoraxR)], "support", PART_FRAMES.Y_TO_NEG_Z),
  };

  const thorax = A.leaf({
    element: {
      shape: { type: "sphere", radius: thoraxR },
      material,
      color: INSECT_COLORS.body,
      weight: { type: "allocated", share: 0.35 },
    },
    ports: thoraxPorts,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });

  const head = A.leaf({
    element: {
      shape: { type: "sphere", radius: headR },
      material,
      color: INSECT_COLORS.body,
      weight: { type: "allocated", share: 0.15 },
    },
    ports: { base: partPort([0, 0, scaled(-1, headR)], "base", PART_FRAMES.IDENTITY) },
  });

  const abdomen = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: scaled(0.95, thoraxR), inner: 0 },
          { y: scaled(0.5, abdomenLen), outer: scaled(1.1, thoraxR), inner: 0 },
          { y: abdomenLen, outer: scaled(0.2, thoraxR), inner: 0 },
        ],
      },
      material,
      color: INSECT_COLORS.abdomen,
      weight: { type: "allocated", share: 0.35 },
    },
    ports: { base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY) },
    drawing: turnedForm([
      [0.72, 0],
      [0.95, 0.2],
      [1, 0.5],
      [0.82, 0.78],
      [0.45, 0.93],
      [0.15, 1],
    ]),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    ground: A.use(ground),
    thorax: A.use(thorax),
    head: A.use(head),
    abdomen: A.use(abdomen),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    thoraxMount: A.fixed(A.ref("ground", "bodyOrigin"), A.ref("thorax", "center")),
    headMount: A.fixed(A.ref("thorax", "headRoot"), A.ref("head", "base")),
    abdomenMount: A.fixed(A.ref("thorax", "abdomenRoot"), A.ref("abdomen", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: A.ref("ground", "base") };
  const makeWalkingLeg = (side: "left" | "right"): IAutoMoviePartAssembly => {
    const k = side + "Leg{pair}";
    return declareLimbChainPart({
      height: sum(standH, hip),
      material,
      color: INSECT_COLORS.limbs,
      bones: [
        {
          key: "femur", jointName: `${k}Joint1`, length: legLen,
          drop: scaled(-0.04, length), toward: side,
          radius: legR, range: [-50, 50], share: 0.01,
        },
        {
          key: "tibia", jointName: `${k}Joint2`, length: legLen,
          drop: "ground", toward: side,
          radius: scaled(0.75, legR), range: [-90, 20], share: 0.008,
        },
      ],
    });
  };
  const makeBlade = (dir: 1 | -1): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: wingSpan, height: wingThick, depth: wingChord },
        material: "wing",
        color: INSECT_COLORS.wings,
        weight: { type: "allocated", share: 0.01 },
      },
      ports: {
        root: partPort(
          [scaled(-0.5, scaled(dir, wingSpan)), 0, 0],
          "base",
          dir === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
        ),
        tip: partPort([scaled(0.5, scaled(dir, wingSpan)), 0, 0], "support"),
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });
  const wings = input.wingPairs ?? 1;
  const several = { operator: ">", left: wings, right: 1 } as const;
  const step = M.over({ dimension: "{wing.previous}" }, M.most(1, M.less({ dimension: "{wing.count}" }, 1)));
  const row = { operator: ">", left: { dimension: "{wing.count}" }, right: 1 } as const;
  const z = M.times(M.less(M.times(0.4, row), M.times(0.8, step)), thoraxR);
  const wingGroup = (
    wing: string,
    enabled: IAutoMoviePartAssembly.IGroup["enabled"],
  ): IAutoMoviePartAssembly.IGroup => {
    const left = "left" + wing;
    const right = "right" + wing;
    return {
      enabled,
      count: { name: "wingPairs", value: wings, least: 0, most: MOST_COPIES, reason: "An insect can be wingless." },
      index: "wing",
      first: 1,
      each: {
        childPorts: {
          thorax: {
            "leftWing{wing}Root": partPort([thoraxR, scaled(0.6, thoraxR), z], "support", PART_FRAMES.Y_TO_POS_Z),
            "rightWing{wing}Root": partPort([scaled(-1, thoraxR), scaled(0.6, thoraxR), z], "support", PART_FRAMES.Y_TO_NEG_Z),
          },
        },
        uses: { [left]: A.use(makeBlade(1)), [right]: A.use(makeBlade(-1)) },
        joins: {
          [left]: A.hinge(A.ref("thorax", "leftWing{wing}Root"), A.ref(left, "root"), [-45, 90]),
          [right]: A.hinge(A.ref("thorax", "rightWing{wing}Root"), A.ref(right, "root"), [-45, 90]),
        },
        ports: { [left + "Tip"]: A.ref(left, "tip"), [right + "Tip"]: A.ref(right, "tip") },
        controls: { [left]: { joint: left }, [right]: { joint: right } },
        symmetries: { mirror: { parts: declareMirrorSymmetry([[left, right]]).parts } },
      },
    };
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
        count: input.legPairs ?? 3, body: "thorax", side: thoraxR,
        height: hip, front: scaled(0.6, thoraxR),
        left: makeWalkingLeg("left"), right: makeWalkingLeg("right"),
      }),
      wingGroup("Wing", difference<never>(1, several)),
      wingGroup("Wing{wing}", several),
    ],
  });
}
