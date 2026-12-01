import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";

/**
 * The stance's weighted objective (`AutoMovieEnginePhysicalStanceBalance`): the
 * momentum, yaw and centre-of-pressure weights and the centre-of-pressure
 * command row.
 */
export namespace AutoMovieEnginePhysicalStancePressure {
  /**
   * IHMC's weighted whole-body objective over the contact wrench
   * (`AutoMovieEngineXpbdWorld.IObjective`), the centre of pressure command's
   * foot named by its limb's place, all the stance's when absent.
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
   * Zulu's linear momentum rate weight, (0.5, 0.5, 0.02) in IHMC's x, y and z
   * (develop `ZuluMomentumOptimizationSettings` l.19, also its recovery weight,
   * `MomentumOptimizationSettings.getRecoveryLinearMomentumWeight` l.21-24),
   * world x and z horizontal and y up; the vertical row is selected, as
   * `controlHeightWithMomentum` is true (`WalkingControllerParameters`
   * l.817-819, `LinearMomentumRateControlModule` l.420).
   */
  export const BIPED_MOMENTUM_WEIGHT: Readonly<IAutoMovieVector3> = {
    x: 0.5,
    y: 0.02,
    z: 0.5,
  };

  /**
   * Zulu's yaw angular momentum rate weight (`ZuluMomentumOptimizationSettings`
   * l.21), selected while a foot swings
   * (`ZuluWalkingControllerParameters.minimizeAngularMomentumRateZDuringSwing`
   * l.135-137, `LinearMomentumRateControlModule` l.421).
   */
  export const BIPED_YAW_WEIGHT: number = 0.1;

  /**
   * The centre of pressure command's weight on both rows
   * (`CenterOfPressureCommandCalculator.CenterOfPressureObjectiveWeight`,
   * develop l.39).
   */
  export const CENTER_OF_PRESSURE_WEIGHT: number = 15.0;

  /**
   * The biped's weighted objective: IHMC's controllers ask the whole-body solve
   * for their linear momentum rate, aimed through the pivot (develop
   * `LinearMomentumRateControlModule.computeDesiredLinearMomentumRateOfChange`
   * l.603-628), as weighted objectives over the contact wrench rather than a
   * moment (`AutoMovieEngineXpbdWorld.IObjective`); the trunk's orientation
   * stays the root task's spin row, its own task.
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

  /*
   * IHMC's centre of pressure command for a biped
   * (`CenterOfPressureCommandCalculator.computeCenterOfPressureCommand`,
   * develop l.52-101): with one foot in contact, the command on that foot's
   * contacts; with two, on the foot the desired centre of pressure lies inside
   * of and to its outer side (left of the left sole, right of the right,
   * l.73-88), else on both; with none, no command (weight zero, l.97-101). The
   * weight is `CenterOfPressureObjectiveWeight` (l.39). The sole frames face +z
   * as the authored stance does, so the left one is the foot of the larger x.
   * Parameter outlines: The planted stance limbs, their endpoints and outlines,
   * world metres.
   * Parameter point: The ICP controller's desired centre of pressure, world metres.
   * Returns: The command, or none.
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
