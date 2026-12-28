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
import { CONTROL_BANDS } from "../../../internal/mounted-fixtures/CONTROL_BANDS";
import { CONTROL_LEVERS } from "../../../internal/mounted-fixtures/CONTROL_LEVERS";
import { CONTROL_SELECTOR } from "../../../internal/mounted-fixtures/CONTROL_SELECTOR";
import { CONTROL_UNITS } from "../../../internal/mounted-fixtures/CONTROL_UNITS";
import { DIAL_BUILD } from "../../../internal/mounted-fixtures/DIAL_BUILD";
import { createControlArchetype } from "../../../internal/mounted-fixtures/createControlArchetype";
import { declareControlPart } from "../../../internal/part-templates/interior/declareControlPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a control on a panel that a hand turns or tilts, a dial or a lever. */
export namespace AutoMovieArchetypeControl {
  /**
   * A hand control on a panel: a ball lever or a selector dial.
   *
   * The panel is the `XY` plane facing `+Z`, not built, and the control's axis
   * stands out of it above the origin on the floor, at the author's height or at
   * one drawn within the reach range for operable parts.
   *
   * - A lever's hub turns on a shaft along `+Z`, its arm pointing up at rest and
   *   rising off the panel to its ball knob. It is one of the maker's five levers
   *   read, whole, the lever given or one drawn from the seed, or a `specimen`
   *   of the author's own sizes. `knob` is the ball, a handle riding `shaft`,
   *   the shaft's turn about `+Z`. The shaft turns all the way round unless its
   *   author states where it stops.
   * - A dial is a selector head with a bar across it, standing proud of the
   *   panel, at the maker's sizes or the author's; `dial` turns it about `+Z` by
   *   the maker's 45 degrees, and as far the other way as its `reverse`.
   *
   * @param params The kind, a lever's model and any dimension the author fixes.
   * @param seed The seed that draws a lever's model when it is not given and
   *   every dimension left free inside its band. Without a seed, a model or
   *   dimension left free is reported.
   * @returns The admitted model or findings about the authored inputs.
   */
  export function create(
    params: AutoMovieArchetypeControl.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeControl.Affordance,
    AutoMovieArchetypeControl.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createControlArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.control,
    );
  }

  /**
   * The kinds of panel control:
   *
   * - `lever`: a ball lever whose hub turns on a shaft, one of the maker's five
   *   levers.
   * - `dial`: a selector dial with a handle standing proud of the panel.
   */
  export type Kind = "lever" | "dial";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    lever: true,
    dial: true,
  });

  /** The DIN 6337 ball levers read, by their length l1 in millimetres. */
  export type Lever = keyof typeof CONTROL_LEVERS;

  /**
   * A lever's figures, its model's, metres and kilograms: `length` from the
   * hub's centre to the knob's, `knob`, `arm` and `hub` across, `bore` the hub
   * along the bore, and `mass`.
   */
  export type LeverDimension =
    | "length"
    | "knob"
    | "arm"
    | "hub"
    | "bore"
    | "mass";

  /**
   * Each lever's figures, by its length l1 in millimetres:
   * Elesa+Ganter DIN 6337 ball levers, type L, l1 63, 80, 100, 125 and 160 mm
   * with DIN 319 ball knobs d5 20, 20, 25, 32 and 40 mm, arms d6 8, 9, 11, 15
   * and 18 mm, hubs d3 16, 20, 25, 32 and 40 mm across and b 12, 14.5, 18.5, 24
   * and 30 mm along the bore, weighing 32, 53, 100, 216 and 415 g
   * (https://www.elesa-ganter.com/siteassets/PDF/EN/DIN%206337.pdf).
   */
  export const LEVERS: Readonly<
    Record<Lever, Readonly<Partial<Record<Dimension, number>>>>
  > = CONTROL_LEVERS;

  /**
   * The selector head read, metres, degrees and kilograms: Schneider Electric
   * Harmony XB4 ZB4BD3, head 28.5 mm across standing 27 mm proud of the panel,
   * "3 positions +/- 45°", product weight 0.04 kg
   * (https://assets.cef.co.uk/downloads/pdg/tele_zb4bd3_datasheet/tele_zb4bd3_datasheet.pdf).
   */
  export const SELECTOR: Readonly<ISelector> = CONTROL_SELECTOR;

  /**
   * The affordance ids:
   *
   * - `knob`: a lever's ball, a handle riding `shaft`.
   * - `shaft`: a lever's turn about `+Z`, carrying its hub, arm and ball: a crank
   *   without a stop, or a knob with the author's `turn` and `reverse`.
   * - `dial`: a dial's head, turned about `+Z`.
   */
  export type Affordance = "knob" | "shaft" | "dial";

  /**
   * The dimensions, metres unless stated:
   *
   * - `height`: the control's axis above the floor.
   * - `LeverDimension`: a lever's figures, its model's or its author's.
   * - `rise`: a lever's arm off the panel, degrees; the drawing's 20 when absent.
   * - `radius`: how far a lever's knob then lies from its axis.
   * - `head`, `proud`: a dial's diameter and how far it stands off the panel.
   * - `turn`, `reverse`: how far the control turns either way from rest, degrees.
   */
  export type Dimension =
    | "height"
    | LeverDimension
    | "rise"
    | "radius"
    | "head"
    | "proud"
    | "turn"
    | "reverse";

  /**
   * Where a control takes its sizes from: `published` is one maker's product and
   * `specimen` the author's own.
   */
  export type Source = "published" | "specimen";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CONTROL_UNITS;

  /** The parameters: the kind, and any dimension the author states. */
  export type IParams = ILeverParams | IDialParams;

  /** A DIN 6337 lever, optionally with a fixed lever model. */
  export interface ILeverParams extends ISharedParams {
    /** Selects a DIN 6337 lever. */
    kind: "lever";

    /** Colors in place of the authored ones: of hub and arm, and of the ball. */
    colors?: Readonly<Partial<Record<"lever" | "knob", string>>>;
  }

  /** A selector dial, which has no lever model. */
  export interface IDialParams extends ISharedParams {
    /** Selects a selector dial. */
    kind: "dial";

    /** Colors in place of the authored ones: of the head and of its bar. */
    colors?: Readonly<Partial<Record<"head" | "bar", string>>>;

    /** What the head is made to, over {@link DIAL}. */
    build?: Partial<IDialBuild>;

    /** A dial has no lever model. */
    lever?: never;
  }

  /** How a selector head is made. */
  export interface IDialBuild {
    /** The round bezel's height, of how far the head stands proud. */
    bezel: number;

    /** The bar's length and its width, of the head's diameter. */
    barLength: number;
    barWidth: number;
  }

  /** The build of a dial whose author states none; an estimate. */
  export const DIAL: Readonly<IDialBuild> = DIAL_BUILD;

  /** The band of the free dimension. */
  export const BANDS: Readonly<Record<"height", IAutoMovieModelBand>> =
    CONTROL_BANDS;

  /**
   * The measured selector dial `SELECTOR`: its head size, how far it stands
   * proud, its turn and its weight.
   */
  export interface ISelector {
    /** The head's width across, metres. */
    head: number;

    /** How far the head stands proud of the panel, metres. */
    proud: number;

    /** The turn to each side of centre, degrees. */
    turn: number;

    /** The product's weight, kilograms. */
    mass: number;
  }

  /**
   * The parameters a lever and a dial share. A `height` left out is drawn from
   * the seed. A `specimen` states each of its kind's sizes, and a `published`
   * control reports other sizes than its maker's.
   */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Exclude<Dimension, "radius">, number>> {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which control. */
    kind: Kind;

    /** Whose sizes the control has, `published` when absent. */
    source?: Source;

    /** A lever's model; drawn from the seed when absent. A dial has none. */
    lever?: Lever;

    /** The model's id, unique in a scene; `control` when absent. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a control part is made to. */
  export type IPartParams = ILeverPartParams | IDialPartParams;

  /** What a lever part is made to: any size over those of its model in {@link LEVERS}. */
  export interface ILeverPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            "height" | "rise" | "turn" | "reverse" | Exclude<LeverDimension, "mass">,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "lever";

    /** The maker's lever. Absent, the middle one of those read. */
    readonly lever?: Lever;
  }

  /** What a dial part is made to: any size over {@link SELECTOR}. */
  export interface IDialPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            "height" | "head" | "proud" | "turn" | "reverse",
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "dial";

    /** What differs from {@link DIAL}. */
    readonly build?: Readonly<Partial<IDialBuild>>;
  }

  /** What both kinds of control part share. */
  export interface IPartOptions {
    /** Its mass, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a control as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. A dial also has the site `dialFace`. Its `base` port is on the panel at
   * the height of the floor.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareControlPart(params);
  }
}
