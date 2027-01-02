import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
} from "@automovie/interface";

import type { AutoMovieArchetypeFish } from "../../../../templates/animals/AutoMovieArchetypeFish";
import { AutoMovieArchetypeChain } from "../../../../templates/mechanisms/AutoMovieArchetypeChain";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FISH_COLORS } from "../fish-geometry/FISH_COLORS";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypeOutline } from "../../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../../primitives/shapes/AutoMovieArchetypePlate";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";
import { profiledAnimalPart } from "./profiledAnimalPart";
import { declareSegmentChainPart } from "./declareSegmentChainPart";

/**
 * Pure declarative fish assembly along `-Z` from snout to caudal fin.
 *
 * The reference supplies only the sections and fin sizes the author omits.
 */
import { FISH_REFERENCE } from "./FISH_REFERENCE";

export function declareFishPart(
  input: AutoMovieArchetypeFish.IPartParams = {},
  reference: typeof FISH_REFERENCE = FISH_REFERENCE,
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
  const specimenWithoutMass: boolean = input.sizes === "specimen" && input.massKg === undefined;
  const massKg = input.massKg ?? 0.22;
  const material: string = input.material ?? "scale";

  const ends = sections.slice(1);
  const count = ends.length;
  const segLen: PartMeasure = { operator: "/", left: peduncle, right: count };
  const defaultDorsal: number = count > 1 ? 1 : 0;
  const maxDorsal: number = count > 1 ? count - 1 : 1;
  const dorsalIndex: number = input.dorsal === undefined
    ? defaultDorsal
    : input.dorsal >= 1 && input.dorsal <= maxDorsal
      ? input.dorsal - 1
      : -1;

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
          ...(i === dorsalIndex ? {
            dorsalMount: partPort([0, segLen, scaled(0.5, b.depth)], "support", PART_FRAMES.Y_TO_POS_Z),
          } : {}),
          ...(i === 0 ? {
            leftPectoralRoot: partPort([scaled(0.5, b.width), segLen, 0], "support", PART_FRAMES.Y_TO_NEG_Y),
            rightPectoralRoot: partPort([scaled(-0.5, b.width), segLen, 0], "support", PART_FRAMES.IDENTITY),
          } : {}),
        },
        share: MEASURE.over(0.8, count),
        color: i === 0 ? FISH_COLORS.head : FISH_COLORS.flanks,
        ...(i === 0 ? { drawing: input.drawing ?? ROUND_DRESSES.bar } : {}),
      };
    }),
    bend,
    ...(specimenWithoutMass ? {} : { totalKg: scaled(0.8, massKg) }),
    material,
    color: FISH_COLORS.flanks,
  });

  const tailLength = difference(length, peduncle);
  // Attached to `body.tail` whose local +Y runs along world -Z and +Z along world +Y.
  const caudalPlate = AutoMovieArchetypePlate.part({
    outline: AutoMovieArchetypeOutline.rectangle({ width: finThickness, height: tailLength }),
    thickness: caudalSpread,
    matter: {
      material,
      color: FISH_COLORS.fins,
      weight: { type: "allocated", share: 0.08 },
    },
    drawing: APPARATUS_DRESSES.sheetX,
  });
  const caudalFin: IAutoMoviePartLeaf = {
    ...caudalPlate,
    ports: {
      ...caudalPlate.ports,
      base: partPort([0, scaled(-0.5, tailLength), 0], "base", PART_FRAMES.IDENTITY),
      tip: partPort([0, scaled(0.5, tailLength), 0], "support", PART_FRAMES.IDENTITY),
    },
  };

  const dorsalPlate = AutoMovieArchetypePlate.part({
    outline: AutoMovieArchetypeOutline.rectangle({ width: finThickness, height: dorsalHeight }),
    thickness: scaled(1.5, segLen),
    matter: {
      material,
      color: FISH_COLORS.fins,
      weight: { type: "allocated", share: 0.04 },
    },
    drawing: APPARATUS_DRESSES.sheetX,
  });
  const dorsalFin: IAutoMoviePartLeaf = {
    ...dorsalPlate,
    ports: {
      ...dorsalPlate.ports,
      base: partPort([0, scaled(-0.5, dorsalHeight), 0], "base", PART_FRAMES.IDENTITY),
    },
  };

  const makePectoral = (side: 1 | -1): IAutoMoviePartLeaf => {
    const plate = AutoMovieArchetypePlate.part({
      outline: AutoMovieArchetypeOutline.rectangle({ width: pectoralLength, height: finThickness }),
      thickness: scaled(0.6, pectoralLength),
      matter: {
        material,
        color: FISH_COLORS.fins,
        weight: { type: "allocated", share: 0.04 },
      },
      drawing: APPARATUS_DRESSES.sheetY,
    });
    return {
      ...plate,
      ports: {
        ...plate.ports,
        root: partPort(
          [scaled(-0.5, scaled(side, pectoralLength)), 0, 0],
          "base",
          side === 1 ? PART_FRAMES.Y_TO_POS_Z : PART_FRAMES.Y_TO_NEG_Z,
        ),
        tip: partPort([scaled(0.5, scaled(side, pectoralLength)), 0, 0], "support"),
      },
    };
  };

  const anchor = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    bodyMount: partPort([0, 0, 0], "support", PART_FRAMES.IDENTITY),
  });

  const negBeat = scaled(-1, finBeat);
  const growth = AutoMovieArchetypeChain.growth({ base: "anchor", body: anchor }, {
    body: {
      part: bodyChain, at: AutoMovieArchetypePart.ref("anchor", "bodyMount"),
      demand: { mount: "base" }, joinName: "bodyMount",
    },
    caudal: {
      part: caudalFin, at: AutoMovieArchetypePart.ref("body", "tail"),
      demand: { mount: "base" }, joinName: "caudalMount",
    },
    dorsal: {
      part: dorsalFin, at: AutoMovieArchetypePart.ref("body", "dorsalMount"),
      demand: { mount: "base" }, joinName: "dorsalMount",
    },
    leftPectoral: {
      part: makePectoral(1), at: AutoMovieArchetypePart.ref("body", "leftPectoralRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
    rightPectoral: {
      part: makePectoral(-1), at: AutoMovieArchetypePart.ref("body", "rightPectoralRoot"),
      demand: { mount: "root" }, joint: { type: "hinge", range: [negBeat, finBeat] },
    },
  });
  const controls: Record<string, IAutoMoviePartAssembly.Control> = { ...growth.controls };
  for (let i: number = 1; i < count; i += 1) {
    const seg: string = `segment${i}`;
    controls[seg] = AutoMovieArchetypePart.ref("body", seg);
  }

  const sites: Record<string, IAutoMoviePartRef> = {
    rest: AutoMovieArchetypePart.ref("body", "body1Rest"),
  };

  return profiledAnimalPart(AutoMovieArchetypePart.assemble({
    ...growth,
    ...(input.dorsal === undefined
      ? {}
      : {
          counts: {
            dorsal: {
              count: input.dorsal,
              least: 1,
              most: count > 1 ? count - 1 : 1,
              reason: "The dorsal fin sits on an interior body segment.",
            },
          },
        }),
    ports: {
      base: AutoMovieArchetypePart.ref("anchor", "base"),
      leftPectoralTip: AutoMovieArchetypePart.ref("leftPectoral", "tip"),
      rightPectoralTip: AutoMovieArchetypePart.ref("rightPectoral", "tip"),
      dorsalRoot: AutoMovieArchetypePart.ref("body", "dorsalMount"),
      tailTip: AutoMovieArchetypePart.ref("caudal", "tip"),
    },
    controls,
    sites,
    ...(specimenWithoutMass ? {} : { totalKg: massKg }),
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
