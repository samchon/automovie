import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { scaled } from "../../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { partPort } from "../../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative lunge whip assembly with handle, tapered stock, and three-segment
 * hinged folding lash (`lash`, `lashEnd`, `popper`) plus `grip` and `tip` sites.
 */
export function declareLungeWhipPart(input: {
  readonly handle?: PartMeasure;
  readonly shaft?: PartMeasure;
  readonly lash?: PartMeasure;
  readonly popper?: PartMeasure;
  readonly handleRadius?: PartMeasure;
  readonly stockRadius?: PartMeasure;
  readonly lashRadius?: PartMeasure;
  readonly popperRadius?: PartMeasure;
  readonly massKg?: number;
  readonly material?: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const handleLen = input.handle ?? 0.25;
  const shaftLen = input.shaft ?? 1.8;
  const lashLen = input.lash ?? 1.8;
  const popperLen = input.popper ?? 0.18;
  const handleR = input.handleRadius ?? 0.012;
  const stockR = input.stockRadius ?? 0.006;
  const lashR = input.lashRadius ?? 0.003;
  const popperR = input.popperRadius ?? 0.0015;
  const massKg: number = input.massKg ?? 0.35;
  const material: string = input.material ?? "fiberglass";
  const halfLash = scaled(0.5, lashLen);

  const stock: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: handleR, inner: 0 },
          { y: handleLen, outer: stockR, inner: 0 },
          { y: shaftLen, outer: scaled(0.5, stockR), inner: 0 },
        ],
      },
      material,
      weight: { type: "allocated", share: 0.72 },
    },
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      tip: partPort([0, shaftLen, 0], "support", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      grip: {
        frame: { xyz: [0, scaled(0.5, handleLen), 0], xyzw: PART_FRAMES.Y_TO_POS_Z },
        surface: { type: "span", length: handleLen, radius: handleR },
      },
      tip: {
        frame: { xyz: [0, shaftLen, 0], xyzw: PART_FRAMES.IDENTITY },
        surface: { type: "round", radius: scaled(0.5, stockR) },
      },
    },
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });

  const makeCordSeg = (len: PartMeasure, r: PartMeasure, share: number): IAutoMoviePartLeaf =>
    A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: r, inner: 0 },
            { y: len, outer: scaled(0.75, r), inner: 0 },
          ],
        },
        material: "rope",
        weight: { type: "allocated", share },
      },
      ports: {
        root: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        end: partPort([0, len, 0], "support", PART_FRAMES.Y_TO_POS_X),
      },
    });

  return A.assemble({
    base: "stock",
    uses: {
      stock: A.use(stock),
      lashUpper: A.use(makeCordSeg(halfLash, lashR, 0.12)),
      lashLower: A.use(makeCordSeg(halfLash, scaled(0.8, lashR), 0.1)),
      popper: A.use(makeCordSeg(popperLen, popperR, 0.06)),
    },
    joins: {
      lash: A.hinge(A.ref("stock", "tip"), A.ref("lashUpper", "root"), [0, 180]),
      lashEnd: A.hinge(A.ref("lashUpper", "end"), A.ref("lashLower", "root"), [0, 180]),
      popper: A.hinge(A.ref("lashLower", "end"), A.ref("popper", "root"), [0, 180]),
    },
    ports: {
      base: A.ref("stock", "base"),
      tip: A.ref("stock", "tip"),
    },
    controls: {
      lash: { joint: "lash" },
      lashEnd: { joint: "lashEnd" },
      popper: { joint: "popper" },
    },
    sites: {
      grip: A.ref("stock", "grip"),
      tip: A.ref("stock", "tip"),
    },
    totalKg: massKg,
  });
}
