import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { facing } from "../part-templates/mechanism/facing";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { LUNGE_WHIP_COLORS } from "../tack/LUNGE_WHIP_COLORS";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Pure declarative lunge whip assembly with handle, tapered stock, and three-segment
 * hinged folding lash (`lash`, `lashEnd`, `popper`) plus `grip` and `tip` sites.
 */
export function declareLungeWhipPart(
  input: AutoMovieArchetypeLungeWhip.IPartParams = {},
): IAutoMoviePartAssembly {
  const handleLen = input.handle ?? 0.25;
  const shaftLen = input.shaft ?? 1.8;
  const lashLen = input.lash ?? 1.8;
  const popperLen = input.popper ?? 0.18;
  const handleR = input.handleRadius ?? 0.012;
  const stockR = input.stockRadius ?? 0.006;
  const lashR = input.lashRadius ?? 0.003;
  const popperR = input.popperRadius ?? 0.0015;
  const massKg = input.massKg ?? 0.35;
  const material: string = input.material ?? "fiberglass";
  const halfLash = scaled(0.5, lashLen);

  // The joins lie midway between the runs of the folded lash. Opposite local
  // offsets put both axes back on the stock's centreline when opened through 180°.
  const keeper = scaled(-0.5, sum(stockR, lashR));
  const middle = lashR;
  const endFold = scaled(-0.5, sum(lashR, popperR));
  const grip = partPort([0, scaled(0.5, handleLen), 0], "support", SITE_FRAMES.OUT_POS_Z_ALONG_POS_Y);
  const handle = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [{ y: 0, outer: handleR }, { y: handleLen, outer: handleR }],
      },
      material,
      color: LUNGE_WHIP_COLORS.handle,
      weight: { type: "allocated", share: 0.2 },
    },
    ports: { base: partPort([0, 0, 0], "base"), grip },
    sites: { grip: { frame: grip.frame, holds: { turnX: { type: "open" } }, surface: { type: "span", length: handleLen, radius: handleR } } },
    drawing: dressOf(TACK_DRESSES.lungeWhip, "handle"),
  });
  const stock: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: handleLen, outer: stockR, inner: 0 },
          { y: shaftLen, outer: scaled(0.5, stockR), inner: 0 },
        ],
      },
      material,
      color: LUNGE_WHIP_COLORS.stock,
      weight: { type: "allocated", share: 0.52 },
    },
    ports: {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
      butt: partPort([0, 0, 0], "support"),
      tip: partPort([0, shaftLen, 0], "support"),
      keeper: partPort([0, shaftLen, keeper], "support", PART_FRAMES.Y_TO_POS_X_ROLL),
    },
    sites: {
      tip: {
        frame: { xyz: [0, shaftLen, 0], xyzw: PART_FRAMES.IDENTITY },
        holds: { turnY: { type: "open" } },
        surface: { type: "round", radius: scaled(0.5, stockR) },
      },
    },
    drawing: input.drawing ?? dressOf(TACK_DRESSES.lungeWhip, "stock"),
  });

  const makeCordSeg = (
    len: PartMeasure,
    r: PartMeasure,
    share: number,
    color: string,
    start: PartMeasure,
    end: PartMeasure,
    fold: "first" | "second" | "last",
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf =>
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
        color,
        weight: { type: "allocated", share },
      },
      ports: {
        root: partPort(
          [0, 0, start], "base",
          fold === "second" ? facing("-x", "-y") : SITE_FRAMES.OUT_POS_X_ALONG_POS_Y,
        ),
        end: partPort(
          [0, len, end], "support",
          fold === "first" ? PART_FRAMES.Y_TO_NEG_X_ROLL : PART_FRAMES.Y_TO_POS_X_ROLL,
        ),
      },
      ...(drawing !== undefined ? { drawing } : {}),
    });

  return A.assemble({
    base: "stock",
    uses: {
      stock: A.use(stock),
      handle: A.use(handle),
      lashUpper: A.use(makeCordSeg(
        halfLash, lashR, 0.12, LUNGE_WHIP_COLORS.lash, keeper, middle, "first",
        dressOf(TACK_DRESSES.lungeWhip, "lash"),
      )),
      lashLower: A.use(makeCordSeg(
        halfLash, scaled(0.8, lashR), 0.1, LUNGE_WHIP_COLORS.lash, middle, endFold, "second",
        dressOf(TACK_DRESSES.lungeWhip, "lashEnd"),
      )),
      popper: A.use(makeCordSeg(
        popperLen, popperR, 0.06, LUNGE_WHIP_COLORS.popper, endFold, 0, "last",
        dressOf(TACK_DRESSES.lungeWhip, "popper"),
      )),
    },
    joins: {
      handle: A.fixed(A.ref("stock", "butt"), A.ref("handle", "base")),
      lash: A.hinge(A.ref("stock", "keeper"), A.ref("lashUpper", "root"), [0, 180]),
      lashEnd: A.hinge(A.ref("lashUpper", "end"), A.ref("lashLower", "root"), [0, 180]),
      popper: A.hinge(A.ref("lashLower", "end"), A.ref("popper", "root"), [0, 180]),
    },
    ports: {
      base: A.ref("stock", "base"),
      tip: A.ref("stock", "tip"),
      grip: A.ref("handle", "grip"),
      popperTip: A.ref("popper", "end"),
    },
    controls: {
      lash: { joint: "lash" },
      lashEnd: { joint: "lashEnd" },
      popper: { joint: "popper" },
    },
    sites: {
      grip: A.ref("handle", "grip"),
      tip: A.ref("stock", "tip"),
    },
    totalKg: massKg,
  });
}
