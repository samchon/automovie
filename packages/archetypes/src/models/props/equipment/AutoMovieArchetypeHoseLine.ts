import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareHoseLinePart } from "../../../internal/hand-prop-parts/declareHoseLinePart";
import { HOSE_LINE_COLORS } from "../../../internal/handheld-accessories/HOSE_LINE_COLORS";
import { HOSE_LINE_DRESS } from "../../../internal/handheld-accessories/HOSE_LINE_DRESS";
import { createHoseLineArchetype } from "../../../internal/handheld-accessories/createHoseLineArchetype";
import { drawHoseNozzle } from "../../../internal/handheld-accessories/drawHoseNozzle";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a straight run of charged hose with its nozzle. */
export namespace AutoMovieArchetypeHoseLine {
  /**
   * A straight run of charged hose ending in a nozzle.
   *
   * The line runs along `+Z` from its tail at the origin to the nozzle's tip at
   * its length, at the hose's own height, and is open from its bore to the
   * nozzle's outlet but for the ball at its bend. `nozzle` is the nozzle
   * operator's grip on the nozzle's body; `bail` is the shut-off bail straddling
   * the nozzle, a hinge swung over the top toward the operator to open the flow,
   * and `bailTip` its handle, riding it; `backup` is the backup member's grip,
   * `spacing` behind the nozzle, riding `flex`, the line's bend behind the
   * nozzle's coupling, which turns the run behind it about the vertical to
   * either side; `tip` is the outlet, its `+Y` the stream's direction along `+Z`.
   *
   * With the `matter` of its hose the run is limp, and `backup` and `run` move with
   * it. It then has neither `flex` nor `flexPitch`.
   *
   * Use `detail: "high"` to show the coupling's lugs, the nozzle's waist and bumper and a
   * round bail.
   *
   * @param params Source location, the author's own sizes and optional scene id.
   * @returns The hose line declaration and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeHoseLine.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHoseLine.Affordance,
    AutoMovieArchetypeHoseLine.Dimension
  > {
    const { detail, ...line } = params;
    return dressModel(
      createHoseLineArchetype(line),
      detail,
      HOSE_LINE_DRESS,
      drawHoseNozzle,
    );
  }

  /**
   * The line as a composable part, the estimated attack line where the author states no
   * other.
   *
   * It lies along `+Z` with its axis at `Y` zero and has the places and controls of
   * {@link create}. Its port `tail` rides the bent run, where the next length or the pump is
   * coupled on. The estimated mass holds for the estimated sizes, and any other line weighs by
   * its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHoseLinePart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the estimated line, metres and degrees. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Measured properties of the hose. Omit for a rigid line. */
    readonly matter?: IAutoMovieModelLine.IMatter;

    /** Mass of the charged line, kilograms. */
    readonly kg?: number;
  }

  /**
   * The affordance ids. The line runs along `+Z` from its tail at the origin to
   * the nozzle's tip at `length`:
   *
   * - `nozzle`: the nozzle operator's grip on the rearmost `hold` of the nozzle's
   *   body, held in a power grip round its `nozzleDiameter`, with `+Y` up and
   *   `+X` along `+Z`; any turn about it is the same grasp. The holding hand
   *   ends clear behind the bail's hinge.
   * - `bail`: the shut-off bail's hinge through the nozzle, `bailSetback` behind
   *   the tip, its `+Y` axis along `-X`. Swinging it back toward the operator by
   *   up to `bail` degrees opens the flow.
   * - `bailTip`: the bail's handle, a bar `bailWidth` long the operator's fingers
   *   hook in a hook grip, riding `bail`; the grasp exists at one turn only.
   * - `backup`: the backup member's grip on the hose, `spacing` behind the
   *   nozzle, a handle `backup` long held in a power grip round the hose's
   *   `outer` diameter, riding `flexPitch`.
   * - `run`: the whole hose behind its bend, a round handle for any number of
   *   hands anywhere along it, riding `flexPitch`.
   * - `coupling`: the rear of the coupling, a socket along `-Z` where the hose
   *   begins.
   * - `tip`: the nozzle's outlet, a socket whose `+Y` is the stream's direction
   *   along `+Z`.
   * - `flex`: the line's bend behind the nozzle's coupling, an articulation that
   *   turns the run behind it about the vertical, up to `flex` degrees either
   *   way.
   * - `flexPitch`: the same bend's tilt about a level axis along `X`, up to `flex`
   *   degrees either way, riding `flex`; it carries the hose behind the bend.
   */
  export type Affordance =
    | "nozzle"
    | "bail"
    | "bailTip"
    | "backup"
    | "run"
    | "coupling"
    | "tip"
    | "flex"
    | "flexPitch";

  /** The dimensions, as `ISize` explains them. */
  export type Dimension = keyof ISize;

  /** What of a hose line has a colour of its own. */
  export type Colored = keyof typeof HOSE_LINE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = HOSE_LINE_COLORS;

  /** Source location, the author's own sizes and scene id. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `hose` when absent. */
    id?: string;

    /** Sizes in place of those of the estimated attack line. */
    fixed?: Readonly<Partial<ISize>>;

    /** What was measured of the hose's whole cross section; stiff when absent. */
    matter?: IAutoMovieModelLine.IMatter;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The line's size. */
  export interface ISize {
    /** The hose's trade bore, metres. */
    bore: number;

    /** The hose's outer diameter, metres. */
    outer: number;

    /** The modelled run, tail to tip, metres. */
    length: number;

    /** The nozzle's length, metres. */
    nozzle: number;

    /** The nozzle's outer diameter, metres. */
    nozzleDiameter: number;

    /** The diameter the stream leaves by, metres. */
    outlet: number;

    /** The length of the coupling between the hose's bend and the nozzle, metres. */
    coupling: number;

    /** How much of the nozzle's rear the operator holds, metres. */
    hold: number;

    /** The backup's grip behind the nozzle, metres. */
    spacing: number;

    /** The run of hose the backup member holds, metres. */
    backup: number;

    /** The bail's bar from side to side, metres. */
    bailWidth: number;

    /** The bail's bar from its hinge, metres. */
    bailReach: number;

    /** The bail's hinge behind the tip, metres. */
    bailSetback: number;

    /** The thickness of the bail's bar and arms, metres. */
    bailThickness: number;

    /** The line's bend behind the nozzle to either side, degrees. */
    flex: number;

    /** The bail's swing, degrees. */
    bail: number;

    /** The charged run's mass, kilograms. */
    mass: number;
  }
}
