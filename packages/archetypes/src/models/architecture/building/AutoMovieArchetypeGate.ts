import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareGatePartParams } from "../../../internal/architecture-parts/IDeclareGatePartParams";
import { declareGatePart } from "../../../internal/architecture-parts/declareGatePart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { GATE_BANDS } from "../../../internal/building-openings/GATE_BANDS";
import { GATE_REFERENCE } from "../../../internal/building-openings/GATE_REFERENCE";
import { GATE_BUILD } from "../../../internal/building-openings/GATE_BUILD";
import { GATE_COLORS } from "../../../internal/building-openings/GATE_COLORS";
import { GATE_PASSAGES } from "../../../internal/building-openings/GATE_PASSAGES";
import { GATE_UNITS } from "../../../internal/building-openings/GATE_UNITS";
import { createGateArchetype } from "../../../internal/building-openings/createGateArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a turnstile or a speed gate beside the lane it closes. */
export namespace AutoMovieArchetypeGate {
  /**
   * Build a turnstile with one cabinet and a hub of three arms, or a speed gate
   * with opposed cabinets and two wings.
   *
   * The floor-level `passage` records the nominal lane span. The `top` surface
   * occupies the `-X` cabinet at its measured height.
   *
   * The gate bars the lane until its channel `release`, which stands for its
   * reader, is above 0. Then the wings open, or the arms turn, which are caught
   * again at the next one and never turn back beyond the last.
   *
   * @param params Required gate kind, optional lane selection and scene ID, and
   *   applicable dimensions. The default ID is `gate`.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeGate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGate.Affordance,
    AutoMovieArchetypeGate.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createGateArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.gate,
    );
  }

  /** Selects a one-cabinet `turnstile` or two-cabinet `speedGate`. */
  export type Kind = "turnstile" | "speedGate";

  /** The admitted gate kinds in turnstile then speed-gate order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    turnstile: true,
    speedGate: true,
  });

  /**
   * Width labels in millimetres. Turnstiles use `457`, `508` or `559` and speed
   * gates use `615` or `915`.
   */
  export type Passage = {
    [K in Kind]: keyof (typeof GATE_PASSAGES)[K];
  }[Kind];

  /** Catalogue nominal lane spans recorded in metres by kind and width label. */
  export const PASSAGES: Readonly<
    Record<Kind, Readonly<Record<string, IAutoMovieModelOption<Dimension>>>>
  > = GATE_PASSAGES;

  /**
   * The affordance ids. A person walks through the lane along `Z`:
   *
   * - `passage`: the floor-level nominal lane, an aperture.
   * - `top`: the top of the cabinet at `-X`, a surface.
   * - `barrierArm`: a turnstile's hub, a hinge whose `+Y` points out of the
   *   cabinet and down. A third of a turn puts the next arm across the lane.
   * - `armBar`: the outer half of the level arm, a round bar along `+X` a hand
   *   or a hip pushes; it rides `barrierArm`.
   * - `leftWing`, `rightWing`: the hinges of a speed gate's wings on the `+X` and
   *   the `-X` cabinet. A positive turn swings either toward `+Z` and a
   *   negative one toward `-Z`, by the build's `swing`.
   */
  export type Affordance =
    | "passage"
    | "top"
    | "barrierArm"
    | "armBar"
    | "leftWing"
    | "rightWing";

  /**
   * Lane span, cabinet width, height and length, barrier height and turnstile
   * arm reach and diameter in metres. Supply wing thickness for a speed gate. Mass is in kilograms.
   */
  export type Dimension = "wing"
    | "passage"
    | "width"
    | "height"
    | "length"
    | "barrier"
    | "reach"
    | "arm"
    | "mass";

  /** Metres for physical gate dimensions and kilograms for mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GATE_UNITS;

  /**
   * Required gate kind, optional lane and scene ID, and dimensions applicable
   * to that kind.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    mass: number;

    /** Selects the cabinet and barrier arrangement and its measurement bands. */
    kind: Kind;

    /** Selects a nominal lane width from the chosen kind's catalogue. */
    lane?: Passage;

    /** Scene object ID, defaulting to `gate`. */
    id?: string;

    /**
     * Whether the sizes are the catalogue's or a specimen's of the author's own,
     * who then states every one, the `passage` in place of a lane; the
     * catalogue's when absent.
     */
    sizes?: "published" | "specimen";

    /** What the gate is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a gate is made to, metres unless stated. */
  export interface IBuild {
    /**
     * A turnstile's hub: how far its head stands out of the cabinet, its radius,
     * and the degrees it turns.
     */
    hub: {
      reach: number;
      radius: number;
      turn: number;
    };

    /**
     * A speed gate's wings: their lower edge above the floor, the diameter of the
     * post each turns on, what stays free between the two, and the degrees each
     * swings either way.
     */
    wing: {
      foot: number;
      post: number;
      gap: number;
      swing: number;
    };
  }

  /** The build a gate takes where the author states none. */
  export const BUILD: Readonly<IBuild> = GATE_BUILD;

  /**
   * What of a gate has a color of its own:
   *
   * - `cabinet`: the cabinets.
   * - `metal`: the arms, the hub and the posts.
   * - `wing`: a speed gate's wings.
   */
  export type Colored = "cabinet" | "metal" | "wing";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = GATE_COLORS;

  /**
   * Free dimensions by gate kind. The lane width comes from the catalogue
   * selection.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = GATE_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = GATE_REFERENCE;

  /** Parameters for declaring a turnstile or speed gate as a reusable part. */
  export type IPartParams = IDeclareGatePartParams;

  /**
   * Declare a tripod turnstile or two-cabinet speed gate as a composable part
   * with `release` control, `passage` and `top` sites. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for profiled cabinets, arms and posts.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareGatePart(params);
  }
}
