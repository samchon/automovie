import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { MONITOR_UNITS } from "../../../internal/desk-monitor/MONITOR_UNITS";
import { createDeskMonitorArchetype } from "../../../internal/desk-monitor/createDeskMonitorArchetype";

/** Declares a desk monitor, single or a pair on one stand. */
export namespace AutoMovieArchetypeDeskMonitor {
  /**
   * Declare a monitor facing `+Z` on a base that rests at height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createDeskMonitorArchetype(params, seed);
  }

  /** One panel, or two panels on one crossbar. */
  export type Kind = "single" | "dualStand";

  /**
   * - `screen`, `secondScreen`: the display planes a gaze reads.
   * - `bezelGrip`, `secondBezelGrip`: the top edge of a panel.
   * - `powerButton`, `secondPowerButton`: buttons under a panel, pressed up.
   * - `baseSupport`: the underside of the base.
   * - `height`, `tilt`: the column slider and the panel tilt.
   */
  export type Affordance =
    | "screen"
    | "secondScreen"
    | "bezelGrip"
    | "secondBezelGrip"
    | "powerButton"
    | "secondPowerButton"
    | "baseSupport"
    | "height"
    | "tilt";

  /** Sizes in metres and the mass in kilograms. */
  export type Dimension =
    | "panelWidth"
    | "panelHeight"
    | "panelThickness"
    | "bezel"
    | "standHeight"
    | "columnTravel"
    | "columnWidth"
    | "baseWidth"
    | "baseDepth"
    | "baseThickness"
    | "buttonDiameter"
    | "buttonTravel"
    | "screenGap"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MONITOR_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { single: {}, dualStand: {} };

  const layout = {
    panelWidth: 0.55,
    panelHeight: 0.33,
    panelThickness: 0.02,
    bezel: 0.008,
    standHeight: 0.28,
    columnTravel: 0.1,
    columnWidth: 0.05,
    baseWidth: 0.24,
    baseDepth: 0.18,
    baseThickness: 0.012,
    buttonDiameter: 0.012,
    buttonTravel: 0.001,
    mass: 5,
  } as const;

  /** One authored layout of each kind, in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    single: layout,
    dualStand: { ...layout, baseWidth: 0.4, screenGap: 0.02, mass: 9 },
  };
}
