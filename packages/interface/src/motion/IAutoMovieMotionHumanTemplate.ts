import type { IAutoMovieMotionHumanActionContext } from "./IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";

/**
 * An action template: one function, declared on its public owner, that prepares
 * a motion once from a bound context and its parameters.
 *
 * It combines commands and computes nothing. Its result is data, so nothing is
 * prepared again while the motion plays. What the grammar reads before it
 * prepares is the template's `IAutoMovieMotionHumanDescriptor`, kept in its
 * domain's table.
 *
 * Modeled on ozz-animation `744eb9d`, `runtime/animation.h` (the motion as
 * data) and `runtime/sampling_job.h` (one job that samples it).
 *
 * @example
 *   export namespace AutoMovieMotionHumanHostage {
 *     export function disarm(
 *       context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDisarm.IParams>,
 *     ): IAutoMovieMotionHumanPrepared {
 *       const { partner, weapon } = context.params;
 *       const phases = AutoMovieMotionHumanPhases.sequence(context, {
 *         phases: [
 *           { name: "reach", length: 0.5 },
 *           { name: "taken", length: 0.3, event: true },
 *         ],
 *       });
 *       return AutoMovieMotionHumanAuthoring.prepare(context, {
 *         phases,
 *         base: AutoMovieMotionHumanBase.entered(context, { phases }),
 *         parts: [
 *           AutoMovieMotionHumanCustody.seize(context, {
 *             phases, prop: weapon, from: partner, hand: "right", at: "taken",
 *           }),
 *         ],
 *         decisive: "taken",
 *       });
 *     }
 *   }
 *
 * @template P The template's parameters.
 * @param context The occurrence, with the parameters bound.
 * @returns The prepared motion.
 */
export type IAutoMovieMotionHumanTemplate<P extends object = object> = (
  context: IAutoMovieMotionHumanActionContext<P>,
) => IAutoMovieMotionHumanPrepared;
