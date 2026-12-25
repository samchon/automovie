import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { INSTRUMENT_BANDS } from "../../internal/instrument-construction/INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import { createInstrumentArchetype } from "../../internal/instrument-construction/createInstrumentArchetype";
import { createCymbal as createCymbalImplementation } from "../../internal/percussion-geometry/createCymbal";
import { createDrumstick as createDrumstickImplementation } from "../../internal/percussion-geometry/createDrumstick";
import { createViolinBow as createViolinBowImplementation } from "../../internal/stringed-instruments/createViolinBow";
import { AutoMovieArchetypeBugle } from "./AutoMovieArchetypeBugle";
import type { AutoMovieArchetypeCymbal } from "./AutoMovieArchetypeCymbal";
import type { AutoMovieArchetypeDrumstick } from "./AutoMovieArchetypeDrumstick";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeSideDrum } from "./AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";
import type { AutoMovieArchetypeViolinBow } from "./AutoMovieArchetypeViolinBow";

/** Declares any musical instrument by its kind, for a recipe that was saved. */
export namespace AutoMovieArchetypeInstrument {
  /**
   * Reads a saved instrument recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed The seed used by the selected producer.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeInstrument.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeInstrument.Affordance,
    AutoMovieArchetypeInstrument.Dimension
  > {
    return createInstrumentArchetype(params, seed);
  }

  /**
   * A suspended cymbal on a straight tripod stand. The raised bell and the
   * diameter of a cymbal whose author states none, a 16-inch crash's, follow
   * Zildjian's cymbal anatomy
   * (https://ae.zildjian.com/wp-content/uploads/Zildjian_Drum_Method_Lesson_11.pdf).
   * The author supplies the plate height and thickness, bell, stand dimensions
   * and mass. The same model as `AutoMovieArchetypeCymbal.create`.
   *
   * @param params The scene identity and authored construction inputs.
   * @returns The mounted cymbal with the upward-facing `edge` on the rim at
   *   local -Z, `bell` at the raised center and the hinge `tilt`, about which
   *   the plate rocks on its felt; its travel lowers `edge`.
   */
  export function createCymbal(
    params: ICreateCymbalParams,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeCymbal.Affordance, never> {
    return createCymbalImplementation(params);
  }

  /**
   * A wooden drumstick along +Y, with its butt at the origin. The overall
   * length and shaft diameter follow the Vic Firth American Classic 5A where the
   * author states none
   * (https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish).
   * The author supplies the shoulder, bead, grip and mass. `face` is the bead's
   * tangent point on +Z, and `grip` lies on the shaft's axis. The same model as
   * `AutoMovieArchetypeDrumstick.create`.
   *
   * @param params The scene identity and authored construction inputs.
   * @returns A rigid wooden stick with `grip` and `face` contacts.
   */
  export function createDrumstick(
    params: ICreateDrumstickParams,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeDrumstick.Affordance, never> {
    return createDrumstickImplementation(params);
  }

  /**
   * A violin bow along +X, hair on the bottom, with a grip by the frog. Where
   * the author states none, the overall length (745 mm), hair length (649 mm),
   * mass (61 g) and head height (23 mm) follow Birmingham City University's James Tubbs bow
   * catalogue 10.31
   * (https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/string-bow/10-31).
   * The author supplies the stick, frog, grip and ribbon dimensions. The stick is rigid. The hair contacts mark the underside of the
   * ribbon at the frog and tip, with outward normals facing the string. The same
   * model as `AutoMovieArchetypeViolinBow.create`.
   *
   * @param params The scene identity and authored construction inputs.
   * @returns A bow with grip, hairFrog and hairTip affordances.
   */
  export function createViolinBow(
    params: ICreateViolinBowParams,
  ): IAutoMovieModelDeclaration<AutoMovieArchetypeViolinBow.Affordance, never> {
    return createViolinBowImplementation(params);
  }

  /**
   * The kinds of instrument, each built by its own producer:
   *
   * - `uprightPiano`: an upright piano, `AutoMovieArchetypeUprightPiano`.
   * - `guitar`: a steel-string guitar, `AutoMovieArchetypeGuitar`.
   * - `violin`: a violin, `AutoMovieArchetypeViolin`.
   * - `sideDrum`: a side drum, `AutoMovieArchetypeSideDrum`.
   * - `bugle`: a bugle, `AutoMovieArchetypeBugle`.
   */
  export type Kind =
    | "uprightPiano"
    | "guitar"
    | "violin"
    | "sideDrum"
    | "bugle";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    uprightPiano: true,
    guitar: true,
    violin: true,
    sideDrum: true,
    bugle: true,
  });

  /**
   * The affordance ids, by kind:
   *
   * - UprightPiano: `key1` to its last key, `key88` unless stated (buttons),
   *   `keybed` (surface), `lid`, `topLid` and one hinge for each pedal, such as
   *   `damperPedalHinge` (hinges), `damperPedal`, `softPedal` and `middlePedal`
   *   (pedals);
   * - Guitar: `fret1` to its last fret and `string1` to `string6` (bars),
   *   `string1Fret1` to the last fret of `string6` (places on one string), `neck`
   *   (bar), `body` and `lap` (surfaces), `strapTail` and `strapHeel` (hooks),
   *   `string1Peg` to `string6Peg` (knobs);
   * - Violin: `string1` to `string4` (bars), `string1Stop1` to the last stop of
   *   `string4` and `string1Bow` to `string4Bow` (places on one string), `neck`
   *   (bar), `string1Peg` to `string4Peg` (knobs);
   * - SideDrum: `head` (surface), `sling` (hook);
   * - Bugle: `grip` (handle), `mouthpiece` (socket).
   */
  export type Affordance =
    | `key${number}`
    | "keybed"
    | "lid"
    | "topLid"
    | `${"damper" | "middle" | "soft"}Pedal`
    | `${"damper" | "middle" | "soft"}PedalHinge`
    | `fret${number}`
    | `string${number}`
    | `string${number}Fret${number}`
    | `string${number}Stop${number}`
    | `string${number}Bow`
    | `string${number}Peg`
    | "neck"
    | "body"
    | "lap"
    | "strapTail"
    | "strapHeel"
    | "head"
    | "sling"
    | "grip"
    | "mouthpiece";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`, `width`, `depth`: a piano's case; a drum's shell `depth`.
   * - `keyHeight`, `octave`, `keyLength`, `blackLength`: a piano's key tops above
   *   the floor, one octave's span, a white and a black key's length; `dip`: a
   *   key's travel; `blackRise`: a black key's top above the white keys'.
   * - `scale`: the strings' sounding length from the nut; `nut`: a guitar's nut
   *   width; `saddle`: its outer strings' span at the saddle.
   * - `guitarFirstFret`, `guitarNeckReach`, `guitarBoardLength`,
   *   `guitarFingerboardLength`, `guitarFingerboardMidWidth`, `guitarFretStart`
   *   and `guitarFretSpan`: the guitar dimensions derived from its scale, nut,
   *   saddle and frets.
   * - `bodyLength`, `bodyWidth`, `bodyDepth`: a guitar's body; a violin's back
   *   length.
   * - `neck`: a violin's neck from the body to the nut; `upperBout`, `waist`,
   *   `lowerBout`: its widths; `rib`: its rib height; `neckThickness` (also on guitar),
   *   `fingerboard`: its neck's thickness and its fingerboard's width;
   *   `nutSpacing`, `bridgeSpacing`, `bridgeHeight`: its outer strings' span at
   *   the nut and the bridge and the bridge's height.
   * - `length`: a bugle's; `diameter`: a drum's; `bell`: a bugle's bell.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "width"
    | "depth"
    | "keyHeight"
    | "octave"
    | "keyLength"
    | "blackLength"
    | "dip"
    | "blackRise"
    | "scale"
    | "guitarNeckReach"
    | "guitarBoardLength"
    | "guitarFingerboardLength"
    | "guitarFingerboardMidWidth"
    | "guitarFirstFret"
    | "guitarFretStart"
    | "guitarFretSpan"
    | "nut"
    | "saddle"
    | "bodyLength"
    | "bodyWidth"
    | "bodyDepth"
    | "neck"
    | "upperBout"
    | "waist"
    | "lowerBout"
    | "rib"
    | "neckThickness"
    | "fingerboard"
    | "nutSpacing"
    | "bridgeSpacing"
    | "bridgeHeight"
    | "length"
    | "diameter"
    | "bell"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    INSTRUMENT_BUILD_UNITS;

  /**
   * Construction inputs by kind. A dimension the author states takes the place of
   * the published one.
   */
  export type IParams =
    | (AutoMovieArchetypeUprightPiano.IParams & { kind: "uprightPiano" })
    | (AutoMovieArchetypeGuitar.IParams & { kind: "guitar" })
    | (AutoMovieArchetypeViolin.IParams & { kind: "violin" })
    | (AutoMovieArchetypeBugle.IParams & { kind: "bugle" })
    | (AutoMovieArchetypeSideDrum.IParams & { kind: "sideDrum" });

  /** The published range or single size of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = INSTRUMENT_BANDS;

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `uprightPiano` selector. */
    uprightPiano: (
      params: AutoMovieArchetypeUprightPiano.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeUprightPiano.Affordance,
      AutoMovieArchetypeInstrument.Dimension
    >;

    /** The named producer for the saved `guitar` selector. */
    guitar: (
      params: AutoMovieArchetypeGuitar.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeGuitar.Affordance,
      AutoMovieArchetypeInstrument.Dimension
    >;

    /** The named producer for the saved `violin` selector. */
    violin: (
      params: AutoMovieArchetypeViolin.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeViolin.Affordance,
      AutoMovieArchetypeInstrument.Dimension
    >;

    /** The named producer for the saved `sideDrum` selector. */
    sideDrum: (
      params: AutoMovieArchetypeSideDrum.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeSideDrum.Affordance,
      AutoMovieArchetypeInstrument.Dimension
    >;

    /** The named producer for the saved `bugle` selector. */
    bugle: (
      params: AutoMovieArchetypeBugle.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBugle.Affordance,
      AutoMovieArchetypeInstrument.Dimension
    >;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    uprightPiano: AutoMovieArchetypeUprightPiano.create,
    guitar: AutoMovieArchetypeGuitar.create,
    violin: AutoMovieArchetypeViolin.create,
    sideDrum: AutoMovieArchetypeSideDrum.create,
    bugle: AutoMovieArchetypeBugle.create,
  };

  /** What `AutoMovieArchetypeCymbal.create` takes. */
  export type ICreateCymbalParams = AutoMovieArchetypeCymbal.IParams;

  /** What `AutoMovieArchetypeDrumstick.create` takes. */
  export type ICreateDrumstickParams = AutoMovieArchetypeDrumstick.IParams;

  /** What `AutoMovieArchetypeViolinBow.create` takes. */
  export type ICreateViolinBowParams = AutoMovieArchetypeViolinBow.IParams;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
