import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";

/**
 * The stance's weighted whole-body objective.
 *
 * The momentum, yaw and centre-of-pressure weights and the command row.
 */
export namespace AutoMovieEnginePhysicalStancePressure {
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
  export const BIPED_MOMENTUM_WEIGHT: Readonly<IAutoMovieVector3> = {
    x: 0.5,
    y: 0.02,
    z: 0.5,
  };

  /**
   * Zulu's yaw angular momentum rate weight (l.21), on while a foot swings.
   *
   * `minimizeAngularMomentumRateZDuringSwing` (l.135-137, l.421).
   */
  export const BIPED_YAW_WEIGHT: number = 0.1;

  /** The centre-of-pressure command's weight on both rows (develop l.39). */
  export const CENTER_OF_PRESSURE_WEIGHT: number = 15.0;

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
    return {
      force: BIPED_MOMENTUM_WEIGHT,
      ...(input.swinging
        ? { yaw: { center: input.center, weight: BIPED_YAW_WEIGHT } }
        : {}),
      ...pressureCommand(input.outlines, input.point),
    };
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

  /**
   * Build a biped's centre of pressure command, or none.
   *
   * As IHMC's
   * `CenterOfPressureCommandCalculator.computeCenterOfPressureCommand`
   * (develop l.52-101): one foot in contact takes the command; with two, the
   * foot whose outer side holds the desired point (l.73-88), else both; with
   * none, no command. The weight is `CenterOfPressureObjectiveWeight` (l.39).
   * Soles face +z, so the left foot has the larger x. Points are world metres.
   */
  function pressureCommand(
    outlines: readonly IObjectiveInputOutline[],
    point: IAutoMovieVector3,
  ): IPressureCommandResult {
    if (outlines.length === 0) return {};
    function command(limb?: number): IPressureCommandResultShape {
      return {
        pressure: {
          point,
          weight: CENTER_OF_PRESSURE_WEIGHT,
          ...(limb !== undefined ? { limb } : {}),
        },
      };
    }
    if (outlines.length === 1) return command(outlines[0]!.limb);
    const soles: IObjectiveInputOutline[] = [...outlines];
    // Left first, as `RobotSide.values` lists the sides (l.75).
    soles.sort((a, b): number => b.origin.x - a.origin.x);
    for (const [index, sole] of soles.entries()) {
      const outward: number =
        (index === 0 ? 1 : -1) * (point.x - sole.origin.x);
      const nearest: IAutoMovieVector3 =
        AutoMovieEnginePhysicalBalance.prepareNearest(sole.outline)(point);
      if (outward > 0 && nearest.x === point.x && nearest.z === point.z)
        return command(sole.limb);
    }
    return command();
  }

  interface IPressureCommandResult {
    pressure?: NonNullable<IObjective["pressure"]>;
  }

  interface IPressureCommandResultShape {
    pressure: NonNullable<IObjective["pressure"]>;
  }
}
