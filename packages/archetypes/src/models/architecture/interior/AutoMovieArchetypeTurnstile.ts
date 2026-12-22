import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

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
   * A tripod turns its three arms one way round a hub tilted 45 degrees on the
   * cabinet's inner face, one arm level across the passage. A flap gate opens
   * its two leaves forward, toward `+Z`.
   *
   * @param params The kind, source location, optional scene ID and every
   *   dimension of that kind. A dimension of the other kind is refused.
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
  export const KINDS: readonly Kind[] = ["tripod", "flap"];

  /**
   * - `cardReader`: the reader on top of the right cabinet, `+Y` out.
   * - `passageCorridor`: the walk-through opening, `+Z` through.
   * - `barrierArm`: the tripod hub's hinge; turns the arms one way, up to 360
   *   degrees.
   * - `armBar`: the level arm, gripped or pushed.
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

  /** Dimensions both kinds share, metres but for `mass` in kilograms. */
  export type Shared =
    | "passageWidth"
    | "cabinetWidth"
    | "cabinetHeight"
    | "cabinetLength"
    | "readerWidth"
    | "readerLength"
    | "readerHeight"
    | "mass";

  /**
   * The tripod's: hub height on the cabinet face, hub diameter and depth, the
   * arm's reach along and away from the hub axis, and arm diameter.
   */
  export type Tripod =
    | "hubHeight"
    | "hubDiameter"
    | "hubDepth"
    | "armReach"
    | "armDiameter";

  /**
   * The flap gate's: leaf height, thickness, its height off the floor and the
   * gap the closed leaves leave between them.
   */
  export type Flap =
    | "leafHeight"
    | "leafThickness"
    | "leafClearance"
    | "leafGap";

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
      location: IAutoMovieCompilerLocation;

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
