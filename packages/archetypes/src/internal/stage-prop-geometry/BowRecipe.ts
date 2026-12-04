import { AutoMovieEngineGravity } from "@automovie/engine";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { BOW_BANDS } from "../../weapons/constants/BOW_BANDS";
import { AutoMovieArchetypeBowData } from "./AutoMovieArchetypeBowData";

/*
 * The recipe values AutoMovieArchetypeBow publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace BowRecipe {
  /*
   * A braced longbow's brace height, belly to string, as a share of its length
   * nock to nock: one twelfth, the brace rule (Glasgow Archers, Brace Height,
   * https://glasgowarchers1948.co.uk/2024/08/23/brace-height/), which gives
   * Ford's "six inches or so for a man's bow" on a six-foot bow (Theory and
   * Practice of Archery,
   * https://gutenberg.org/cache/epub/41643/pg41643-images.html).
   */
  export const BRACE: number = 1 / 12;

  /*
   * The string's radius, metres: half the Mary Rose arrow nocks' median 3 mm
   * width, the slot the string fills.
   */
  export const STRING: number = 0.0015;

  /*
   * The draw length each kind's draw force is stated at, metres, from the grip
   * to the drawn nock: the longbow approximations' read 30 in, the recurve
   * maker's 28 in rating draw, the horse bows' read 31 in.
   */
  export const DRAW_LENGTH: Readonly<
    Record<Exclude<AutoMovieArchetypeBow.Kind, "crossbow">, number>
  > = {
    longbow: 30 * AutoMovieArchetypeUnits.INCH,
    recurve: 28 * AutoMovieArchetypeUnits.INCH,
    horseBow: 31 * AutoMovieArchetypeUnits.INCH,
  };

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeBow.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    depth: "m",
    brace: "m",
    draw: "N",
    nockHeight: "m",
    mass: "kg",
  };

  /*
   * Each kind's models whole, the default first: the longbow approximations'
   * mass and draw at 30 in (Aston and Spencer, pp. 25-26, 29), the recurves'
   * bow lengths (Hoyt, p. 5) and the horse bows' length and mass (Bogentandler,
   * the makers' figures); a bow length is taken as nock to nock.
   */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeBow.Kind]: Readonly<
      Record<
        AutoMovieArchetypeBow.IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeBow.Dimension, number>>>
      >
    >;
  }> = {
    longbow: {
      s1: {
        mass: 0.905,
        draw:
          108 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      s2: {
        mass: 0.868,
        draw:
          101 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      s3: {
        mass: 0.785,
        draw:
          141 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
    },
    recurve: {
      hoyt68: { length: 68 * AutoMovieArchetypeUnits.INCH },
      hoyt70: { length: 70 * AutoMovieArchetypeUnits.INCH },
    },
    horseBow: {
      warrior: { length: 53 * AutoMovieArchetypeUnits.INCH, mass: 0.33 },
      zenith: { length: 48 * AutoMovieArchetypeUnits.INCH, mass: 0.315 },
    },
    crossbow: {},
  };

  /*
   * A recurve model's brace band, the maker's for its length on a 25 in Grand
   * Prix riser (Hoyt, p. 15).
   */
  export const BRACES: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeBow.Model,
        Readonly<
          Partial<
            Record<AutoMovieArchetypeBow.Dimension, IAutoMovieArchetypeBand>
          >
        >
      >
    >
  > = {
    hoyt68: {
      brace: AutoMovieArchetypeBand.metres(
        8.5 * AutoMovieArchetypeUnits.INCH,
        9 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeBowData.HOYT,
      ),
    },
    hoyt70: {
      brace: AutoMovieArchetypeBand.metres(
        8.75 * AutoMovieArchetypeUnits.INCH,
        9.5 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeBowData.HOYT,
      ),
    },
  };

  /*
   * A horse bow's draw weights as forces at 31 in, both makers' pages: "15 to
   * 60 lbs in 5 lb steps"; a longbow's draw is its model's.
   */
  export const WEIGHTS: Readonly<
    Partial<
      Record<
        AutoMovieArchetypeBow.Kind,
        Readonly<
          Record<
            AutoMovieArchetypeBow.Weight,
            Readonly<Partial<Record<AutoMovieArchetypeBow.Dimension, number>>>
          >
        >
      >
    >
  > = {
    horseBow: {
      lb15: {
        draw:
          15 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb20: {
        draw:
          20 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb25: {
        draw:
          25 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb30: {
        draw:
          30 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb35: {
        draw:
          35 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb40: {
        draw:
          40 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb45: {
        draw:
          45 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb50: {
        draw:
          50 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb55: {
        draw:
          55 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
      lb60: {
        draw:
          60 * AutoMovieArchetypeUnits.POUND * AutoMovieEngineGravity.STANDARD,
      },
    },
  };

  /*
   * The band of each free dimension a kind's model and draw weight leave, by
   * kind; a recurve's brace is its model's (`BRACES`).
   */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBow.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBow.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = BOW_BANDS;

  /*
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
  export const CROSSBOW: Readonly<AutoMovieArchetypeBow.ICrossbow> = {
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

  /*
   * Reference numbers for the provisional launch model (Kooi, On the Mechanics
   * of the Bow and Arrow, 1983,
   * https://www.bio.vu.nl/thb/users/kooi/thesis.pdf): straight-end KL q=0.407
   * and efficiency=0.765 at arrow mass0.02 kg (p.117; Table4.29,p.161), and
   * modern-recurve B1 q=0.426 (Table2.6,p.46). Native q=A/(F D), with D the
   * full grip-to-nock draw; the energy integral starts at brace H (Kooi1994,
   * Eq3, https://www.bio.vu.nl/thb/users/kooi/kooi94.pdf). This prototype
   * reuses those numbers as authored stroke factors A/(F X), X=D-H, without
   * converting or calibrating their normalization. That reinterpretation, the
   * power-law curve and the borrowed efficiency are provisional for these
   * assets; launchSpeed does not reproduce native q or a measured force-draw
   * curve.
   */
  export const KOOI: Readonly<AutoMovieArchetypeBow.IKooi> = {
    straight: 0.407,
    recurve: 0.426,
    efficiency: 0.765,
    arrow: 0.02,
  };
}
