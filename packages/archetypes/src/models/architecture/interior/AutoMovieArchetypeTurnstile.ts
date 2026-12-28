import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareTurnstilePart } from "../../../internal/part-templates/interior/declareTurnstilePart";
import { TURNSTILE_BUILD } from "../../../internal/turnstile/TURNSTILE_BUILD";
import { TURNSTILE_COLORS } from "../../../internal/turnstile/TURNSTILE_COLORS";
import { TURNSTILE_REFERENCE } from "../../../internal/turnstile/TURNSTILE_REFERENCE";
import { TURNSTILE_UNITS } from "../../../internal/turnstile/TURNSTILE_UNITS";
import { createTurnstileArchetype } from "../../../internal/turnstile/createTurnstileArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a fare gate: a turning tripod or a pair of paddle leaves. */
export namespace AutoMovieArchetypeTurnstile {
  /**
   * Declare a gate on the floor. The passage runs through `+Z` about the
   * origin, the cabinet of a tripod on the right (`-X`) or on both sides, of a flap
   * gate on both.
   *
   * A tripod turns its three arms one way round a hub that leans 45 degrees out
   * of the cabinet's inner face and down: one arm lies level across the passage,
   * the other two hang, and a push toward `+Z` brings the next one up after 120
   * degrees. A flap gate opens its two leaves forward, toward `+Z`, each on a
   * post beside its cabinet. The gate family of building openings gives the still
   * outline of a catalogue lane instead.
   *
   * The gate bars the passage until its channel `release`, which stands for the
   * card on the reader, is above 0. Then the leaves open, or the arms turn, which
   * are caught again at the next one and never turn back beyond the last.
   *
   * @param params The kind, source location, optional scene ID and every
   *   dimension of that kind. A dimension of the other kind is reported.
   * @param seed Compiler seed, unused: every dimension is stated.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTurnstile.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTurnstile.Affordance,
    AutoMovieArchetypeTurnstile.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createTurnstileArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.gate,
    );
  }

  /** `tripod` turns three arms on a hub, `flap` swings two paddle leaves. */
  export type Kind = "tripod" | "flap";

  /** Every kind. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    tripod: true,
    flap: true,
  });

  /**
   * - `cardReader`: the reader on the right cabinet's lid at the entrance end
   *   (`-Z`), `+Y` out.
   * - `passageCorridor`: the walk-through opening, `+Z` through: between the
   *   cabinets of a tripod, between the posts of an open flap gate.
   * - `barrierArm`: the tripod hub's hinge, `+Y` out and down along the hub;
   *   turns the arms one way, up to 360 degrees, one passage each 120.
   * - `armBar`: the arm that lies level at rest, from the hub's round head to its
   *   end, `+X` toward the end, `+Y` up.
   * - `leftPaddleLeaf`, `rightPaddleLeaf`: the flap gate's leaf hinges, opening
   *   forward by the build's `swing`.
   */
  export type Affordance =
    | "cardReader"
    | "passageCorridor"
    | "barrierArm"
    | "armBar"
    | "leftPaddleLeaf"
    | "rightPaddleLeaf";

  /**
   * Dimensions both kinds share, metres but for `mass` in kilograms.
   * `cabinetHeight` runs from the floor over plinth, body and lid,
   * `cabinetRecess` is how far plinth and lid stand back from the body's faces,
   * `endRadius` rounds the body's upper ends and `readerInset` is the reader's
   * place in from the lid's entrance end.
   */
  export type Shared =
    | "passageWidth"
    | "cabinetWidth"
    | "cabinetHeight"
    | "cabinetLength"
    | "plinthHeight"
    | "lidThickness"
    | "cabinetRecess"
    | "endRadius"
    | "readerInset"
    | "readerWidth"
    | "readerLength"
    | "readerHeight"
    | "mass";

  /**
   * The tripod's: `armHeight` of the level arm's axis, `hubReach` from the
   * cabinet's face to the point the arms meet at, `hubDiameter`, `armLength`
   * from that point and `armDiameter`.
   */
  export type Tripod =
    | "armHeight"
    | "hubReach"
    | "hubDiameter"
    | "armLength"
    | "armDiameter";

  /**
   * The flap gate's: `leafHeight`, `leafThickness`, `leafClearance` off the
   * floor, `leafGap` between the closed leaves, `postDiameter` of the post each
   * leaf turns on and `bearingHeight` of the bearing at either end of a post.
   */
  export type Flap =
    | "leafHeight"
    | "leafThickness"
    | "leafClearance"
    | "leafGap"
    | "postDiameter"
    | "bearingHeight";

  /** Every dimension of either kind. */
  export type Dimension = Shared | Tripod | Flap;

  /** The dimensions one kind states. */
  export type IReference<K extends Kind> = Record<
    Shared | (K extends "tripod" ? Tripod : Flap),
    number
  >;

  /** Metres for lengths, kilograms for mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TURNSTILE_UNITS;

  /** How a flap gate's leaves are made. */
  export interface IBuild {
    /**
     * How far a leaf turns open, degrees.
     *
     * @exclusiveMinimum 0
     */
    swing: number;
  }

  /** The build of a gate whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = TURNSTILE_BUILD;

  /**
   * What has a colour of its own:
   *
   * - `cabinets`: the bodies beside the passage.
   * - `plinths`: their feet.
   * - `lids`: the glass on them.
   * - `reader`: the card reader.
   * - `fittings`: a tripod's hub, or the bearings of a flap gate's posts.
   * - `arms`: a tripod's arms.
   * - `posts`: what a flap gate's leaves turn on.
   * - `leaves`: a flap gate's leaves.
   */
  export type Colored = "cabinets" | "plinths" | "lids" | "reader" | "fittings" | "arms" | "posts" | "leaves";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> =
    TURNSTILE_COLORS;

  /** Source location, optional scene ID and every dimension of one kind. */
  export type IParams = {
    [K in Kind]: IReference<K> & AutoMovieArchetypeDetail.IOptions & {
      /** Which gate. */
      kind: K;

      /** Source position of the authored model declaration. */
      location?: IAutoMovieCompilerLocation;

      /** Scene object ID, defaulting to `turnstile`. */
      id?: string;

      /**
       * Whether a second cabinet closes the far side of a tripod's passage, as at the
       * end of a row; false when absent. A flap gate always stands between two.
       */
      farCabinet?: K extends "tripod" ? boolean : never;

      /** What differs from {@link BUILD}, of a flap gate alone. */
      build?: K extends "flap" ? Readonly<Partial<IBuild>> : never;

      /** What differs from {@link COLORS}, as `#rrggbb`. */
      colors?: Readonly<Partial<Record<Colored, string>>>;
    };
  }[Kind];

  /** No measured range was read for any dimension; each kind states all. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { tripod: {}, flap: {} };

  /** One layout of each kind; its sizes are estimates. */
  export const REFERENCE: {
    readonly [K in Kind]: IReference<K>;
  } = TURNSTILE_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a gate part is made to. */
  export type IPartParams = ITripodPartParams | IFlapPartParams;

  /** What a tripod part is made to: any size over {@link REFERENCE}. */
  export interface ITripodPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            Exclude<Shared, "mass"> | Tripod,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "tripod";

    /** Whether a second cabinet closes the far side of the passage; false when absent. */
    readonly farCabinet?: boolean;
  }

  /** What a flap gate part is made to: any size over {@link REFERENCE}. */
  export interface IFlapPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            Exclude<Shared, "mass"> | Flap,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "flap";

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;
  }

  /** What both kinds of gate part share. */
  export interface IPartOptions {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a gate as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the channel `release` that lets it turn, and `leftLeafFace` and
   * `rightLeafFace` on the entrance side of the leaves of a flap gate. Its `base` port is on the
   * floor in the middle of the passage.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareTurnstilePart(params);
  }
}
