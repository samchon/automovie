import type { IAutoMovieVector3 } from "@automovie/interface";

import { PHYSICAL_STANCE_PRESSURE_BIPED_MOMENTUM_WEIGHT } from "../../internal/physical-stance/PHYSICAL_STANCE_PRESSURE_BIPED_MOMENTUM_WEIGHT";
import { PHYSICAL_STANCE_PRESSURE_BIPED_YAW_WEIGHT } from "../../internal/physical-stance/PHYSICAL_STANCE_PRESSURE_BIPED_YAW_WEIGHT";
import { PHYSICAL_STANCE_PRESSURE_CENTER_OF_PRESSURE_WEIGHT } from "../../internal/physical-stance/PHYSICAL_STANCE_PRESSURE_CENTER_OF_PRESSURE_WEIGHT";
import { objectivePhysicalStancePressure } from "../../internal/physical-stance/objectivePhysicalStancePressure";

/**
 * The stance's weighted whole-body objective.
 *
 * The momentum, yaw and centre-of-pressure weights and the command row.
 */
export namespace AutoMovieCorePhysicalStancePressure {
  /**
   * IHMC's weighted whole-body objective over the contact wrench.
   *
   * The command's foot is named by its limb's place; absent, the stance's.
   */
  export interface IObjective {
    /** Each axis's weight on the force's residual, world x, y and z. */
    force: IAutoMovieVector3;

    /** The yaw rate command's centre of mass and weight, when selected. */
    yaw?: IObjectiveYaw;

    /** The centre of pressure command, when there is one. */
    pressure?: IObjectivePressure;
  }

  /** The pressure object of {@link IObjective}. */
  export interface IObjectivePressure {
    /** The desired centre of pressure, world metres. */
    point: IAutoMovieVector3;
    /** The command's objective weight (`CENTER_OF_PRESSURE_WEIGHT`). */
    weight: number;
    /** The commanded foot's limb's place; all the stance's when absent. */
    limb?: number;
  }

  /** The yaw object of {@link IObjective}. */
  export interface IObjectiveYaw {
    /** The centre of mass the moment is taken about, world metres. */
    center: IAutoMovieVector3;

    /** The command's objective weight. */
    weight: number;
  }

  /**
   * Zulu's linear momentum rate weight, (0.5, 0.5, 0.02) in IHMC's X, Y, Z.
   *
   * Also its recovery weight (develop `ZuluMomentumOptimizationSettings`
   * l.19); here X and Z are horizontal and Y up, and the vertical row is on,
   * as `controlHeightWithMomentum` is true (l.817-819, l.420).
   */
  export const BIPED_MOMENTUM_WEIGHT: Readonly<IAutoMovieVector3> = PHYSICAL_STANCE_PRESSURE_BIPED_MOMENTUM_WEIGHT;

  /**
   * Zulu's yaw angular momentum rate weight (l.21), on while a foot swings.
   *
   * `minimizeAngularMomentumRateZDuringSwing` (l.135-137, l.421).
   */
  export const BIPED_YAW_WEIGHT: number = PHYSICAL_STANCE_PRESSURE_BIPED_YAW_WEIGHT;

  /** The centre-of-pressure command's weight on both rows (develop l.39). */
  export const CENTER_OF_PRESSURE_WEIGHT: number = PHYSICAL_STANCE_PRESSURE_CENTER_OF_PRESSURE_WEIGHT;

  /**
   * The biped's weighted objective over the contact wrench.
   *
   * IHMC asks the solve for the linear momentum rate through the pivot
   * (develop l.603-628) as weights, not a moment; the trunk's orientation
   * stays the root task's spin row.
   *
   * @param input The centre of mass, whether a limb swings, the planted limbs,
   *   and the controller's centre of pressure.
   * @returns The objective's weights and rows.
   */
  export function objective(input: IObjectiveInput): IObjective {
    return objectivePhysicalStancePressure(input);
  }

  /** One element of `outlines` of the `input` argument of `objective`. */
  export interface IObjectiveInputOutline {
    /** The planted stance limb's place. */
    limb: number;

    /** The limb's endpoint at its planted pose, world metres. */
    origin: IAutoMovieVector3;

    /** The limb's contact outline, world metres. */
    outline: IAutoMovieVector3[];
  }

  /** The `input` argument of `objective`. */
  export interface IObjectiveInput {
    /** The centre of mass, world metres, the yaw objective's centre. */
    center: IAutoMovieVector3;

    /** Whether a limb swings, which adds the yaw objective. */
    swinging: boolean;

    /** The planted stance limbs, their endpoints and outlines. */
    outlines: readonly IObjectiveInputOutline[];

    /** The ICP controller's desired centre of pressure, world metres. */
    point: IAutoMovieVector3;
  }
}
