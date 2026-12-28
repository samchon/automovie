import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { declareTapPart } from "../../../internal/part-templates/interior/declareTapPart";
import { TAP_BANDS } from "../../../internal/plumbing-fixtures/TAP_BANDS";
import { TAP_COLORS } from "../../../internal/plumbing-fixtures/TAP_COLORS";
import { TAP_UNITS } from "../../../internal/plumbing-fixtures/TAP_UNITS";
import { createTapArchetype } from "../../../internal/plumbing-fixtures/createTapArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeMixer } from "./AutoMovieArchetypeMixer";

/** A single-lever mixer tap, which turns for heat and lifts for flow. */
export namespace AutoMovieArchetypeTap {
  /**
   * A single-lever mixer tap of a sink or a basin.
   *
   * It stands on the counter at the origin, its body rising along `+Y` and its
   * spout reaching out along `+Z` over the basin, toward whoever uses it.
   * `lever` is the lever's hub on the body's top, a knob turned about its
   * upright axis, `+Y` up toward the hand that comes from above; `mouth` the
   * spout's mouth, facing down, where the water comes out and a hand or a glass
   * is held under.
   *
   * @param params Any dimension the author fixes.
   * @param seed Draws within each free dimension's band.
   * @returns The fixture declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeTap.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTap.Affordance,
    AutoMovieArchetypeTap.Dimension
  > {
    return dressModel(
      createTapArchetype(params, seed),
      detail,
      FIXTURE_DETAILS.sanitary,
    );
  }

  /**
   * The affordance ids:
   *
   * - `lever`: the lever's hub, a knob turned about `+Y`.
   * - `lift`: the lever's lift about a level axis across the body's back edge, a
   *   hinge that lets the water run. It rides `lever`, so a turned lever lifts
   *   in its turned plane.
   * - `mouth`: the spout's mouth, facing down.
   */
  export type Affordance = "lever" | "lift" | "mouth";

  /** The dimensions of the published series. */
  export type Published = "height" | "reach" | "outlet";

  /**
   * The dimensions, metres unless stated:
   *
   * - `height`: the body's top above the counter.
   * - `diameter`: the body's.
   * - `reach`: the spout's mouth out from the body's axis.
   * - `outlet`: the spout's mouth above the counter.
   * - `spoutDiameter`: the spout's.
   * - `leverWidth`, `leverHeight`, `leverDepth`: the lever's, across, up and
   *   along itself.
   * - `turn`: the lever's from cold to hot, degrees.
   * - `lift`: the lever's from closed to full flow, degrees.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | Published
    | "diameter"
    | "spoutDiameter"
    | "leverWidth"
    | "leverHeight"
    | "leverDepth"
    | "turn"
    | "lift"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TAP_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the body and the spout.
   * - `lever`: the lever.
   */
  export type Colored = "body" | "lever";

  /** The authored colors of a mixer whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TAP_COLORS;

  /** The parameters: the author's measures and any published one to fix. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Published, number>>,
      Record<Exclude<Dimension, Published>, number> {
    /** The model's id, unique in a scene; `tap` when absent. */
    id?: string;
    location?: IAutoMovieCompilerLocation;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * `published`, when absent, is a mixer of the read series. `specimen` is one
     * the author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
  }

  /** The published series' range of each dimension it gives. */
  export const BANDS: Readonly<Record<Published, IAutoMovieModelBand>> =
    TAP_BANDS;

  /** Reference installation measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    diameter: 0.04,
    spoutDiameter: 0.02,
    turn: 90,
    lift: 25,
    leverWidth: 0.015,
    leverHeight: 0.012,
    leverDepth: 0.09,
    mass: 1,
  } as const;

  /** What a mixer tap part is made to: any size over {@link REFERENCE} and {@link BANDS}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** The water that leaves the spout. Absent, nothing pours and there is no `pouring`. */
    readonly stream?: AutoMovieArchetypeMixer.IStream;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a mixer tap as a part whose controls, ports and sites carry the names of
   * {@link Affordance}, with the site `leverGrip` on the lever. Its `base` port is in the middle
   * of its foot on the counter.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTapPart(params);
  }
}
