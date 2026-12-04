import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { ADA_RANGES } from "../internal/building-access/ADA_RANGES";

import {
  createControlArchetype,
} from "../internal/mounted-fixtures/controlOperations";

/**
 * Creates a deterministic control fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeControl {
  /**
   * A hand control on a panel: a ball lever or a selector dial.
   *
   * The panel is the `XY` plane facing `+Z`, not built, and the control's axis
   * stands out of it at the drawn height above the origin on the floor, within
   * the reach range for operable parts.
   *
   * - A lever's hub turns on a shaft along `+Z`, its arm pointing up at rest and
   *   rising off the panel at the drawing's 20 degrees to its ball knob. It is
   *   one of the maker's five levers read, whole: the lever given, or one drawn
   *   from the seed. `knob` is the ball, a handle riding `shaft`, the shaft's
   *   turn about `+Z`; the shaft states no travel, since no source read gives a
   *   lever's throw.
   * - A dial is a selector head, its handle standing proud of the panel; `dial`
   *   turns it about `+Z` by the maker's 45 degrees, and as far the other way
   *   as its `reverse`.
   *
   * @param params The kind, a lever's model and any dimension the author fixes.
   * @param seed The seed that draws a lever's model when it is not given and
   *   every dimension left free inside its band; absent, the first lever and
   *   the middle of each band.
   * @returns The control.
   * @throws {AutoMovieArchetypeRefusal} For a lever the sheet does not list or
   *   a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeControl.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeControl.Affordance,
    AutoMovieArchetypeControl.Dimension
  > {
    return createControlArchetype(params, seed);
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
  export const KINDS: readonly Kind[] = ["lever", "dial"];

  /** The DIN 6337 ball levers read, by their length l1 in millimetres. */
  export type Lever = "63" | "80" | "100" | "125" | "160";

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
   * Each lever's figures, the default first, by its length l1 in millimetres:
   * Elesa+Ganter DIN 6337 ball levers, type L, l1 63, 80, 100, 125 and 160 mm
   * with DIN 319 ball knobs d5 20, 20, 25, 32 and 40 mm, arms d6 8, 9, 11, 15
   * and 18 mm, hubs d3 16, 20, 25, 32 and 40 mm across and b 12, 14.5, 18.5, 24
   * and 30 mm along the bore, weighing 32, 53, 100, 216 and 415 g
   * (https://www.elesa-ganter.com/siteassets/PDF/EN/DIN%206337.pdf).
   */
  export const LEVERS: Readonly<
    Record<Lever, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "63": row(63, 20, 8, 16, 12, 32),
    "80": row(80, 20, 9, 20, 14.5, 53),
    "100": row(100, 25, 11, 25, 18.5, 100),
    "125": row(125, 32, 15, 32, 24, 216),
    "160": row(160, 40, 18, 40, 30, 415),
  };

  /**
   * The selector head read, metres, degrees and kilograms: Schneider Electric
   * Harmony XB4 ZB4BD3, head 28.5 mm across standing 27 mm proud of the panel,
   * "3 positions +/- 45°", product weight 0.04 kg
   * (https://assets.cef.co.uk/downloads/pdg/tele_zb4bd3_datasheet/tele_zb4bd3_datasheet.pdf).
   */
  export const SELECTOR: Readonly<ISelector> = {
    head: 28.5 * AutoMovieArchetypeUnits.MILLIMETRE,
    proud: 27 * AutoMovieArchetypeUnits.MILLIMETRE,
    turn: 45,
    mass: 0.04,
  };

  /**
   * The affordance ids:
   *
   * - `knob`: a lever's ball, a handle riding `shaft`.
   * - `shaft`: a lever's turn about `+Z`, carrying its hub, arm and ball; it
   *   states no travel.
   * - `dial`: a dial's head, turned about `+Z`.
   */
  export type Affordance = "knob" | "shaft" | "dial";

  /**
   * The dimensions: `height`, the control's axis above the floor, metres, free;
   * and a lever's figures, its model's.
   */
  export type Dimension = "height" | LeverDimension;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    length: "m",
    knob: "m",
    arm: "m",
    hub: "m",
    bore: "m",
    mass: "kg",
  };

  /** The parameters: the kind, and the height fixed to a value inside its band. */
  export type IParams = ILeverParams | IDialParams;

  /** A DIN 6337 lever, optionally with a fixed lever model. */
  export interface ILeverParams extends ISharedParams {
    /** Selects a DIN 6337 lever. */
    kind: "lever";
  }

  /** A selector dial, which has no lever model. */
  export interface IDialParams extends ISharedParams {
    /** Selects a selector dial. */
    kind: "dial";

    /** A dial has no lever model. */
    lever?: never;
  }

  /** The band of the free dimension. */
  export const BANDS: Readonly<Record<"height", IAutoMovieArchetypeBand>> = {
    height: AutoMovieArchetypeBand.metres(
      ADA_RANGES.reach.low,
      ADA_RANGES.reach.high,
      ADA_RANGES.reach.source,
    ),
  };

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
   * The parameters a lever and a dial share. `height`, in metres, overrides the
   * control's height; out of its band it is refused, and when absent it is
   * drawn from the seed.
   */
  interface ISharedParams extends Partial<Record<"height", number>> {
    /** Which control. */
    kind: Kind;

    /** A lever's model; drawn from the seed when absent. A dial has none. */
    lever?: Lever;

    /** The model's id, unique in a scene; `control` when absent. */
    id?: string;
  }
}

/*
 * One DIN 6337 row in metres and kilograms, from the sheet's millimetres and
 * grams.
 * Parameter length: The length l1, millimetres.
 * Parameter knob: The knob d5, millimetres.
 * Parameter arm: The arm d6, millimetres.
 * Parameter hub: The hub d3, millimetres.
 * Parameter bore: The hub's length b along the bore, millimetres.
 * Parameter grams: The mass, grams.
 * Returns: The lever's figures.
 */
function row(
  length: number,
  knob: number,
  arm: number,
  hub: number,
  bore: number,
  grams: number,
): Readonly<Record<AutoMovieArchetypeControl.LeverDimension, number>> {
  return {
    length: length * AutoMovieArchetypeUnits.MILLIMETRE,
    knob: knob * AutoMovieArchetypeUnits.MILLIMETRE,
    arm: arm * AutoMovieArchetypeUnits.MILLIMETRE,
    hub: hub * AutoMovieArchetypeUnits.MILLIMETRE,
    bore: bore * AutoMovieArchetypeUnits.MILLIMETRE,
    mass: grams / 1000,
  };
}
