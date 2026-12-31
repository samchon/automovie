import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import type { AutoMovieArchetypeLungeWhip } from "../../../../templates/animals/AutoMovieArchetypeLungeWhip";
import { sum } from "../authored-measures/sum";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { facing } from "../part-templates/mechanism/facing";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { partPort } from "../part-templates/partPort";
import { dressOf } from "../sport-parts/dressOf";
import { LUNGE_WHIP_COLORS } from "../tack/LUNGE_WHIP_COLORS";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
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
  const handleTurned = AutoMovieArchetypeTurned.solid({
    stations: [{ y: 0, radius: handleR }, { y: handleLen, radius: handleR }],
    matter: {
      material,
      color: LUNGE_WHIP_COLORS.handle,
      weight: { type: "allocated", share: 0.2 },
    },
    drawing: dressOf(TACK_DRESSES.lungeWhip, "handle"),
  });
  const handle: IAutoMoviePartLeaf = {
    ...handleTurned,
    ports: { base: partPort([0, 0, 0], "base"), grip },
    sites: { grip: { frame: grip.frame, holds: { turnX: { type: "open" } }, surface: { type: "span", length: handleLen, radius: handleR } } },
  };
  const stockTurned = AutoMovieArchetypeTurned.solid({
    stations: [
      { y: handleLen, radius: stockR },
      { y: shaftLen, radius: scaled(0.5, stockR) },
    ],
    matter: {
      material,
      color: LUNGE_WHIP_COLORS.stock,
      weight: { type: "allocated", share: 0.52 },
    },
    drawing: input.drawing ?? dressOf(TACK_DRESSES.lungeWhip, "stock"),
  });
  const stock: IAutoMoviePartLeaf = {
    ...stockTurned,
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
  };

  const makeCordSeg = (
    len: PartMeasure,
    r: PartMeasure,
    share: number,
    color: string,
    start: PartMeasure,
    end: PartMeasure,
    fold: "first" | "second" | "last",
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf => {
    const turned = AutoMovieArchetypeTurned.solid({
      stations: [
        { y: 0, radius: r },
        { y: len, radius: scaled(0.75, r) },
      ],
      matter: {
        material: "rope",
        color,
        weight: { type: "allocated", share },
      },
      ...(drawing !== undefined ? { drawing } : {}),
    });
    return {
      ...turned,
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
    };
  };

  return AutoMovieArchetypePart.assemble({
    base: "stock",
    uses: {
      stock: AutoMovieArchetypePart.use(stock),
      handle: AutoMovieArchetypePart.use(handle),
      lashUpper: AutoMovieArchetypePart.use(makeCordSeg(
        halfLash, lashR, 0.12, LUNGE_WHIP_COLORS.lash, keeper, middle, "first",
        dressOf(TACK_DRESSES.lungeWhip, "lash"),
      )),
      lashLower: AutoMovieArchetypePart.use(makeCordSeg(
        halfLash, scaled(0.8, lashR), 0.1, LUNGE_WHIP_COLORS.lash, middle, endFold, "second",
        dressOf(TACK_DRESSES.lungeWhip, "lashEnd"),
      )),
      popper: AutoMovieArchetypePart.use(makeCordSeg(
        popperLen, popperR, 0.06, LUNGE_WHIP_COLORS.popper, endFold, 0, "last",
        dressOf(TACK_DRESSES.lungeWhip, "popper"),
      )),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("stock", "butt"), AutoMovieArchetypePart.ref("handle", "base")),
      lash: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("stock", "keeper"), AutoMovieArchetypePart.ref("lashUpper", "root"), [0, 180]),
      lashEnd: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("lashUpper", "end"), AutoMovieArchetypePart.ref("lashLower", "root"), [0, 180]),
      popper: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("lashLower", "end"), AutoMovieArchetypePart.ref("popper", "root"), [0, 180]),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("stock", "base"),
      tip: AutoMovieArchetypePart.ref("stock", "tip"),
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      popperTip: AutoMovieArchetypePart.ref("popper", "end"),
    },
    controls: {
      lash: { joint: "lash" },
      lashEnd: { joint: "lashEnd" },
      popper: { joint: "popper" },
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      tip: AutoMovieArchetypePart.ref("stock", "tip"),
    },
    totalKg: massKg,
  });
}
