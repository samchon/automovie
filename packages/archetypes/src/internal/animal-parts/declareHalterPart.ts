import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { HALTER_COLORS } from "../tack/HALTER_COLORS";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative equid halter assembly with noseband, cheek straps, hinged unbuckling crown (`open`),
 * head `seat` site, and carrying `grip` site.
 */
export function declareHalterPart(input: {
  readonly length?: PartMeasure;
  readonly radius?: PartMeasure;
  readonly strapWidth?: PartMeasure;
  readonly strapThickness?: PartMeasure;
  readonly openAngle?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.55;
  const radius = input.radius ?? 0.11;
  const strapWidth = input.strapWidth ?? 0.025;
  const strapThickness = input.strapThickness ?? 0.004;
  const openAngle = input.openAngle ?? 120;
  const massKg: number = input.massKg ?? 0.65;
  const material: string = input.material ?? "leather";

  const outerR = sum(radius, strapThickness);
  const crownSpan = scaled(2, outerR);
  const cheek = sum(radius, scaled(0.5, strapThickness));
  const nose = scaled(0.65, length);
  const half = scaled(0.5, strapWidth);
  const base = partPort([0, 0, 0], "base");
  const strap = (width: PartMeasure, height: PartMeasure, depth: PartMeasure) =>
    A.leaf({
      element: {
        shape: { type: "box", width, height, depth }, material,
        color: HALTER_COLORS.strap, weight: { type: "allocated", share: 0.08 },
      },
      ports: { base },
    });
  const side = strap(strapThickness, strapWidth, scaled(2, radius));
  const cheekStrap = strap(strapThickness, difference(nose, strapWidth), strapWidth);
  const buckle = A.leaf({
    element: {
      shape: { type: "box", width: strapWidth, height: strapWidth, depth: strapThickness },
      material: "steel", color: HALTER_COLORS.buckle, weight: { type: "allocated", share: 0.05 },
    },
    ports: { base },
  });

  const frame = A.frame(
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
        surface: { type: "round", radius },
      },
    },
  );

  const noseband = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-0.5, strapWidth), outer: outerR, inner: radius },
          { y: scaled(0.5, strapWidth), outer: outerR, inner: radius },
        ],
      },
      material,
      color: HALTER_COLORS.strap,
      weight: { type: "allocated", share: 0.4 },
    },
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      leadRing: partPort([0, 0, scaled(-1, outerR)], "support", PART_FRAMES.Y_TO_NEG_Z),
    },
    drawing: input.drawing ?? dressOf(TACK_DRESSES.hobble, "leftCuff"),
  });

  const crown = A.leaf({
    element: {
      shape: { type: "box", width: crownSpan, height: strapWidth, depth: strapThickness },
      material,
      color: HALTER_COLORS.strap,
      weight: { type: "allocated", share: 0.15 },
    },
    ports: {
      buckle: partPort([difference(outerR, half), 0, scaled(-1, strapThickness)], "support"),
      hinge: partPort([scaled(-0.5, crownSpan), 0, 0], "base", PART_FRAMES.IDENTITY),
    },
    sites: {
      grip: {
        frame: { xyz: [0, 0, scaled(-0.5, strapThickness)], xyzw: PART_FRAMES.Y_TO_NEG_Z },
        surface: { type: "rectangle", width: crownSpan, depth: strapWidth },
      },
    },
    drawing: APPARATUS_DRESSES.sheetZ,
  });

  return A.assemble({
    base: "frame",
    uses: {
      frame: A.use(frame),
      noseband: A.use(noseband),
      crown: A.use(crown),
      left: A.use(side),
      right: A.use(side),
      ventral: A.use(strap(crownSpan, strapWidth, strapThickness)),
      leftCheek: A.use(cheekStrap),
      rightCheek: A.use(cheekStrap),
      buckle: A.use(buckle),
    },
    joins: {
      ...Object.fromEntries(["left", "right", "ventral", "leftCheek", "rightCheek"].map((name) =>
        [name, A.fixed(A.ref("frame", name), A.ref(name, "base"))])),
      buckle: A.fixed(A.ref("crown", "buckle"), A.ref("buckle", "base")),
      nosebandMount: A.fixed(A.ref("frame", "nosebandMount"), A.ref("noseband", "base")),
      open: A.hinge(A.ref("frame", "crownHinge"), A.ref("crown", "hinge"), [0, openAngle]),
    },
    ports: {
      base: A.ref("frame", "base"),
      leadRing: A.ref("noseband", "leadRing"),
    },
    controls: {
      open: { joint: "open" },
    },
    sites: {
      seat: A.ref("frame", "seat"),
      grip: A.ref("crown", "grip"),
    },
    totalKg: massKg,
  });
}
