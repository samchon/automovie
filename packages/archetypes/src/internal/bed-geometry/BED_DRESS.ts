import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { barred } from "../detail-forms/barred";
import { carcass } from "../detail-forms/carcass";
import { framed } from "../detail-forms/framed";
import { softPad } from "../detail-forms/softPad";
import { turnedForm } from "../detail-forms/turnedForm";

/** A stuffed mattress, by whatever name its bed gives it. */
const MATTRESS: IDetailForm.Row = [/^mattress/, softPad("y")];

/** What each part of a bed shows in high detail, by the bed. Design choices. */
export const BED_DRESS = {
  /** A mattress on the floor. */
  mattress: [MATTRESS],

  /** Turned caps on chamfered posts, slatted bases and round rails. */
  bunk: [
    MATTRESS,
    [/^post-\d$/, JOINERY_DRESSES.post],
    [/^base-/, JOINERY_DRESSES.slatted],
    [/^(guard-(left|right)|ladder|rung)$/, ROUND_DRESSES.bar],
  ],

  /** Four frames of turned spindles between capped posts. */
  crib: [
    MATTRESS,
    [/^post-\d$/, JOINERY_DRESSES.post],
    [/^support$/, JOINERY_DRESSES.slatted],
    [/^rail-/, ROUND_DRESSES.bar],
    [/^base-/, JOINERY_DRESSES.board],
    [/^slat-/, JOINERY_DRESSES.spindle],
  ],

  /** A panelled base on a foot that stands back, before a headboard of three panels. */
  platform: [
    MATTRESS,
    [/^base$/, carcass(2)],
    [/^headboard$/, framed("z", { wide: 1.3 }, true, [3, 1])],
  ],

  /** A platform bed on turned feet, whose base hangs between two boards. */
  raised: [
    MATTRESS,
    [/^(base|side-board-(left|right))$/, JOINERY_DRESSES.board],
    [/^headboard$/, framed("z", { wide: 1.3 }, true, [3, 1])],
    [/^foot-/, turnedForm([[0.6, 0], [0.7, 0, 0.12], [0.95, 0.8], [1, 0.86], [1, 1]])],
  ],

  /** A litter of open frames on telescoping columns, barred siderails and swivel casters. */
  care: [
    MATTRESS,
    [/^(base|backrest|frame)$/, framed("y", { wide: 0.8 }, false, [1, 3])],
    [/^rail-(left|right)$/, barred("x", 4)],
    [/^caster-\d$/, JOINERY_DRESSES.caster],
    [/^mount-\d$/, turnedForm([[0.6, 0], [0.86, 0.35], [1, 0.5], [1, 0.85], [0.94, 1]])],
    [/^fork-\d$/, ROUND_DRESSES.bar],
    [/^column-(outer|middle)-/, ROUND_DRESSES.easedRing],
    [/^column-inner-/, ROUND_DRESSES.bar],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
