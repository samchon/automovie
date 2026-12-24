import type { IAutoMovieMotionHumanAgreedRole } from "./IAutoMovieMotionHumanAgreedRole";

/**
 * A clock shared with the other roles of a mutual act, so that all of them
 * arrive at every phase together.
 *
 * Declare every role's own phases once, in the act's one order, and share this
 * table among the roles' compositions. The compiler times each role from that
 * role's own entry, body, skill and parameters, takes for each phase the first
 * length every role can give, and runs this composition on the agreed clock.
 * The binding names this occurrence's partners (`partners`). Without a
 * performance to agree in, the composition keeps its own role's clock.
 *
 * @example
 *   // Two people clasp and rise. The compiler measures the helper's reach to
 *   // the offered hand, and the act gives the rise no more than 1.2 s.
 *   const timing: IAutoMovieMotionHumanAgreedTiming<"clasp" | "rise"> = {
 *     type: "agreed",
 *     act: "assistedRise",
 *     role: "helper",
 *     roles: {
 *       helper: {
 *         action: "helpUp",
 *         props: {
 *           phases: [
 *             {
 *               name: "clasp",
 *               length: {
 *                 type: "aimed",
 *                 reach: { type: "effector", limb: "rightArm", side: "right", target: offered },
 *                 target: 0,
 *               },
 *             },
 *             { name: "rise", length: 0.4 },
 *           ],
 *         },
 *       },
 *       helped: {
 *         action: "standUp",
 *         props: {
 *           phases: [
 *             { name: "clasp", length: 0, still: true },
 *             { name: "rise", length: { type: "parameter", name: "rise" } },
 *           ],
 *         },
 *         blocked: { rise: [{ left: 1.2, right: null }] },
 *       },
 *     },
 *   };
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanAgreedTiming<
  Phase extends string = string,
  Alias extends string = never,
> {
  /** Agree on the clock before the base or any part. */
  readonly type: "agreed";

  /** The mutual act's name, the same for every role of it. */
  readonly act: string;

  /** The role this composition performs, a key of `roles`. */
  readonly role: string;

  /** Every role of the act by its name, the same table for each of them. */
  readonly roles: Readonly<Record<string, IAutoMovieMotionHumanAgreedRole<Phase, Alias>>>;
}
