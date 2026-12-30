import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareHandcuffsPart } from "../../../internal/hand-prop-parts/declareHandcuffsPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { HANDCUFFS_BANDS } from "../../../internal/wearable-geometry/HANDCUFFS_BANDS";
import { HANDCUFFS_BUILD } from "../../../internal/wearable-geometry/HANDCUFFS_BUILD";
import { HANDCUFFS_COLORS } from "../../../internal/wearable-geometry/HANDCUFFS_COLORS";
import { HANDCUFFS_MODELS } from "../../../internal/wearable-geometry/HANDCUFFS_MODELS";
import { HANDCUFFS_REFERENCE } from "../../../internal/wearable-geometry/HANDCUFFS_REFERENCE";
import { HANDCUFFS_UNITS } from "../../../internal/wearable-geometry/HANDCUFFS_UNITS";
import { createHandcuffsArchetype } from "../../../internal/wearable-geometry/createHandcuffsArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a pair of chain handcuffs. */
export namespace AutoMovieArchetypeHandcuffs {
  /**
   * A pair of chain handcuffs lying flat, both cuffs closed: two rigid rings,
   * each two fixed strands one over the other and a single strand that swings on
   * a pivot between them and into the slot of the lock box, joined box to box by
   * their chain along `X`.
   *
   * The worn cuff lies at `-X` and the linked cuff at `+X`, each ring round
   * the vertical `Y`, its double strand on the `-Z` side and its single strand
   * on the `+Z` side, the chain's middle over the origin. The lock boxes stand
   * on Y = 0.
   *
   * @param params Source and one of the maker's models with its measured
   *   hardware, or a pair of the author's own with its mass and chain, in metres,
   *   degrees and kilograms.
   * @param seed Stream for open size or catalogue choices.
   * @returns A model declaration with handling and wearing sites.
   */
  export function create(
    params: AutoMovieArchetypeHandcuffs.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandcuffs.Affordance,
    AutoMovieArchetypeHandcuffs.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createHandcuffsArchetype(own, seed),
      detail,
      PROP_DETAILS.handcuffs,
    );
  }

  /**
   * The pair as a composable part, the Model 700C of {@link REFERENCE} closed at the middle of
   * the maker's perimeters where the author states no other.
   *
   * It lies as {@link create} lays it, its chain taut, with the same places, controls, pawls
   * and keys. A model's mass holds for the model's sizes at every perimeter. Any other pair
   * weighs by the steel of its solids, which leave out the lockwork, unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandcuffsPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * What differs from the chosen model, metres and degrees. The pawl's range follows from
   * the sizes that take a number alone.
   */
  export interface IPartParams
    extends
      Readonly<Partial<Record<"link" | "boxHeight" | "boxWidth" | "chain", PartMeasure>>>,
      Readonly<
        Partial<
          Record<keyof IReference | "strand" | "boxLength" | "slotDepth" | "perimeter", number>
        >
      > {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The Peerless model; `700C` when absent. */
    readonly model?: Model;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the pair, kilograms. */
    readonly kg?: number;
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the worn cuff's wrist socket, on the inner face midway along its
   *   double strand, `+Y` toward the ring's centre (into the wrist it closes
   *   on) and `+X` round the ring toward the lock box and the chain; the ring's
   *   axis, the forearm's line, is the frame's `Z`. A binding lays this socket
   *   on the wrist (`bindPartner`'s `point`).
   * - `linkedWear`: the linked cuff's wrist socket, the mirror of `wear`, for
   *   the other wrist the chain binds.
   * - `swing`, `linkedSwing`: each cuff's single strand on its pivot, a hinge
   *   about the ring's axis. The rest closes it into the lock box at the drawn
   *   perimeter; a positive travel swings it out, away from the double strand,
   *   as far as `opening`, and a negative travel closes it tighter through the
   *   lock box, as far as `tightening`. A pawl in the box lets it close alone.
   *   The rig's channels `wornKey` and `linkedKey` turn the key in each box from
   *   0 to 1, and a turned key lifts its pawl.
   * - `keyhole`, `linkedKeyhole`: each lock box's keyhole in its upper face, `+Y`
   *   out of it.
   * - `grip`: the chain at its middle, `+X` along it, a power grip round the
   *   links; any turn about the chain is the same grasp.
   */
  export type Affordance =
    | "wear"
    | "linkedWear"
    | "swing"
    | "linkedSwing"
    | "keyhole"
    | "linkedKeyhole"
    | "grip";

  /**
   * The dimensions, metres unless stated:
   *
   * - `perimeter`: each closed cuff's inside perimeter, the wrist it holds.
   * - `chain`: the chain's free length between the lock boxes, the most the
   *   two wrists may separate, a binding's `slack`.
   * - `length`: the pair's overall length along `X`, and `maximumLength` the
   *   longest the maker prints.
   * - `mass`: kilograms.
   * - `strand`, `link`: the radii of the swinging strand and of the chain.
   * - `boxLength`, `boxHeight`, `boxWidth`: each lock box along X, Y and Z.
   * - `slotDepth`: how far the strand's slot runs into the lock box; 0.7 of
   *   `boxLength` when omitted.
   * - `play`: the clearance of the swinging strand above and below.
   * - `opening`, `tightening`: how far each strand swings out from its rest and
   *   how far on inward, degrees.
   */
  export type Dimension =
    | HardwareDimension
    | keyof IReference
    | "slotDepth"
    | "perimeter"
    | "chain"
    | "length"
    | "mass"
    | "maximumLength";

  /** The measured strands, chain and lock boxes, metres. */
  export type HardwareDimension =
    | "strand"
    | "link"
    | "boxLength"
    | "boxHeight"
    | "boxWidth";

  /** The sizes that an estimate fills where none is stated. */
  export type IReference = Readonly<
    Record<"play" | "opening" | "tightening", number>
  >;

  /** Each dimension's unit, which its band and any model's figure share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HANDCUFFS_UNITS;

  /**
   * Peerless chain handcuffs, each picked whole:
   *
   * - `700C`: the Model 700C, its cuffs joined by a short chain.
   * - `700C-6X`: the Model 700C-6X, its extended chain.
   */
  export type Model = keyof typeof HANDCUFFS_MODELS;

  /** Manufacturer masses, maximum overall lengths and published chain lengths. */
  export const MODELS = HANDCUFFS_MODELS;

  /**
   * The parts that have a color of their own:
   *
   * - `strands`: the strands and their pivots.
   * - `boxes`: the lock boxes.
   * - `chain`: the chain.
   */
  export type Colored = "strands" | "boxes" | "chain";

  /** The authored colors of a pair of handcuffs whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HANDCUFFS_COLORS;

  /** The parameters: one of the maker's models, or the author's own pair. */
  export type IParams = IMadeParams | IOwnParams;

  /** What both kinds of pair state. */
  export interface IBase
    extends
      AutoMovieArchetypeDetail.IOptions,
      Readonly<Record<HardwareDimension, number>>,
      Readonly<Partial<Record<keyof IReference | "slotDepth" | "perimeter", number>>> {
    readonly location?: IAutoMovieCompilerLocation;

    /** The scene identifier, `handcuffs` when absent. */
    readonly id?: string;

    /** What differs from `BUILD`. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a cuff's lock is made. */
  export interface IBuild {
    /** Degrees that the single strand turns from one tooth to the next. */
    tooth: number;
  }

  /** The estimated lock of a pair whose author states none. */
  export const BUILD: Readonly<IBuild> = HANDCUFFS_BUILD;

  /** A Peerless pair, closed inside the perimeter the maker prints. */
  export interface IMadeParams extends IBase {
    /** The Peerless model; drawn from the seed when absent. */
    readonly model?: Model;

    /** Clear length between lock boxes. Required on the 700C only. */
    readonly chain?: number;

    /** The maker's own figure. */
    readonly mass?: undefined;
  }

  /** A pair of the author's own, closed at any perimeter. */
  export interface IOwnParams extends IBase {
    readonly model?: undefined;

    /** Clear length between lock boxes. */
    readonly chain: number;

    /** The pair's mass, kilograms. */
    readonly mass: number;
  }

  /**
   * The maker's band of the closed inside perimeter, which an own pair that
   * states no perimeter is drawn from too.
   */
  export const BANDS: Readonly<Record<"perimeter", IAutoMovieModelBand>> =
    HANDCUFFS_BANDS;

  /**
   * One complete layout for each model, for display and for callers without a
   * measured pair of handcuffs. Its sizes are estimates that an author can
   * state over.
   */
  export const REFERENCE: Readonly<{
    "700C": Readonly<
      Record<HardwareDimension | keyof IReference | "chain", number>
    >;
    "700C-6X": Readonly<Record<HardwareDimension | keyof IReference, number>>;
  }> = {
    "700C": {
      ...HANDCUFFS_REFERENCE,
      strand: 0.0035,
      link: 0.003,
      boxLength: 0.0145,
      boxHeight: 0.012,
      boxWidth: 0.028,
      chain: 0.048,
    },
    "700C-6X": {
      ...HANDCUFFS_REFERENCE,
      strand: 0.0035,
      link: 0.003,
      boxLength: 0.0145,
      boxHeight: 0.012,
      boxWidth: 0.028,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(HANDCUFFS_MODELS),
  } as const;
}
