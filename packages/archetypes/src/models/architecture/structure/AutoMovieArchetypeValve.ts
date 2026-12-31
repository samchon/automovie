import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareValvePart } from "../../../internal/architecture-parts/declareValvePart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { VALVE_COLORS } from "../../../internal/plumbing-fixtures/VALVE_COLORS";
import { VALVE_MODELS } from "../../../internal/plumbing-fixtures/VALVE_MODELS";
import { VALVE_UNITS } from "../../../internal/plumbing-fixtures/VALVE_UNITS";
import { createValve } from "../../../internal/plumbing-fixtures/createValve";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A gate valve on a pipe, whose handwheel lifts the gate. */
export namespace AutoMovieArchetypeValve {
  /**
   * A gate valve on a pipe, opened and closed by its handwheel.
   *
   * The pipe runs along `X` through the valve's round body, which lies on the
   * floor under the origin; bonnet and stem rise along `+Y` to the handwheel,
   * which lies level at the valve's height open above the pipe's axis. It is one
   * of the maker's two valves read, whole, the model given or one drawn from the
   * seed, or a valve its author measured. It is declared closed, its gate across
   * the pipe. `wheel` is the handwheel, a wheel turned about `+Y`, seen from
   * above against the clock, until its screw has raised the gate by the bore
   * through its slot in the body into the hollow bonnet.
   *
   * It rests on its iron pipe: steel on concrete
   * (`AutoMovieArchetypeFriction`).
   *
   * @param params The model and any dimension the author fixes.
   * @param seed The seed that draws the model when it is not given and every
   *   dimension left free inside its band. Without a seed, a model or dimension
   *   left free is reported.
   * @returns The fixture declaration.
   */
  export function create(
    params: AutoMovieArchetypeValve.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeValve.Affordance,
    AutoMovieArchetypeValve.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createValve(physical, seed),
      detail,
      FITTING_DETAILS.valve,
    );
  }

  /**
   * The valves read, NIBCO F-617-ON class 125 iron gate valves:
   *
   * - `4in`: the 4 in (100 mm) valve.
   * - `6in`: the 6 in (150 mm) valve.
   */
  export type Model = keyof typeof VALVE_MODELS;

  /**
   * Each valve's figures, metres: NIBCO F-617-ON class 125
   * iron gate valve sheet, the 4 in (100 mm) valve 24.00 in (610 mm) high open
   * with a 10 in (254 mm) handwheel, the 6 in (150 mm) valve 31.06 in (789 mm)
   * high open with a 12 in (305 mm) handwheel, the handwheel the drawing's
   * dimension C (https://cdn.bath1.com/pdf/nibco/FT617ONBI.pdf).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = VALVE_MODELS;

  /**
   * The affordance ids:
   *
   * - `wheel`: the handwheel turned about `+Y`.
   * - `gate`: the gate's slide up along `+Y`, which follows the wheel.
   */
  export type Affordance = "gate" | "wheel";

  /** The dimensions of a model read, which only a specimen states. */
  export type Published = "bore" | "height" | "wheel";

  /**
   * The dimensions, metres unless stated:
   *
   * - `bore`: the pipe's nominal bore, its model's.
   * - `height`: the valve's height open above the pipe's axis, its model's.
   * - `wheel`: the handwheel's diameter, its model's.
   * - `pipeLength`, `pipeWall`: the pipe's; the bonnet's wall is as thick.
   * - `bodyDiameter`, `bodyLength`: the round body's, across and along the pipe.
   * - `gateThickness`: the gate's.
   * - `stemLead`: how far one turn of the wheel raises the gate.
   * - `bonnetDiameter`: the bonnet's.
   * - `bonnetHeight`: the bonnet's top over the pipe's.
   * - `stemDiameter`, `rimDiameter`, `spokeDiameter`: the round bars'.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | Published
    | "pipeLength"
    | "pipeWall"
    | "bodyDiameter"
    | "bodyLength"
    | "gateThickness"
    | "stemLead"
    | "bonnetDiameter"
    | "bonnetHeight"
    | "stemDiameter"
    | "rimDiameter"
    | "spokeDiameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VALVE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the pipe, the body and the bonnet.
   * - `wheel`: the handwheel.
   * - `stem`: the stem and the gate.
   */
  export type Colored = "body" | "wheel" | "stem";

  /** The authored colors of a valve whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = VALVE_COLORS;

  /** The parameters: the model or a specimen's measures, and the author's own. */
  export interface IParams
    extends
      Partial<Record<Published, number>>,
      Record<Exclude<Dimension, Published>, number>,
      AutoMovieArchetypeDetail.IOptions {
    /**
     * `published`, when absent, is a model read. `specimen` is a valve the
     * author measured, who then states its bore, height and wheel.
     */
    source?: "published" | "specimen";

    /** Which valve; drawn from the seed when absent. */
    model?: Model;

    /**
     * How many spokes the handwheel has.
     *
     * @type uint32
     * @minimum 1
     * @default 4
     */
    spokes?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `valve` when absent. */
    id?: string;
    location?: IAutoMovieCompilerLocation;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;

  /** Reference installation measurements for each valve model, in metres and kilograms. */
  export const REFERENCE = {
    "4in": {
      pipeLength: 0.65,
      pipeWall: 0.008,
      bodyDiameter: 0.2,
      bodyLength: 0.23,
      bonnetDiameter: 0.13,
      bonnetHeight: 0.25,
      gateThickness: 0.03,
      stemLead: 0.008,
      stemDiameter: 0.024,
      rimDiameter: 0.02,
      spokeDiameter: 0.014,
      mass: 65,
    },
    "6in": {
      pipeLength: 0.65,
      pipeWall: 0.008,
      bodyDiameter: 0.26,
      bodyLength: 0.28,
      bonnetDiameter: 0.18,
      bonnetHeight: 0.3,
      gateThickness: 0.03,
      stemLead: 0.008,
      stemDiameter: 0.024,
      rimDiameter: 0.02,
      spokeDiameter: 0.014,
      mass: 105,
    },
  } as const;

  /** Parameters for declaring a gate valve as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Published valve size (`"4in"` or `"6in"`). Defaults to `"4in"`. */
    readonly model?: Model;

    /** `"published"` (default) uses catalogue bore/height/wheel; `"specimen"` takes authored values. */
    readonly source?: "published" | "specimen";

    /** Number of handwheel spokes. Default `4`. */
    readonly spokes?: number;

    /** Colors in place of {@link COLORS}, `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a gate valve as a reusable part exposing `wheel` control/site and coupled `gate` follower.
   * Supports `detail: "low"` and `detail: "high"` (ringed bonnet and sleeved spokes) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareValvePart(params);
  }
}
