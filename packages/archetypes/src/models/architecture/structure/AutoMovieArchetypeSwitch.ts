import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareSwitchPart } from "../../../internal/architecture-parts/declareSwitchPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { SWITCH_BANDS } from "../../../internal/mounted-fixtures/SWITCH_BANDS";
import { SWITCH_UNITS } from "../../../internal/mounted-fixtures/SWITCH_UNITS";
import { createSwitchArchetype } from "../../../internal/mounted-fixtures/createSwitchArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a control on a wall that a finger presses, a rocker or a button. */
export namespace AutoMovieArchetypeSwitch {
  /**
   * A wall control pressed with a finger: a rocker light switch or a round call
   * button.
   *
   * The control sits on a wall plate in the `XY` plane, facing `+Z`, at its
   * mounting height above the origin on the floor. A button's face goes straight
   * into the opening of the plate. A rocker tilts about its middle: a finger on
   * its `upper` or `lower` half sends that end into the plate. It is declared
   * level, midway between its two positions, which are its full travel either
   * way.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Draws each dimension left free inside its band. Without a seed
   *   a free dimension is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeSwitch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSwitch.Affordance,
    AutoMovieArchetypeSwitch.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createSwitchArchetype(own, seed),
      detail,
      params.kind === "button"
        ? FIXTURE_DETAILS.callButton
        : FIXTURE_DETAILS.rocker,
    );
  }

  /**
   * The kinds of wall control:
   *
   * - `rocker`: a rocker light switch.
   * - `button`: a round call button.
   */
  export type Kind = "rocker" | "button";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    rocker: true,
    button: true,
  });

  /**
   * The affordance ids:
   *
   * - `press`: the button pressed into the wall, or the rocker's hinge, whose
   *   positive turn sends the upper end in.
   * - `upper`, `lower`: the two halves of a rocker's face, which ride it.
   */
  export type Affordance = "press" | "upper" | "lower";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the control's centre above the floor.
   * - `size`: a rocker's height, or a button's diameter.
   * - `width`: a rocker's width; a button's diameter.
   * - `travel`: how far a button is pressed in.
   * - `tilt`: how far a rocker turns either way, degrees.
   * - `faceDepth`: how far the face stands off its plate.
   * - `plateDepth`: how far the plate stands off the wall.
   * - `margin`: the plate's width round the face.
   * - `mass`: kilograms.
   *
   * For a rocker the compiler reads `tiltDip`, how far one end of the tilted face
   * lies behind the other.
   */
  export type Dimension = AuthoredDimension | "tiltDip";

  /** The dimensions an author may state. */
  export type AuthoredDimension =
    | "height"
    | "size"
    | "width"
    | "travel"
    | "tilt"
    | "faceDepth"
    | "plateDepth"
    | "margin"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = SWITCH_UNITS;

  /**
   * The parameters: the kind, and any free dimension the author states. The
   * published range is only what a seed draws from. The ADA Standards ask for a
   * call button 3/4 in (19 mm) across (407.2.1.2), and an author may state another.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<AuthoredDimension, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which control. */
    kind: Kind;

    /** The model's id, unique in a scene; `switch` when absent. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<"plate" | "face", string>>>;
  }

  /** The cited band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = SWITCH_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres, degrees and kilograms. */
  export const REFERENCE = {
    rocker: {
      size: 0.105,
      width: 0.04,
      tilt: 4,
      faceDepth: 0.006,
      plateDepth: 0.004,
      margin: 0.015,
      mass: 0.075,
    },
    button: {
      size: 0.025,
      width: 0.025,
      travel: 0.002,
      faceDepth: 0.006,
      plateDepth: 0.004,
      margin: 0.015,
      mass: 0.075,
    },
  } as const;

  /** Parameters for declaring a rocker switch or round call button as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<AuthoredDimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Control kind (`"rocker"` or `"button"`). Defaults to `"rocker"`. */
    readonly kind?: Kind;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<"plate" | "face", string>>>;
  }

  /**
   * Declare a wall switch or call button as a reusable part exposing `press` control (plus
   * `upper`/`lower` sites for a rocker, `press` site for a button).
   * Supports `detail: "low"` and `detail: "high"` (moulded rocker face or bevelled button disc) on its use.
   */
  export function part(params: IPartParams = { kind: "rocker" }): IAutoMoviePartAssembly {
    return declareSwitchPart(params);
  }
}
