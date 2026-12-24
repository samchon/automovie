import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { INSTRUMENT_BANDS } from "../../internal/instrument-construction/INSTRUMENT_BANDS";
import { INSTRUMENT_BUILD_UNITS } from "../../internal/instrument-construction/INSTRUMENT_BUILD_UNITS";
import { createInstrumentArchetype } from "../../internal/instrument-construction/createInstrumentArchetype";
import { createCymbal as createCymbalImplementation } from "../../internal/percussion-geometry/createCymbal";
import { createDrumstick as createDrumstickImplementation } from "../../internal/percussion-geometry/createDrumstick";
import { createViolinBow as createViolinBowImplementation } from "../../internal/stringed-instruments/createViolinBow";
import { AutoMovieArchetypeBugle } from "./AutoMovieArchetypeBugle";
import { AutoMovieArchetypeGuitar } from "./AutoMovieArchetypeGuitar";
import { AutoMovieArchetypeSideDrum } from "./AutoMovieArchetypeSideDrum";
import { AutoMovieArchetypeUprightPiano } from "./AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeViolin } from "./AutoMovieArchetypeViolin";

/** Constructs the instrument archetype from its recipe. */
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
   * A stationary 16-inch crash cymbal on a straight tripod stand. The diameter
   * and raised bell follow Zildjian's cymbal anatomy
   * (https://ae.zildjian.com/wp-content/uploads/Zildjian_Drum_Method_Lesson_11.pdf).
   * The author supplies the plate height and thickness, bell, stand dimensions
   * and mass.
   *
   * @param params The scene identity and authored construction inputs.
   * @returns The mounted cymbal with the upward-facing `edge` on the rim at
   *   local -Z and `bell` at the raised center.
   */
  export function createCymbal(
    params: ICreateCymbalParams,
  ): IAutoMovieModelDeclaration<"edge" | "bell", never> {
    return createCymbalImplementation(params);
  }

  /**
   * A scenic wooden drumstick along +Y, with its butt at the origin. The
   * overall length and shaft diameter follow the Vic Firth American Classic 5A
   * (https://vicfirth.com/products/american-classicr-5a-doubleglaze-double-coat-of-lacquer-finish).
   * The author supplies the shoulder, bead, grip and mass. `face` is the bead's tangent point on +Z. The grip frame is
   * offset by the same amount, so the line to the face follows the stick and
   * the shaft clears the head when the bead lands.
   *
   * @param params The scene identity and authored construction inputs.
   * @returns A rigid wooden stick with `grip` and `face` contacts.
   */
  export function createDrumstick(
    params: ICreateDrumstickParams,
  ): IAutoMovieModelDeclaration<"grip" | "face", never> {
    return createDrumstickImplementation(params);
  }

  /**
   * A full-size violin bow along +X, hair on the bottom, with a grip by the
   * frog. The overall length (745 mm), hair length (649 mm), mass (61 g) and
   * head height (23 mm) follow Birmingham City University's James Tubbs bow
   * catalogue 10.31
   * (https://www.bcu.ac.uk/conservatoire/research/hic/the-collection/string-bow/10-31).
   * The author supplies the stick, frog, grip and ribbon dimensions. The stick is rigid. The hair contacts mark the underside of the
   * ribbon at the frog and tip, with outward normals facing the string.
   *
   * @param params The scene identity and authored construction inputs.
   * @returns A bow with grip, hairFrog and hairTip affordances.
   */
  export function createViolinBow(
    params: ICreateViolinBowParams,
  ): IAutoMovieModelDeclaration<"grip" | "hairFrog" | "hairTip", never> {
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
  export const KINDS: readonly Kind[] = [
    "uprightPiano",
    "guitar",
    "violin",
    "sideDrum",
    "bugle",
  ];

  /**
   * The affordance ids, by kind:
   *
   * - UprightPiano: `key1` to `key88` (buttons), `keybed` (surface), `lid` and
   *   `damperPedalHinge` (hinges), `damperPedal` (pedal);
   * - Guitar: `fret1` to `fret20` and `string1` to `string6` (bars), `neck`
   *   (bar), `body` and `lap` (surfaces), `strapTail` and `strapHeel` (hooks);
   * - Violin: `string1` to `string4` (bars), `neck` (bar), `string1Peg` to
   *   `string4Peg` (knobs);
   * - SideDrum: `head` (surface), `sling` (hook);
   * - Bugle: `grip` (handle), `mouthpiece` (socket).
   */
  export type Affordance =
    | `key${number}`
    | "keybed"
    | "lid"
    | "damperPedal"
    | "damperPedalHinge"
    | `fret${number}`
    | `string${number}`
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
   * - `guitarFirstFret`, `guitarNeckReach`, `guitarFingerboardLength`,
   *   `guitarFingerboardMidWidth`, `guitarFretStart` and `guitarFretSpan`: the
   *   guitar dimensions derived from its scale, nut and saddle.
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

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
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

  /** Construction sizes in metres, mass in kilograms and ratios without units. */
  export interface ICreateCymbalParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    height: number;
    thickness: number;
    joint: number;
    leg: number;
    bellRadius: number;
    bellRise: number;
    mastRadius: number;
    reach: number;
    mass: number;
  }

  /** Construction sizes in metres, mass in kilograms and ratios without units. */
  export interface ICreateDrumstickParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    bead: number;
    grip: number;
    shaftFraction: number;
    neckRatio: number;
    mass: number;
  }

  /** Construction sizes in metres, mass in kilograms and ratios without units. */
  export interface ICreateViolinBowParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    radius: number;
    grip: number;
    frogWidth: number;
    frogDepth: number;
    tipWidth: number;
    ribbonThickness: number;
    ribbonWidth: number;
  }
}
