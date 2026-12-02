import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { admitHumanParts } from "../compose/prepared/admitHumanParts";
import { joinHumanParts } from "../compose/prepared/joinHumanParts";
import { orderHumanTracks } from "../compose/prepared/orderHumanTracks";
import { releaseHumanContacts } from "../compose/prepared/releaseHumanContacts";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The entry for writing an action template: one function that combines the
 * commands' parts into the prepared motion it returns
 * (`IAutoMovieMotionHumanTemplate`).
 *
 * A template computes nothing. It lays its phases
 * (`AutoMovieMotionHumanPhases`), asks the commands (`AutoMovieMotionHumanBase`,
 * `AutoMovieMotionHumanReach`, `AutoMovieMotionHumanGrip` and the rest) for a
 * base and parts, and returns {@link prepare} of them. When a command must fit
 * on what earlier ones did, it gets its context from {@link over}.
 * `AutoMovieMotionHumanEvaluator.sample` then reads the motion at any second.
 *
 * The example presses a doorbell with the right index fingertip and lets go.
 * Each phase is named for the instant it starts at, so the fingertip arrives at
 * `press` and leaves at `release`.
 *
 * @example
 *   export function pressBell(
 *     context: IAutoMovieMotionHumanActionContext<{ bell: IAutoMovieMotionTarget }>,
 *   ): IAutoMovieMotionHumanPrepared {
 *     const phases = AutoMovieMotionHumanPhases.sequence(context, {
 *       phases: [
 *         { name: "reach", length: { type: "transport", reach: 0.5 }, event: false },
 *         { name: "press", length: 0.3, still: true },
 *         { name: "release", length: { type: "transport", reach: 0.5 } },
 *       ],
 *     });
 *     return AutoMovieMotionHumanAuthoring.prepare(context, {
 *       phases,
 *       base: AutoMovieMotionHumanBase.entered(context, { phases }),
 *       parts: [
 *         AutoMovieMotionHumanReach.arm(context, {
 *           phases,
 *           side: "right",
 *           stages: [
 *             {
 *               type: "goal",
 *               goal: {
 *                 effector: { type: "hand", side: "right", surface: "indexTip" },
 *                 target: AutoMovieMotionHumanFrame.of(context, {
 *                   target: context.params.bell,
 *                   facing: "entry",
 *                 }),
 *               },
 *               at: "press",
 *               until: "release",
 *             },
 *           ],
 *           from: "start",
 *           back: "end",
 *         }),
 *       ],
 *       decisive: "press",
 *     });
 *   }
 */
export namespace AutoMovieMotionHumanAuthoring {
  /**
   * Compose the base and the parts into the prepared motion a template returns.
   *
   * Call it once, last, with every command's part. It joins data and samples
   * nothing. The tracks keep list order, the base's first, within three ranks:
   * the root's, then the trunk's and the head's, then the limbs', so each limb
   * closes on the body as it finally stands and a later track writes over an
   * earlier one of its rank.
   *
   * The motion gathers the parts in list order:
   *
   * - Events: the phases', then the base's whose names the phases do not give,
   *   then the parts'.
   * - Contact windows: the base's, then the parts'. A base window that pins a
   *   foot, leg, hand or arm gives way while a part's track closes that limb.
   * - Cues: by second, then entity, then name.
   * - Inputs: one for each name.
   * - The wielded tool: the one a part records.
   * - Variations: the base's, the phases', then the parts'.
   *
   * Follows ozz-animation `744eb9d`, MIT, `runtime/animation.h`: tracks baked
   * to data once, in the order the sampling job reads them.
   *
   * Skill and seed change nothing here: the commands read them.
   *
   * @param context The occurrence's context.
   * @param props The phases, the base and the parts.
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: axis
   *   `parts[i].modifiers[j].name` for a modifier named as an earlier one (give
   *   each its own name), axis `parts[i].weapons[j].rides` for a weapon that
   *   rides a modifier the motion lacks (name one a part adds), axis
   *   `parts[i].inputs[j].name` for one name with two frames or delays, axis
   *   `parts[i].weapons[j].id` for a repeated weapon name (name the second
   *   apart); axis `parts[i].forces[j]` for a window that leaves the motion or
   *   is reversed (give one in `feasible`) and `parts[i].forces[j].subject` for
   *   the performer itself (name the partner); axis `parts[i].ends` for two
   *   bases (end on one); axis `parts[i].wields` for two tools (wield one); axis
   *   `limits[i].joints.<bone>.<axis>` for two narrowings that leave a joint no
   *   range (narrow to ranges that overlap, or at other times); axis `decisive`
   *   for no event of the motion (name one in `feasible`).
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis
   *   `parts[i].claims[j]`) for a slot two parts claim at once: claim it in one
   *   part, or at times that do not overlap; (axis `weapons`) for two weapons
   *   that each carry a strike record: record the strike on one.
   */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanAuthoring.IPrepare,
  ): IAutoMovieMotionHumanPrepared {
    admitHumanParts(context, props);
    const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      props.base,
      ...props.parts,
    ]);
    const added: IAutoMovieMotionHumanPreparedPart = joinHumanParts(
      props.parts,
    );
    const phased: readonly IAutoMovieMotionEvent[] = props.phases.events();
    const events: readonly IAutoMovieMotionEvent[] = [
      ...phased,
      ...props.base.events.filter(
        (event: IAutoMovieMotionEvent): boolean =>
          !phased.some(
            (named: IAutoMovieMotionEvent): boolean =>
              named.name === event.name,
          ),
      ),
      ...added.events,
    ];
    if (
      props.decisive !== undefined &&
      !events.some(
        (event: IAutoMovieMotionEvent): boolean =>
          event.name === props.decisive,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "decisive",
        value: props.decisive,
        feasible: {
          kind: "alternatives",
          values: events.map(
            (event: IAutoMovieMotionEvent): string => event.name,
          ),
        },
        reason: `the act names no event "${props.decisive}"`,
        fix: "name the decisive instant by one of the act's events",
      });
    let {
      balanceWindow,
      physicalWindow,
    }: IAutoMovieMotionHumanAuthoring.IPrepare = props;
    for (const track of props.base.tracks) {
      if (track.type !== "posture" || track.over) continue;
      if (balanceWindow === undefined) balanceWindow = track.balanceWindow;
      if (physicalWindow === undefined) physicalWindow = track.physicalWindow;
      if (balanceWindow !== undefined && physicalWindow !== undefined) break;
    }
    return {
      ...joined,
      end: props.phases.end,
      tracks: orderHumanTracks(joined.tracks, joined.inputs),
      events,
      contacts: [
        ...releaseHumanContacts(
          props.base.contacts,
          added.tracks,
          props.phases.end,
        ),
        ...added.contacts,
      ],
      variations: [
        ...props.base.variations,
        ...(props.phases.uses ?? []),
        ...added.variations,
      ],
      cues: [...joined.cues].sort(
        (
          a: IAutoMovieMotionHumanAuthoring.ICue,
          b: IAutoMovieMotionHumanAuthoring.ICue,
        ): number =>
          a.time - b.time ||
          (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0) ||
          (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
      ),
      interrupts: props.interrupts ?? {},
      ...(props.accepts === undefined ? {} : { accepts: props.accepts }),
      ...(props.family === undefined ? {} : { family: props.family }),
      ...(props.overlay === undefined ? {} : { overlay: props.overlay }),
      ...(props.physical === undefined ? {} : { physical: props.physical }),
      ...(physicalWindow === undefined ? {} : { physicalWindow }),
      ...(props.balance === undefined ? {} : { balance: props.balance }),
      ...(balanceWindow === undefined ? {} : { balanceWindow }),
      ...(props.decisive === undefined ? {} : { decisive: props.decisive }),
      ...(props.yields === undefined ? {} : { yields: props.yields }),
    };
  }

  /**
   * Bind a context over parts already prepared, so the next command reads the
   * body they carry.
   *
   * Call it when a command must fit on what earlier ones did: a reach from a
   * stepped-in body, a guard over a turned trunk. The parts join those the
   * context already carries, above them. It prepares nothing itself.
   *
   * Modeled on ozz-animation `744eb9d`, `runtime/blending_job.h`: layers
   * evaluated bottom first.
   *
   * Skill and seed change nothing here. No refusal.
   *
   * @param context The occurrence's context.
   * @param beneath The parts beneath, bottom first.
   * @returns The context to pass to the next command.
   */
  export function over(
    context: IAutoMovieMotionHumanActionContext,
    beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  ): IAutoMovieMotionHumanActionContext {
    return { ...context, beneath: [...(context.beneath ?? []), ...beneath] };
  }
}
