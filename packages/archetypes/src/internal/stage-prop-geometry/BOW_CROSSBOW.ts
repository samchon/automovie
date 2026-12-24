import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBow } from "../../models/weapons/AutoMovieArchetypeBow";

/**
 * The crossbow's places along its stock and its spanning gear, metres,
 * degrees and ratios, each Payne-Gallwey's (The Crossbow, 1903): `stock`, its
 * "Extreme length ... 3 ft." and `fore`, its depth at the fore-end, 3¼ in
 * (p. 93), its taper to the small end's 1¾ in not drawn; `nut`, the nut's centre 14 in from the fore-end (p. 93); `rest`, the
 * string at rest 6 in ahead of the nut's centre (p. 116); `travel`, the
 * string's 5½ in "common distance ... along the stock to the catch of the
 * lock" (p. 134, read at the page image); `turns`, the cranequin's handle
 * "turned round in a complete circle thirty times" for it, and `handle`, that
 * handle's 9 in (p. 134); `axle`, the cranequin's pin "about seven inches
 * behind the catch" (p. 134); `trigger` and `triggerDiameter`, the trigger's
 * handle, "8¼ in. long and ⅜ in. diameter" (p. 98); `stirrup`,
 * its tread's width, the bow's 1⅝ in at its centre (p. 104); `thickness`, the
 * bow's "½ in." at its centre (p. 101), drawn as the bow's round section and
 * the stirrup's iron. `stirrupWidth` and `stirrupReach`, the stirrup's opening
 * across and ahead, are authored for a shod foot's breadth and height. The
 * cranequin's case and grip and the stirrup's height are authored too: the
 * stirrup stands ahead of the fore-end at the stock's top. `string` is its
 * radius, as thick as a hand bow's. The crossbow has no
 * `draw`, because
 * Payne-Gallwey states only a siege crossbow's 1,200 lb (p. 14).
 */
export const BOW_CROSSBOW: Readonly<AutoMovieArchetypeBow.ICrossbow> = {
  stockColor: "#7a5230",
  steelColor: "#55595f",
  nockColor: "#c9a227",
  stringColor: "#e8e1cf",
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
  release: 0.5,
  string: 0.0015,
  stirrup: (13 / 8) * AutoMovieArchetypeUnits.INCH,
  stirrupWidth: 0.12,
  stirrupReach: 0.1,
  thickness: 0.5 * AutoMovieArchetypeUnits.INCH,
  caseRadius: 0.05,
  caseHeight: 0.03,
  crankGrip: 0.1,
  crankGripRadius: 0.012,
};
