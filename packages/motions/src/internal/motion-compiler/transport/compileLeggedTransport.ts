import type {
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedMoved,
} from "@automovie/interface";

import type { ILeggedPlanAdmitted } from "../../nonhuman-locomotion/ILeggedPlanAdmitted";
import type { ILeggedRefusal } from "../../nonhuman-locomotion/ILeggedRefusal";
import { placeLeggedMove } from "../../nonhuman-locomotion/legged-motion/placeLeggedMove";
import { planFootfalls } from "../../nonhuman-locomotion/legged-motion/planFootfalls";
import type { ILeggedTableReading } from "../../nonhuman-locomotion/leggedTable-operations/ILeggedTableReading";
import { prepareLeggedTableReading } from "../../nonhuman-locomotion/leggedTable-operations/prepareLeggedTableReading";
import { validateLeggedPreparation } from "../../nonhuman-locomotion/validateLeggedPreparation";
import type { IMotionPoseProjection } from "../IMotionPoseProjection";
import type { ILeggedTransport } from "./ILeggedTransport";
import { freezeLeggedSchedule } from "./freezeLeggedSchedule";

/**
 * Bind a demanded footfall or movement result to owned timing inputs.
 *
 * The owner keeps the table, body, seed, trajectory, cues, transition and
 * returned footfall data immutable. Rebind on any change to those inputs.
 * Use the direct laws for live timing reads or independently mutable results.
 * A failed schedule is shared internally, with a fresh finding at each use.
 */
export function compileLeggedTransport<
  Gait extends string,
  Effector extends string,
>(
  inputs: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
): ILeggedTransport<Gait, Effector> {
  // Bind all body scalars and the trajectory handle once. A later fit must
  // follow the very path and height used to schedule these footfalls.
  const { withers, hip, mass, tempo }: IAutoMovieMotionLegged.IBody = inputs.body;
  const timing: IAutoMovieMotionLegged.IProps<Gait, Effector, string> = {
    table: inputs.table,
    body: { withers, hip, mass, tempo },
    seed: tempo === undefined ? inputs.seed : undefined,
    trajectory: inputs.trajectory,
    cues: inputs.cues,
    transition: inputs.transition,
  };
  const reading: ILeggedTableReading<Gait, Effector> =
    prepareLeggedTableReading(timing);
  const planned: ILeggedPlanAdmitted<Gait, Effector> | ILeggedRefusal =
    planFootfalls(timing, reading);
  if (planned.success) freezeLeggedSchedule(planned.value);
  return {
    footfalls: (): IAutoMovieMotionLegged.IPlanResult<Gait, Effector> =>
      validateLeggedPreparation(
        planned,
        ({ value }): IAutoMovieMotionLegged.IPlan<Gait, Effector> => value,
        "plan",
      ),
    move<Link extends string>(
      support: Pick<
        IAutoMovieMotionLegged.IMove<Gait, Effector, Link, string>,
        "entity" | "neck" | "ground" | "lean" | "tail"
      >,
      receive?: (projection: IMotionPoseProjection<Link>) => void,
    ): IAutoMovieMotionLegged.IMoveResult<Gait, Effector, Link> {
      return validateLeggedPreparation(
        placeLeggedMove(timing, support, reading, planned, receive),
        (
          { plan, footfalls },
        ): IAutoMovieMotionLeggedMoved<Gait, Effector, Link> => ({
          plan,
          footfalls,
        }),
        "move",
        support.entity.id,
      );
    },
  };
}
