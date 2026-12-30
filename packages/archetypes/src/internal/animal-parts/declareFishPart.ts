import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeChain as Chain } from "../../templates/AutoMovieArchetypeChain";
import { difference } from "../authored-measures/difference";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FISH_COLORS } from "../fish-geometry/FISH_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";
import { profiledAnimalPart } from "./profiledAnimalPart";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative fish assembly along `-Z` from snout to caudal fin.
 *
 * The reference supplies only the sections and fin sizes the author omits.
 */
export function declareFishPart(
  input: AutoMovieArchetypeFish.IPartParams,
  reference: typeof AutoMovieArchetypeFish.REFERENCE,
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.25;
  const peduncle = input.peduncle ?? reference.peduncle;
  const sections = input.sections ?? reference.sections;
  const caudalSpread = input.caudalSpread ?? reference.caudalSpread;
  const dorsalHeight = input.dorsalHeight ?? reference.dorsalHeight;
  const pectoralLength = input.pectoralLength ?? reference.pectoralLength;
  const finThickness = input.finThickness ?? reference.finThickness;
  const bend = input.bend ?? 28;
  const finBeat = input.finBeat ?? 35;
  const massKg = input.massKg ?? 0.22;
  const material: string = input.material ?? "scale";

  const ends = sections.slice(1);
  const count = ends.length;
  const segLen: PartMeasure = { operator: "/", left: peduncle, right: count };

  const bodyChain = declareSegmentChainPart({
    segments: ends.map((b, i) => {
      const a = sections[i]!;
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
        share: M.over(0.8, count),
        color: i === 0 ? FISH_COLORS.head : FISH_COLORS.flanks,
        ...(i === 0 ? { drawing: input.drawing ?? ROUND_DRESSES.bar } : {}),
      };
    }),
    bend,
    totalKg: scaled(0.8, massKg),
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
          [scaled(-0.5, scaled(side, pectoralLength)), 0, 0],
          "base",
          side === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
        ),
        tip: partPort([scaled(0.5, scaled(side, pectoralLength)), 0, 0], "support"),
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });

  const anchor = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyMount: partPort([0, 0, 0], "support", PART_FRAMES.IDENTITY),
  });

  const negBeat = scaled(-1, finBeat);
  const growth = Chain.growth({ base: "anchor", body: anchor }, {
    body: {
      part: bodyChain, at: A.ref("anchor", "bodyMount"),
      demand: { mount: "base" }, joinName: "bodyMount",
    },
    caudal: {
      part: caudalFin, at: A.ref("body", "tail"),
      demand: { mount: "base" }, joinName: "caudalMount",
    },
    dorsal: {
      part: dorsalFin, at: A.ref("body", "dorsalMount"),
      demand: { mount: "base" }, joinName: "dorsalMount",
    },
    leftPectoral: {
      part: makePectoral(1), at: A.ref("body", "leftPectoralRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
    rightPectoral: {
      part: makePectoral(-1), at: A.ref("body", "rightPectoralRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
  });
  const controls: Record<string, IAutoMoviePartAssembly.Control> = { ...growth.controls };
  for (let i: number = 1; i < count; i += 1) {
    const seg: string = `segment${i}`;
    controls[seg] = A.ref("body", seg);
  }

  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("body", "body1Rest"),
  };

  return profiledAnimalPart(A.assemble({
    ...growth,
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
          ends.slice(1).map((_, i) => `segment${i + 1}`),
        ),
      ],
    },
  }), { name: "sections", value: sections.length, least: 2, reason: "Two sections bound the first link." });
}
