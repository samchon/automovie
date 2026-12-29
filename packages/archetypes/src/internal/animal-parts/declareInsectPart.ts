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
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import { INSECT_COLORS } from "../insect-geometry/INSECT_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { statedCounts } from "../part-templates/statedCounts";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareLimbChainPart } from "./declareLimbChainPart";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative insect assembly with head, thorax, abdomen, three pairs of articulated legs,
 * configurable wing pairs (0 for ant, 1 for bee, 2 for dragonfly), and sagittal symmetry.
 */
export function declareInsectPart(input: {
  readonly length?: PartMeasure;
  readonly massKg?: number;
  readonly wingPairs?: number;
  readonly legPairs?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.014;
  const massKg: number = input.massKg ?? 0.0001;
  const counts = {
    wingPairs: { count: input.wingPairs ?? 1, least: 0, reason: "An insect can be wingless." },
    legPairs: { count: input.legPairs ?? 3, least: 1, reason: "Walking legs come in pairs." },
  };
  const wingPairs: number = builtCount(counts.wingPairs.count, counts.wingPairs.least);
  const legPairs: number = builtCount(counts.legPairs.count, counts.legPairs.least);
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

  const ground = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyOrigin: partPort([0, standH, 0], "support", PART_FRAMES.IDENTITY),
  });

  const thoraxPorts: Record<string, ReturnType<typeof partPort>> = {
    center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    headRoot: partPort([0, 0, thoraxR], "support", PART_FRAMES.IDENTITY),
    abdomenRoot: partPort([0, 0, scaled(-1, thoraxR)], "support", PART_FRAMES.Y_TO_NEG_Z),
  };
  for (let i: number = 1; i <= legPairs; i += 1) {
    const zShare: number = 0.6 - ((i - 1) / Math.max(1, legPairs - 1)) * 1.2;
    thoraxPorts[`leftLeg${i}Root`] = partPort([thoraxR, scaled(-0.5, thoraxR), scaled(zShare, thoraxR)], "support", PART_FRAMES.IDENTITY);
    thoraxPorts[`rightLeg${i}Root`] = partPort([scaled(-1, thoraxR), scaled(-0.5, thoraxR), scaled(zShare, thoraxR)], "support", PART_FRAMES.IDENTITY);
  }
  for (let i: number = 1; i <= wingPairs; i += 1) {
    const zShare: number = wingPairs === 1 ? 0 : 0.4 - ((i - 1) / Math.max(1, wingPairs - 1)) * 0.8;
    thoraxPorts[`leftWing${i}Root`] = partPort([thoraxR, scaled(0.6, thoraxR), scaled(zShare, thoraxR)], "support", PART_FRAMES.Y_TO_POS_Z);
    thoraxPorts[`rightWing${i}Root`] = partPort([scaled(-1, thoraxR), scaled(0.6, thoraxR), scaled(zShare, thoraxR)], "support", PART_FRAMES.Y_TO_NEG_Z);
  }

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
  const sites: Record<string, IAutoMoviePartRef> = {};
  const pairs: [string, string][] = [];

  for (let i: number = 1; i <= legPairs; i += 1) {
    for (const side of ["left", "right"] as const) {
      const k: string = `${side}Leg${i}`;
      uses[k] = A.use(
        declareLimbChainPart({
          material,
          color: INSECT_COLORS.limbs,
          bones: [
            {
              key: "femur", jointName: `${k}Joint1`, length: legLen,
              drop: -0.04 / 0.26, toward: side,
              radius: legR, range: [-50, 50], share: 0.01,
            },
            {
              key: "tibia", jointName: `${k}Joint2`, length: legLen,
              drop: 0.235 / 0.26, toward: side,
              radius: scaled(0.75, legR), range: [-90, 20], share: 0.008,
            },
          ],
        }),
      );
      joins[`${k}Mount`] = A.fixed(A.ref("thorax", `${k}Root`), A.ref(k, "base"));
      controls[`${k}Joint1`] = A.ref(k, `${k}Joint1`);
      controls[`${k}Joint2`] = A.ref(k, `${k}Joint2`);
      ports[k] = A.ref(k, "tip");
      sites[k] = A.ref(k, "foot");
    }
    pairs.push(
      [`leftLeg${i}Joint1`, `rightLeg${i}Joint1`],
      [`leftLeg${i}Joint2`, `rightLeg${i}Joint2`],
      [`leftLeg${i}`, `rightLeg${i}`],
    );
  }

  for (let i: number = 1; i <= wingPairs; i += 1) {
    const suffix: string = wingPairs === 1 ? "Wing" : `Wing${i}`;
    const leftName: string = `left${suffix}`;
    const rightName: string = `right${suffix}`;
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
            [scaled(-0.5 * dir, wingSpan), 0, 0],
            "base",
            dir === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
          ),
          tip: partPort([scaled(0.5 * dir, wingSpan), 0, 0], "support"),
        },
        drawing: APPARATUS_DRESSES.sheetY,
      });
    uses[leftName] = A.use(makeBlade(1));
    uses[rightName] = A.use(makeBlade(-1));
    joins[leftName] = A.hinge(A.ref("thorax", `leftWing${i}Root`), A.ref(leftName, "root"), [-45, 90]);
    joins[rightName] = A.hinge(A.ref("thorax", `rightWing${i}Root`), A.ref(rightName, "root"), [-45, 90]);
    ports[`${leftName}Tip`] = A.ref(leftName, "tip");
    ports[`${rightName}Tip`] = A.ref(rightName, "tip");
    controls[leftName] = { joint: leftName };
    controls[rightName] = { joint: rightName };
    pairs.push([leftName, rightName]);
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
  return statedCounts(assembly, "insect", counts);
}
