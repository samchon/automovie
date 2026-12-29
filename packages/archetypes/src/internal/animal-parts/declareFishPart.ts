import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { builtCount } from "../authored-measures/builtCount";
import { statedCounts } from "../part-templates/statedCounts";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FISH_COLORS } from "../fish-geometry/FISH_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative fish assembly along `-Z` from snout to caudal fin.
 *
 * Declares authored sections, pectoral hinges, dorsal fin, and stated caudal spread directly
 * without computing floor support offsets or clamping tail lobes (remediating legacy H5).
 */
export function declareFishPart(input: {
  readonly length?: PartMeasure;
  readonly peduncle?: PartMeasure;
  readonly sections?: readonly { readonly width: PartMeasure; readonly depth: PartMeasure }[];
  readonly caudalSpread?: PartMeasure;
  readonly dorsalHeight?: PartMeasure;
  readonly pectoralLength?: PartMeasure;
  readonly finThickness?: PartMeasure;
  readonly bend?: PartMeasure;
  readonly finBeat?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.25;
  const peduncle = input.peduncle ?? 0.21;
  const sections = input.sections ?? [
    { width: 0.012, depth: 0.022 },
    { width: 0.025, depth: 0.046 },
    { width: 0.038, depth: 0.07 },
    { width: 0.034, depth: 0.062 },
    { width: 0.027, depth: 0.049 },
    { width: 0.019, depth: 0.037 },
    { width: 0.014, depth: 0.025 },
  ];
  const caudalSpread = input.caudalSpread ?? 0.076;
  const dorsalHeight = input.dorsalHeight ?? 0.025;
  const pectoralLength = input.pectoralLength ?? 0.025;
  const finThickness = input.finThickness ?? 0.002;
  const bend = input.bend ?? 28;
  const finBeat = input.finBeat ?? 35;
  const massKg: number = input.massKg ?? 0.22;
  const material: string = input.material ?? "scale";

  if (!builtCount(sections.length, 2))
    return statedCounts(A.assemble({
      base: "anchor",
      uses: { anchor: A.use(A.frame({ base: partPort([0, 0, 0], "base") })) },
      joins: {},
      ports: { base: A.ref("anchor", "base") },
    }), "fish", {
      sections: { count: sections.length, least: 2, reason: "Two sections bound the first link." },
    });
  const count = sections.length - 1;
  const segLen = scaled(1 / count, peduncle);

  const bodyChain = declareSegmentChainPart({
    segments: Array.from({ length: count }, (_, i) => {
      const a = sections[i]!;
      const b = sections[i + 1]!;
      return {
        key: `body${i + 1}`,
        length: segLen,
        frontRadius: scaled(0.5, a.depth),
        backRadius: scaled(0.5, b.depth),
        widths: [scaled(0.5, a.width), scaled(0.5, b.width)] as const,
        // Local Y points towards the tail and local Z points up.
        mounts: {
          ...(i === (count === 1 ? 0 : 1) ? {
            dorsalMount: partPort([0, segLen, scaled(0.5, b.depth)], "support", PART_FRAMES.Y_TO_POS_Z),
          } : {}),
          ...(i === 0 ? {
            leftPectoralRoot: partPort([scaled(0.5, b.width), segLen, 0], "support", PART_FRAMES.Y_TO_NEG_Y),
            rightPectoralRoot: partPort([scaled(-0.5, b.width), segLen, 0], "support", PART_FRAMES.IDENTITY),
          } : {}),
        },
        share: 0.8 / count,
        color: i === 0 ? FISH_COLORS.head : FISH_COLORS.flanks,
        ...(i === 0 ? { drawing: input.drawing ?? ROUND_DRESSES.bar } : {}),
      };
    }),
    bend,
    totalKg: 0.8 * massKg,
    material,
    color: FISH_COLORS.flanks,
  });

  const tailLength = difference(length, peduncle);
  // Attached to `body.tail` whose local +Y runs along world -Z and +Z along world +Y.
  const caudalFin = A.leaf({
    element: {
      shape: { type: "box", width: finThickness, height: tailLength, depth: caudalSpread },
      material,
      color: FISH_COLORS.fins,
      weight: { type: "allocated", share: 0.08 },
    },
    ports: {
      base: partPort([0, scaled(-0.5, tailLength), 0], "base", PART_FRAMES.IDENTITY),
      tip: partPort([0, scaled(0.5, tailLength), 0], "support", PART_FRAMES.IDENTITY),
    },
    drawing: APPARATUS_DRESSES.sheetX,
  });

  const dorsalFin = A.leaf({
    element: {
      shape: { type: "box", width: finThickness, height: dorsalHeight, depth: scaled(1.5, segLen) },
      material,
      color: FISH_COLORS.fins,
      weight: { type: "allocated", share: 0.04 },
    },
    ports: {
      base: partPort([0, scaled(-0.5, dorsalHeight), 0], "base", PART_FRAMES.IDENTITY),
    },
    drawing: APPARATUS_DRESSES.sheetX,
  });

  const makePectoral = (side: 1 | -1): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: { type: "box", width: pectoralLength, height: finThickness, depth: scaled(0.6, pectoralLength) },
        material,
        color: FISH_COLORS.fins,
        weight: { type: "allocated", share: 0.04 },
      },
      ports: {
        root: partPort(
          [scaled(-0.5 * side, pectoralLength), 0, 0],
          "base",
          side === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
        ),
        tip: partPort([scaled(0.5 * side, pectoralLength), 0, 0], "support"),
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });

  const anchor = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyMount: partPort([0, 0, 0], "support", PART_FRAMES.IDENTITY),
  });

  const negBeat = scaled(-1, finBeat);
  const uses: Record<string, IAutoMoviePartUse> = {
    anchor: A.use(anchor),
    body: A.use(bodyChain),
    caudal: A.use(caudalFin),
    dorsal: A.use(dorsalFin),
    leftPectoral: A.use(makePectoral(1)),
    rightPectoral: A.use(makePectoral(-1)),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    bodyMount: A.fixed(A.ref("anchor", "bodyMount"), A.ref("body", "base")),
    caudalMount: A.fixed(A.ref("body", "tail"), A.ref("caudal", "base")),
    dorsalMount: A.fixed(A.ref("body", "dorsalMount"), A.ref("dorsal", "base")),
    leftPectoral: A.hinge(A.ref("body", "leftPectoralRoot"), A.ref("leftPectoral", "root"), [negBeat, finBeat]),
    rightPectoral: A.hinge(A.ref("body", "rightPectoralRoot"), A.ref("rightPectoral", "root"), [negBeat, finBeat]),
  };

  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    leftPectoral: { joint: "leftPectoral" },
    rightPectoral: { joint: "rightPectoral" },
  };
  for (let i: number = 1; i < count; i += 1) {
    const seg: string = `segment${i}`;
    controls[seg] = A.ref("body", seg);
  }

  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("body", "body1Rest"),
  };

  return A.assemble({
    base: "anchor",
    uses,
    joins,
    ports: {
      base: A.ref("anchor", "base"),
      leftPectoralTip: A.ref("leftPectoral", "tip"),
      rightPectoralTip: A.ref("rightPectoral", "tip"),
      dorsalRoot: A.ref("body", "dorsalMount"),
      tailTip: A.ref("caudal", "tip"),
    },
    controls,
    sites,
    totalKg: massKg,
    rig: {
      symmetries: [
        declareMirrorSymmetry(
          [["leftPectoral", "rightPectoral"]],
          Array.from({ length: count - 1 }, (_, i) => `segment${i + 1}`),
        ),
      ],
    },
  });
}
