import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { TURNSTILE_REFERENCE } from "../../../internal/turnstile/TURNSTILE_REFERENCE";
import { TURNSTILE_UNITS } from "../../../internal/turnstile/TURNSTILE_UNITS";
import { createTurnstileArchetype } from "../../../internal/turnstile/createTurnstileArchetype";

/** Declares a fare gate: a turning tripod or a pair of paddle leaves. */
export namespace AutoMovieArchetypeTurnstile {
  /**
   * Declare a gate on the floor. The passage runs through `+Z` about the
   * origin, the cabinet of a tripod on the right (`-X`), of a flap gate on both
   * sides.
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
    return createTurnstileArchetype(params, seed);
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
   * - `leftPaddleLeaf`, `rightPaddleLeaf`: the flap gate's leaf hinges, 90
   *   degrees forward.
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

  /** Source location, optional scene ID and every dimension of one kind. */
  export type IParams = {
    [K in Kind]: IReference<K> & {
      /** Which gate. */
      kind: K;

      /** Source position of the authored model declaration. */
      location?: IAutoMovieCompilerLocation;

      /** Scene object ID, defaulting to `turnstile`. */
      id?: string;
    };
  }[Kind];

  /** No measured range was read for any dimension; each kind states all. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { tripod: {}, flap: {} };

  /** One authored layout of each kind, not measured from any product. */
  export const REFERENCE: {
    readonly [K in Kind]: IReference<K>;
  } = TURNSTILE_REFERENCE;
}
