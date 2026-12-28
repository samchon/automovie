import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { HOBBLE_COLORS } from "../tack/HOBBLE_COLORS";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";

/**
 * Pure declarative fore-hobble assembly with left and right cannon cuffs and connecting strap.
 */
export function declareHobblePart(input: {
  readonly cannon?: PartMeasure;
  readonly strap?: PartMeasure;
  readonly cuffWidth?: PartMeasure;
  readonly cuffThickness?: PartMeasure;
  readonly cordRadius?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const cannon = input.cannon ?? 0.03;
  const strap = input.strap ?? 0.35;
  const cuffWidth = input.cuffWidth ?? 0.05;
  const cuffThickness = input.cuffThickness ?? 0.006;
  const cordRadius = input.cordRadius ?? 0.006;
  const massKg: number = input.massKg ?? 0.45;
  const material: string = input.material ?? "leather";

  const outerR = sum(cannon, cuffThickness);
  const halfStrap = scaled(0.5, strap);

  const carrier = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    leftCuff: partPort([halfStrap, 0, 0], "support", PART_FRAMES.IDENTITY),
    rightCuff: partPort([scaled(-1, halfStrap), 0, 0], "support", PART_FRAMES.IDENTITY),
    strapAxis: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_POS_X),
  });

  const makeCuff = (): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: scaled(-0.5, cuffWidth), outer: outerR, inner: cannon },
            { y: scaled(0.5, cuffWidth), outer: outerR, inner: cannon },
          ],
        },
        material,
        color: HOBBLE_COLORS.cuff,
        weight: { type: "allocated", share: 0.4 },
      },
      ports: {
        center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        cannon: partPort([0, 0, 0], "support", PART_FRAMES.IDENTITY, {
          spec: "equid-cannon",
          radius: cannon,
          clearance: [0, 0.008],
        }),
      },
      sites: {
        cuff: {
          frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
          surface: { type: "round", radius: cannon },
        },
      },
      drawing: input.drawing ?? dressOf(TACK_DRESSES.hobble, "leftCuff"),
    });

  const strapLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: scaled(-1, halfStrap), outer: cordRadius, inner: 0 },
          { y: halfStrap, outer: cordRadius, inner: 0 },
        ],
      },
      material: "rope",
      color: HOBBLE_COLORS.strap,
      weight: { type: "allocated", share: 0.2 },
    },
    ports: {
      center: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    },
  });

  return A.assemble({
    base: "carrier",
    uses: {
      carrier: A.use(carrier),
      leftCuff: A.use(makeCuff()),
      rightCuff: A.use(makeCuff()),
      strap: A.use(strapLeaf),
    },
    joins: {
      leftCuffMount: A.fixed(A.ref("carrier", "leftCuff"), A.ref("leftCuff", "center")),
      rightCuffMount: A.fixed(A.ref("carrier", "rightCuff"), A.ref("rightCuff", "center")),
      strapMount: A.fixed(A.ref("carrier", "strapAxis"), A.ref("strap", "center")),
    },
    ports: {
      base: A.ref("carrier", "base"),
      leftCannon: A.ref("leftCuff", "cannon"),
      rightCannon: A.ref("rightCuff", "cannon"),
    },
    sites: {
      leftCuff: A.ref("leftCuff", "cuff"),
      rightCuff: A.ref("rightCuff", "cuff"),
    },
    totalKg: massKg,
    rig: {
      symmetries: [declareMirrorSymmetry([["leftCuff", "rightCuff"]])],
    },
  });
}
