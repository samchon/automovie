import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { MONITOR_BUILD } from "../../../internal/desk-monitor/MONITOR_BUILD";
import { MONITOR_COLORS } from "../../../internal/desk-monitor/MONITOR_COLORS";
import { MONITOR_UNITS } from "../../../internal/desk-monitor/MONITOR_UNITS";
import { createDeskMonitorArchetype } from "../../../internal/desk-monitor/createDeskMonitorArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareDeskMonitorPart } from "../../../internal/device-forms/declareDeskMonitorPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a desk monitor of one panel or of several side by side on one stand. */
export namespace AutoMovieArchetypeDeskMonitor {
  /**
   * Declare a monitor facing `+Z` on a base that rests at height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...own } = params;
    return dressModel(
      createDeskMonitorArchetype(own, seed),
      detail,
      PROP_DETAILS.monitor,
    );
  }

  /**
   * A monitor on its stand as a composable part, at the sizes of {@link REFERENCE} where the
   * author states no other.
   *
   * The column, the nod and every power button are controls of their own, by the names of
   * {@link Affordance}. Each `powerInlet` is also a port to which the end of a cord is fixed.
   * The reference mass holds for the reference monitor, and any other weighs by its matter
   * unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDeskMonitorPart(params, REFERENCE, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** `single` when absent. */
    readonly kind?: Kind;

    /**
     * How many panels stand side by side; the kind's one or two when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly panels?: number;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole monitor, kilograms. */
    readonly kg?: number;
  }

  /** One panel, or two panels on one crossbar, unless `panels` counts them. */
  export type Kind = "single" | "dualStand";

  /**
   * - `face`, `secondFace`: the display planes a gaze reads.
   * - `bezelGrip`, `secondBezelGrip`: the top edge of a panel.
   * - `powerButton`, `secondPowerButton`: buttons under a panel, pressed up.
   * - `powerInlet`, `secondPowerInlet`: the sockets at the back that take a cord.
   * - `face3`, `bezelGrip3`, `powerButton3`, `powerInlet3` and on: the same of the
   *   third panel and of each further one. The panels are counted from `+X`.
   * - `baseSupport`: the underside of the base.
   * - `height`, `tilt`: the column's draw and the panels' nod, positive forward.
   */
  export type Affordance =
    | "face"
    | "secondFace"
    | "bezelGrip"
    | "secondBezelGrip"
    | "powerButton"
    | "secondPowerButton"
    | "powerButtonPush"
    | "secondPowerButtonPush"
    | "powerInlet"
    | "secondPowerInlet"
    | `${"face" | "bezelGrip" | "powerButton" | "powerButtonPush" | "powerInlet"}${number}`
    | "baseSupport"
    | "height"
    | "tilt";

  /**
   * Sizes in metres, turns in degrees and the mass in kilograms. `standHeight`
   * is the height of the panel's middle above the base, and `screenGap` the room
   * between two neighbouring panels.
   */
  export type Dimension =
    | "panelWidth"
    | "panelHeight"
    | "panelThickness"
    | "bezel"
    | "standHeight"
    | "sleeveHeight"
    | "columnTravel"
    | "columnWidth"
    | "baseWidth"
    | "baseDepth"
    | "baseThickness"
    | "tiltBack"
    | "tiltForward"
    | "buttonDiameter"
    | "buttonTravel"
    | "screenGap"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;

    /**
     * How many panels stand side by side; the kind's one or two when absent. More
     * than one have a `screenGap` between them.
     *
     * @type uint32
     * @minimum 1
     */
    panels?: number;

    /** What the monitor is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a stand is made, in shares of the column's width unless stated. */
  export interface IBuild {
    /** The sleeve's bore. */
    bore: number;

    /** The column that slides in it. */
    column: number;

    /** The tilt head. */
    head: IHead;

    /** The crossbar of several panels. */
    bar: IBar;

    /** The panel in depth. */
    panel: IPanel;

    /** How far the edges of the stand are cut. */
    edge: IEdges;

    /** The power button's place from the middle, of the panel's width. */
    button: number;

    /** How far the power button stands out, of its diameter. */
    cap: number;

    /** The power inlet's place below the middle, of the panel's height. */
    inlet: number;
  }

  /** The tilt head behind the panel. */
  export interface IHead {
    width: number;
    height: number;
  }

  /** The crossbar that carries several panels. */
  export interface IBar {
    height: number;
    depth: number;
  }

  /** A panel in depth, of its thickness. */
  export interface IPanel {
    /** The closed housing behind the screen; the bezel stands before it. */
    back: number;

    /** The screen's glass on the housing. */
    glass: number;
  }

  /** The bevels of a stand. */
  export interface IEdges {
    /** Of the base, of its thickness. */
    base: number;

    /** Of the tilt head, of the column's width. */
    head: number;

    /** Of the crossbar, of the column's width. */
    bar: number;
  }

  /** The build of a monitor whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = MONITOR_BUILD;

  /**
   * What of a monitor on its stand has a color of its own:
   *
   * - `stand`: the base and the tilt head.
   * - `sleeve`: the sleeve.
   * - `column`: the column and the crossbar.
   * - `panel`: the panel and its bezel.
   * - `face`: the screen.
   * - `button`: the power button.
   */
  export type Colored =
    | "stand"
    | "sleeve"
    | "column"
    | "panel"
    | "screen"
    | "button";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = MONITOR_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MONITOR_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { single: {}, dualStand: {} };

  const layout = {
    panelWidth: 0.55,
    panelHeight: 0.33,
    panelThickness: 0.025,
    bezel: 0.008,
    standHeight: 0.28,
    sleeveHeight: 0.16,
    columnTravel: 0.1,
    columnWidth: 0.05,
    baseWidth: 0.24,
    baseDepth: 0.2,
    baseThickness: 0.012,
    tiltBack: 20,
    tiltForward: 5,
    buttonDiameter: 0.012,
    buttonTravel: 0.001,
    mass: 5,
  } as const;

  /** One layout of each kind; its sizes are estimates. */
  export const REFERENCE = {
    single: layout,
    dualStand: {
      ...layout,
      baseWidth: 0.4,
      baseDepth: 0.26,
      screenGap: 0.02,
      mass: 9,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      single: true,
      dualStand: true,
    }),
  } as const;
}
