import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";

/**
 * The crossbow's places along its stock and its spanning gear, metres,
 * degrees and ratios, each Payne-Gallwey's (The Crossbow, 1903) unless marked
 * provisional: `stock`, its "Extreme length ... 3 ft." and `fore`, its depth
 * at the fore-end, 3¼ in (p. 93), its taper to the small end's 1¾ in not
 * drawn; `nut`, the nut's centre 14 in from the fore-end (p. 93); `rest`, the
 * string at rest 6 in ahead of the nut's centre (p. 116); `travel`, the
 * string's 5½ in "common distance ... along the stock to the catch of the
 * lock" (p. 134, read at the page image); `turns`, the cranequin's handle
 * "turned round in a complete circle thirty times" for it, and `handle`, that
 * handle's 9 in (p. 134); `axle`, the cranequin's pin "about seven inches
 * behind the catch" (p. 134); `trigger` and `triggerDiameter`, the trigger's
 * handle, "8¼ in. long and ⅜ in. diameter" (p. 98); `release`, the trigger's
 * point going "⅛ in. ... into the notch in the nut" (p. 98), taken as its
 * travel, provisional, since the handle's own travel is unread; `stirrup`,
 * its tread's width, the bow's 1⅝ in at its centre (p. 104); `thickness`, the
 * bow's "½ in." at its centre (p. 101), drawn as the bow's round section and
 * the stirrup's iron. The cranequin's axle direction and the stirrup's height
 * are not read: the axle is taken across the stock and the stirrup ahead of
 * the fore-end at the stock's top, provisional. The sporting crossbow's draw
 * weight is not read, so the crossbow has no `draw` and `launchSpeed` refuses
 * it: Payne-Gallwey states only his siege crossbow's 1,200 lb (p. 14), a
 * crossbow of another class; searched for #3481 without a figure: his
 * sporting types, measured reproductions of sporting and hunting crossbows
 * (makers list munition crossbows only), and German museum and research
 * catalogues of hunting crossbows ("Jagdarmbrust Zuggewicht").
 */
export const BOW_CROSSBOW: Readonly<AutoMovieArchetypeBow.ICrossbow> = {
  stock: 36 * AutoMovieArchetypeUnits.INCH,
  fore: 3.25 * AutoMovieArchetypeUnits.INCH,
  nut: 14 * AutoMovieArchetypeUnits.INCH,
  rest: 6 * AutoMovieArchetypeUnits.INCH,
  travel: 5.5 * AutoMovieArchetypeUnits.INCH,
  turns: 30,
  handle: 9 * AutoMovieArchetypeUnits.INCH,
  axle: 7 * AutoMovieArchetypeUnits.INCH,
  trigger: 8.25 * AutoMovieArchetypeUnits.INCH,
  triggerDiameter: 0.375 * AutoMovieArchetypeUnits.INCH,
  release: 0.125 * AutoMovieArchetypeUnits.INCH,
  stirrup: (13 / 8) * AutoMovieArchetypeUnits.INCH,
  thickness: 0.5 * AutoMovieArchetypeUnits.INCH,
};
