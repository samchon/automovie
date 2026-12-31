import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeHalter } from "../../../../templates/animals/AutoMovieArchetypeHalter";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { HALTER_COLORS } from "../tack/HALTER_COLORS";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypeBlock } from "../../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative equid halter assembly with noseband, cheek straps, hinged unbuckling crown (`open`),
 * head `seat` site, and carrying `grip` site.
 */
export function declareHalterPart(
  input: AutoMovieArchetypeHalter.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 0.55;
  const radius = input.radius ?? 0.11;
  const strapWidth = input.strapWidth ?? 0.025;
  const strapThickness = input.strapThickness ?? 0.004;
  const openAngle = input.openAngle ?? 120;
  const massKg = input.massKg ?? 0.65;
  const material: string = input.material ?? "leather";

  const outerR = sum(radius, strapThickness);
  const crownSpan = scaled(2, outerR);
  const cheek = sum(radius, scaled(0.5, strapThickness));
  const nose = scaled(input.noseband ?? 0.65, length);
  const half = scaled(0.5, strapWidth);
  const base = partPort([0, 0, 0], "base");
  const strap = (width: PartMeasure, height: PartMeasure, depth: PartMeasure): IAutoMoviePartLeaf => {
    const block = AutoMovieArchetypeBlock.part({
      width,
      height,
      depth,
      matter: {
        material,
        color: HALTER_COLORS.strap,
        weight: { type: "allocated", share: 0.08 },
      },
    });
    return { ...block, ports: { base } };
  };
  const side = strap(strapThickness, strapWidth, scaled(2, radius));
  const cheekStrap = strap(strapThickness, difference(nose, strapWidth), strapWidth);
  const buckleBlock = AutoMovieArchetypeBlock.part({
    width: strapWidth,
    height: strapWidth,
    depth: strapThickness,
    matter: {
      material: "steel",
      color: HALTER_COLORS.buckle,
      weight: { type: "allocated", share: 0.05 },
    },
  });
  const buckle: IAutoMoviePartLeaf = { ...buckleBlock, ports: { base } };

  const frame = AutoMovieArchetypePart.frame(
    {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      nosebandMount: partPort([0, nose, 0], "support", PART_FRAMES.IDENTITY),
      crownHinge: partPort([scaled(-1, outerR), 0, scaled(-1, cheek)], "support"),
      ventral: partPort([0, 0, cheek], "support"),
      left: partPort([cheek, 0, 0], "support"),
      right: partPort([scaled(-1, cheek), 0, 0], "support"),
      leftCheek: partPort([cheek, scaled(0.5, nose), 0], "support"),
      rightCheek: partPort([scaled(-1, cheek), scaled(0.5, nose), 0], "support"),
    },
    {
      seat: {
        frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
        holds: { turnY: { type: "open" } },
        surface: { type: "round", radius },
      },
    },
  );

  const noseTurned = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: scaled(-0.5, strapWidth), radius: outerR, bore: radius },
      { y: scaled(0.5, strapWidth), radius: outerR, bore: radius },
    ],
    matter: {
      material,
      color: HALTER_COLORS.strap,
      weight: { type: "allocated", share: 0.4 },
    },
    drawing: input.drawing ?? dressOf(TACK_DRESSES.hobble, "leftCuff"),
  });
  const noseband: IAutoMoviePartLeaf = {
    ...noseTurned,
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      leadRing: partPort([0, 0, scaled(-1, outerR)], "support", PART_FRAMES.Y_TO_NEG_Z),
    },
  };

  const crownBlock = AutoMovieArchetypeBlock.part({
    width: crownSpan,
    height: strapWidth,
    depth: strapThickness,
    matter: {
      material,
      color: HALTER_COLORS.strap,
      weight: { type: "allocated", share: 0.15 },
    },
    drawing: APPARATUS_DRESSES.sheetZ,
  });
  const crown: IAutoMoviePartLeaf = {
    ...crownBlock,
    ports: {
      buckle: partPort([difference(outerR, half), 0, scaled(-1, strapThickness)], "support"),
      hinge: partPort([scaled(-0.5, crownSpan), 0, 0], "base", PART_FRAMES.IDENTITY),
    },
    sites: {
      grip: {
        frame: { xyz: [0, 0, scaled(-0.5, strapThickness)], xyzw: PART_FRAMES.Y_TO_NEG_Z },
        holds: {},
        surface: { type: "rectangle", width: crownSpan, depth: strapWidth },
      },
    },
  };

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      noseband: AutoMovieArchetypePart.use(noseband),
      crown: AutoMovieArchetypePart.use(crown),
      left: AutoMovieArchetypePart.use(side),
      right: AutoMovieArchetypePart.use(side),
      ventral: AutoMovieArchetypePart.use(strap(crownSpan, strapWidth, strapThickness)),
      leftCheek: AutoMovieArchetypePart.use(cheekStrap),
      rightCheek: AutoMovieArchetypePart.use(cheekStrap),
      buckle: AutoMovieArchetypePart.use(buckle),
    },
    joins: {
      ...Object.fromEntries(["left", "right", "ventral", "leftCheek", "rightCheek"].map((name) =>
        [name, AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", name), AutoMovieArchetypePart.ref(name, "base"))])),
      buckle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("crown", "buckle"), AutoMovieArchetypePart.ref("buckle", "base")),
      nosebandMount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "nosebandMount"), AutoMovieArchetypePart.ref("noseband", "base")),
      open: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "crownHinge"), AutoMovieArchetypePart.ref("crown", "hinge"), [0, openAngle]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      leadRing: AutoMovieArchetypePart.ref("noseband", "leadRing"),
    },
    controls: {
      open: { joint: "open" },
    },
    sites: {
      seat: AutoMovieArchetypePart.ref("frame", "seat"),
      grip: AutoMovieArchetypePart.ref("crown", "grip"),
    },
    totalKg: massKg,
  });
}
