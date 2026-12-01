import { AutoMovieEngineMotionStack } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanAuthoringDrive,
  IAutoMovieMotionHumanAuthoringHold,
  IAutoMovieMotionHumanAuthoringLaunch,
  IAutoMovieMotionHumanAuthoringMount,
  IAutoMovieMotionHumanAuthoringTool,
  IAutoMovieMotionHumanAuthoringWear,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionModifier,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionPropMount,
  IAutoMovieMotionPropWear,
  IAutoMovieMotionSlot,
  IAutoMovieMotionWeaponContact,
  IAutoMovieMotionWeaponPath,
  IAutoMovieMotionWieldedTool,
} from "@automovie/interface";

import { composeMotionHumanAction } from "../compose/internal/composeMotionHumanAction";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { admitHumanParts } from "../compose/prepared/admitHumanParts";
import { joinHumanParts } from "../compose/prepared/joinHumanParts";
import { orderHumanTracks } from "../compose/prepared/orderHumanTracks";
import { releaseHumanContacts } from "../compose/prepared/releaseHumanContacts";
import { motionHumanStageCap } from "../compose/internal/motionHumanStageCap";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanPreparedPlayback } from "../perform/internal/HumanPreparedPlayback";
import { mixHumanPosture } from "../posture/internal/mixHumanPosture";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * The entry for writing a human action law: declare the law, and compose the
 * parts the authoring commands return into its plan.
 *
 * A law written here contains no motion math. Its `plan` asks the authoring
 * owners (`AutoMovieMotionHumanPhases`, `AutoMovieMotionHumanReach`,
 * `AutoMovieMotionHumanGrip` and the rest) for parts, and returns them with its
 * phases and base as one act. Shipped laws and laws a production writes use the
 * same entry.
 *
 * A law is written as `law({ name, interrupts, discipline?, plan })`, whose
 * `plan(context)` builds its phases (`AutoMovieMotionHumanPhases`), asks the
 * owners' commands for parts, and returns `{ phases, base, parts }`; `law`
 * composes that act with {@link act}. Call `act` yourself only to compose an act
 * outside a law (a test, a composite command).
 *
 * An act composes in two tiers. The parts' primitives write their claimed
 * channels exclusively over the base, in channel order. The parts' modifiers
 * then run by stage (`STAGES`: warp, balance, aim, reach, clear, layer,
 * contact) and list order, each moving the posture so far toward its own output
 * by its influence (`AutoMovieEngineMotionStack`, the layered blend of
 * game-engine animation graphs). The trunk leans once for every part's goals,
 * ahead of every other aim.
 *
 * Variation: composing adds none of its own. Skill and seed reach the plan
 * through the parts the commands built, and their readings are reported in the
 * plan's `variations` and `defaults`.
 *
 * The example presses a doorbell with the right index fingertip and lets go.
 * Each phase is named for the instant it starts at, so the fingertip arrives at
 * `press` and leaves at `release`. The reach is timed as a half-metre hand
 * transport each way; `AutoMovieMotionHumanReach.measure` gives the real
 * distance. The base keeps the stance the performer entered in, and one arm
 * part carries the fingertip to the bell and back.
 *
 * @example
 *   const pressBell = AutoMovieMotionHumanAuthoring.law<{
 *     bell: IAutoMovieMotionTarget;
 *   }>({
 *     name: "pressBell",
 *     interrupts: {},
 *     plan: (context) => {
 *       const target: IAutoMovieMotionFrameTarget = {
 *         type: "world",
 *         transform: {
 *           position: context.aim(context.params.bell, context.start).point,
 *           rotation: { x: 0, y: 0, z: 0, w: 1 },
 *         },
 *       };
 *       const phases = AutoMovieMotionHumanPhases.sequence(context, {
 *         phases: [
 *           {
 *             name: "reach",
 *             length: { type: "transport", reach: 0.5 },
 *             event: false,
 *           },
 *           { name: "press", length: 0.3, still: true },
 *           { name: "release", length: { type: "transport", reach: 0.5 } },
 *         ],
 *       });
 *       return {
 *         phases,
 *         base: AutoMovieMotionHumanBase.entered(context, { phases }),
 *         parts: [
 *           AutoMovieMotionHumanReach.arm(context, {
 *             phases,
 *             side: "right",
 *             stages: [
 *               {
 *                 type: "goal",
 *                 goal: {
 *                   effector: {
 *                     type: "hand",
 *                     side: "right",
 *                     surface: "indexTip",
 *                   },
 *                   target,
 *                 },
 *                 at: "press",
 *                 until: "release",
 *               },
 *             ],
 *             from: "start",
 *             back: "end",
 *           }),
 *         ],
 *         decisive: "press",
 *       };
 *     },
 *   });
 */
export namespace AutoMovieMotionHumanAuthoring {
  /** The modifier stages in run order (`IAutoMovieMotionModifier.Stage`). */
  export const STAGES: readonly IAutoMovieMotionModifier.Stage[] =
    AutoMovieEngineMotionStack.STAGES;

  /**
   * Builds a part from the fields a command fills, every list it leaves out
   * empty.
   *
   * An authoring command returns its part through `part` rather than as a
   * literal, so a field the part gains later reaches every command already
   * written. A law asks the owners' commands for its movement, and calls `part`
   * itself only to report what it read directly: the defaults
   * (`AutoMovieMotionHumanDefaults.number`, such as an admission bound) or the
   * skill ranges (`AutoMovieMotionHumanVariation.quantity`) it used outside any
   * command, as `part({ defaults })` or `part({ variations })`.
   *
   * Variation: none; the part is the fields as given.
   *
   * Refusals: none.
   *
   * @param props The part's fields: any of the primitives, modifiers, events,
   *   claims, defaults, leans and attachments, each empty when absent, and the
   *   optional fields, absent when absent.
   * @returns The part.
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`; `prepare` replaces it.
   */
  export function part(
    props: Partial<IAutoMovieMotionHumanAuthoring.IPart>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return {
      ...props,
      primitives: props.primitives ?? [],
      modifiers: props.modifiers ?? [],
      events: props.events ?? [],
      claims: props.claims ?? [],
      defaults: props.defaults ?? [],
      leans: props.leans ?? [],
      attachments: props.attachments ?? [],
    };
  }

  /**
   * Declares an authored law as an action law the vocabulary performs.
   *
   * The returned law's `plan` calls `props.plan` and composes its act with
   * {@link act}, so the law inherits the composition's refusals, events, contact
   * windows and defaults report. Everything else is the authored law's own.
   *
   * @param props The law's identity, cuts and plan.
   * @returns The action law.
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`; `prepare` replaces it.
   */
  export function law<P extends object>(
    props: IAutoMovieMotionHumanAuthoring.ILaw<P>,
  ): IAutoMovieMotionHumanActionLaw<P> {
    return {
      ...props,
      plan: (
        context: IAutoMovieMotionHumanActionContext<P>,
      ): IAutoMovieMotionHumanActionPlan => {
        // The discipline is on the context before the plan runs, since the
        // commands read it while the plan builds its parts.
        const within: IAutoMovieMotionHumanActionContext<P> =
          props.discipline === undefined
            ? context
            : { ...context, discipline: props.discipline };
        return act(within, props.plan(within));
      },
    };
  }

  /**
   * Composes an act into a plan: the primitives over the base, then the
   * modifiers by stage and list order, each weighed by its influence.
   *
   * When any part lists goals for the trunk to keep within reach, the trunk
   * leans once for all of them (`AutoMovieMotionHumanTrunk.within`), beneath
   * the arms: after every primitive that writes no arm and before those that
   * do, so a planned arm reaches its goal from the leaned trunk, and before
   * every modifier. Preparation runs once, here: every primitive's `prepare` in
   * write order (the lean's once the primitives beneath it are prepared), then
   * every modifier's `prepare` in run order.
   *
   * The plan gathers the parts in list order:
   *
   * - Events: the phases', then the base's whose names the phases do not give (a
   *   travelling base's footfalls), then the parts'; its contact is the
   *   decisive instant, which may name any of them;
   * - Contact windows: the base's, each foot, leg, hand or arm window that pins
   *   its limb (not a grip or a strike) giving way over the seconds a primitive
   *   claims that limb's leg or arm channel (the moving part reports its own
   *   contacts there), then the primitives', then the parts' own;
   * - Slot claims and attachments: the parts'; each launch resolves once on the
   *   composed posture, modifiers included;
   * - Defaults: the base's, then the parts'; variations: the base's, the phases'
   *   and then the parts';
   * - Cues: the parts', ordered by second, then entity, then name;
   * - `flight`: the one part's ballistic flight;
   * - `limits`: the parts' joint limits, which the resolver and the arm planner
   *   fit within;
   * - `forces`: the parts' forces on other performers, in action seconds, which
   *   the performance delivers to each subject;
   * - `base`: the base a part `ends` on, else the act's;
   * - `yields`: the act's own, else the law's;
   * - Weapons: the primitives' and then the parts' capsules, each read on the
   *   posture without the modifiers that ride it. A committed stop reaches each
   *   weapon's own contacts and prepares every modifier again, and the strike
   *   record is the one weapon's that carries it.
   *
   * @param context The occurrence's context; a declared law's discipline is on
   *   it before its plan runs.
   * @param props The phases, the base and the parts.
   * @returns The composed plan.
   * @throws {AutoMovieMotionHumanRefusal} `channel`, when two primitives claim
   *   one channel over overlapping windows; fix by splitting the windows.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, when a modifier's name
   *   repeats (axis `parts[i].modifiers[j].name`), its influence's ramps exceed
   *   its window or its peak leaves [0, 1] (axis
   *   `parts[i].modifiers[j].influence`), a weapon rides a modifier the act
   *   lacks (axis `parts[i].weapons[j].rides`), a joint limit's window is
   *   reversed or two limits overlapping in time leave a joint no range (axis
   *   `parts[i].limits[j]`), a force's window leaves the action or is reversed
   *   (axis `parts[i].forces[j]`) or it acts on the performer itself (axis
   *   `parts[i].forces[j].subject`), two parts end on different bases (axis
   *   `parts[i].ends`), or the decisive instant is not one of the act's events
   *   (axis `decisive`).
   * @throws {AutoMovieMotionHumanRefusal} `affordance`, when two parts claim
   *   one slot over overlapping windows (axis `parts[i].claims[j]`), the act
   *   wields two tools (axis `attachments`), two parts plan a flight (axis
   *   `flight`), or two weapons carry a strike record (axis `weapons`).
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`; `prepare` replaces it.
   */
  export function act(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanAuthoring.IAct,
  ): IAutoMovieMotionHumanActionPlan {
    const leans: IAutoMovieMotionHumanAuthoring.ILean[] = props.parts.flatMap(
      (
        part: IAutoMovieMotionHumanAuthoring.IPart,
      ): readonly IAutoMovieMotionHumanAuthoring.ILean[] => part.leans,
    );
    // The trunk's one lean for every part's goals is composed beneath the
    // arms (`composeMotionHumanAction`'s `lean`), not stacked as an aim; its
    // part keeps the defaults it read and lists no leans, so it is gathered
    // once.
    const within: IAutoMovieMotionHumanAuthoring.IPart | undefined =
      leans.length === 0
        ? undefined
        : AutoMovieMotionHumanTrunk.within(context, { leans });
    const lean: IAutoMovieMotionHumanModifier | undefined =
      within?.modifiers[0];
    const parts: readonly IAutoMovieMotionHumanAuthoring.IPart[] =
      within === undefined
        ? props.parts
        : [{ ...within, modifiers: [] }, ...props.parts];
    const offset: number = parts.length - props.parts.length;
    const axis: (i: number, field: string, j: number) => string = (
      i: number,
      field: string,
      j: number,
    ): string =>
      i < offset
        ? `leans.${field}[${j}]`
        : `parts[${i - offset}].${field}[${j}]`;

    const modifiers: IAutoMovieMotionHumanModifier[] = [];
    const names: Set<string> = new Set<string>();
    parts.forEach(
      (part: IAutoMovieMotionHumanAuthoring.IPart, i: number): void =>
        part.modifiers.forEach(
          (modifier: IAutoMovieMotionHumanModifier, j: number): void => {
            if (names.has(modifier.name))
              throw new AutoMovieMotionHumanRefusal({
                kind: "parameter",
                axis: `${axis(i, "modifiers", j)}.name`,
                value: modifier.name,
                reason: `an earlier modifier of the act is named "${modifier.name}" too`,
                fix: "give each modifier of the act its own name",
              });
            names.add(modifier.name);
            influenced(modifier, `${axis(i, "modifiers", j)}.influence`);
            modifiers.push(modifier);
          },
        ),
    );
    claimed(parts, axis);

    const weapons: IAutoMovieMotionHumanAuthoring.IWeapon[] = [];
    parts.forEach(
      (part: IAutoMovieMotionHumanAuthoring.IPart, i: number): void =>
        (part.weapons ?? []).forEach(
          (weapon: IAutoMovieMotionHumanAuthoring.IWeapon, j: number): void => {
            const missing: string | undefined = weapon.rides.find(
              (name: string): boolean => !names.has(name),
            );
            if (missing !== undefined)
              throw new AutoMovieMotionHumanRefusal({
                kind: "parameter",
                axis: `${axis(i, "weapons", j)}.rides`,
                value: missing,
                feasible: { kind: "alternatives", values: [...names] },
                reason: `the act has no modifier named "${missing}" for the weapon to ride`,
                fix: "name a modifier of the act that rides the weapon",
              });
            weapons.push(weapon);
          },
        ),
    );
    if (
      weapons.filter(
        (weapon: IAutoMovieMotionHumanAuthoring.IWeapon): boolean =>
          weapon.record !== undefined,
      ).length > 1
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "weapons",
        value: weapons.length,
        reason: "two weapons of the act each carry a strike record",
        fix: "record the strike on one weapon of the act",
      });

    const attachments: IAutoMovieMotionHumanAuthoring.IAttachment[] =
      parts.flatMap(
        (
          part: IAutoMovieMotionHumanAuthoring.IPart,
        ): readonly IAutoMovieMotionHumanAuthoring.IAttachment[] =>
          part.attachments,
      );
    const tools: IAutoMovieMotionHumanAuthoringTool[] = attachments.filter(
      (
        a: IAutoMovieMotionHumanAuthoring.IAttachment,
      ): a is IAutoMovieMotionHumanAuthoringTool => a.type === "tool",
    );
    if (tools.length > 1 || (tools.length === 1 && props.base.wields))
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "attachments",
        value: tools.map(
          (tool: IAutoMovieMotionHumanAuthoringTool): string => tool.prop,
        ),
        reason: "an act wields one tool at most",
        fix: "wield the second tool in an action of its own",
      });

    const flights: IAutoMovieMotionHumanFlight[] = parts.flatMap(
      (
        part: IAutoMovieMotionHumanAuthoring.IPart,
      ): IAutoMovieMotionHumanFlight[] =>
        part.flight === undefined ? [] : [part.flight],
    );
    if (flights.length > 1 || (flights.length === 1 && props.base.flight))
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "flight",
        value: flights.length,
        reason: "an act plans one ballistic flight at most",
        fix: "plan the second flight in an action of its own",
      });

    const limits: IAutoMovieMotionHumanAuthoring.ILimit[] = narrowed(
      parts,
      axis,
    );
    const forces: IAutoMovieMotionHumanForceSustainedInput[] = exerted(
      context,
      parts,
      props.phases.duration,
      axis,
    );

    // The base the act ends on: every part that names one names the same.
    let ends: IAutoMovieMotionHumanBase | undefined;
    parts.forEach(
      (part: IAutoMovieMotionHumanAuthoring.IPart, i: number): void => {
        if (part.ends === undefined) return;
        if (
          ends !== undefined &&
          JSON.stringify(ends) !== JSON.stringify(part.ends)
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `parts[${i - offset}].ends`,
            value: part.ends,
            reason: `two parts end the act on different bases, ${JSON.stringify(ends)} and ${JSON.stringify(part.ends)}`,
            fix: "end the act on one base, or set the body down in an action of its own",
          });
        ends = part.ends;
      },
    );

    // The base's own events (a travelling base's footfalls, a hang's stance
    // changes) follow the phases', each name the phases already give once.
    const phased: IAutoMovieMotionEvent[] = props.phases.events();
    const named: ReadonlySet<string> = new Set(
      phased.map((event: IAutoMovieMotionEvent): string => event.name),
    );
    const events: IAutoMovieMotionEvent[] = [
      ...phased,
      ...props.base.events.filter(
        (event: IAutoMovieMotionEvent): boolean => !named.has(event.name),
      ),
      ...parts.flatMap(
        (
          part: IAutoMovieMotionHumanAuthoring.IPart,
        ): readonly IAutoMovieMotionEvent[] => part.events,
      ),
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

    const primitives: IAutoMovieMotionHumanPrimitive[] = parts.flatMap(
      (
        part: IAutoMovieMotionHumanAuthoring.IPart,
      ): readonly IAutoMovieMotionHumanPrimitive[] => part.primitives,
    );
    // The composer lists the base's windows first, then the primitives'.
    const composed: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
      base: props.base,
      clock: props.phases.clock,
      primitives,
      ...(lean === undefined ? {} : { lean }),
    });
    const claims: IAutoMovieMotionSlot.IClaim[] = parts.flatMap(
      (
        part: IAutoMovieMotionHumanAuthoring.IPart,
      ): readonly IAutoMovieMotionSlot.IClaim[] => part.claims,
    );
    // The phases' readings first, then the parts', in list order.
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [
      ...(props.base.variations ?? []),
      ...(props.phases.uses ?? []),
      ...parts.flatMap(
        (
          part: IAutoMovieMotionHumanAuthoring.IPart,
        ): readonly IAutoMovieMotionHumanVariation.IUse[] =>
          part.variations ?? [],
      ),
    ];
    // Cues in one fixed order: by second, then entity, then name.
    const cues: IAutoMovieMotionHumanAuthoring.ICue[] = parts
      .flatMap(
        (
          part: IAutoMovieMotionHumanAuthoring.IPart,
        ): readonly IAutoMovieMotionHumanAuthoring.ICue[] => part.cues ?? [],
      )
      .sort(
        (
          a: IAutoMovieMotionHumanAuthoring.ICue,
          b: IAutoMovieMotionHumanAuthoring.ICue,
        ): number =>
          a.seconds - b.seconds ||
          (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0) ||
          (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
      );
    // The base's own readings first (a ride's lean share), then the parts'.
    const defaults: IAutoMovieMotionHumanDefault.IUse[] = [
      ...(props.base.defaults ?? []),
      ...parts.flatMap(
        (
          part: IAutoMovieMotionHumanAuthoring.IPart,
        ): readonly IAutoMovieMotionHumanDefault.IUse[] => part.defaults,
      ),
    ];
    const holds: IAutoMovieMotionPropHold[] = [
      ...(composed.holds ?? []),
      ...records<IAutoMovieMotionHumanAuthoringHold>(attachments, "hold"),
    ];
    const wears: IAutoMovieMotionPropWear[] = [
      ...(props.base.wears ?? []),
      ...records<IAutoMovieMotionHumanAuthoringWear>(attachments, "wear"),
    ];
    const mounts: IAutoMovieMotionPropMount[] = [
      ...(props.base.mounts ?? []),
      ...records<IAutoMovieMotionHumanAuthoringMount>(attachments, "mount"),
    ];
    const drives: IAutoMovieMotionPropDrive[] = [
      ...(props.base.drives ?? []),
      ...records<IAutoMovieMotionHumanAuthoringDrive>(attachments, "drive"),
    ];
    const wields: IAutoMovieMotionWieldedTool | undefined =
      props.base.wields ??
      records<IAutoMovieMotionHumanAuthoringTool>(attachments, "tool")[0];
    // The base's windows give way where a primitive moves their limb; the
    // primitives' follow, then the windows the parts hold without a channel.
    const contacts: IAutoMovieMotionHumanContactWindow[] = [
      ...released(
        composed.contacts.slice(0, props.base.contacts.length),
        primitives,
        composed.duration,
      ),
      ...composed.contacts.slice(props.base.contacts.length),
      ...parts.flatMap(
        (
          part: IAutoMovieMotionHumanAuthoring.IPart,
        ): readonly IAutoMovieMotionHumanContactWindow[] => part.contacts ?? [],
      ),
    ];
    const plan: IAutoMovieMotionHumanActionPlan = {
      ...composed,
      events,
      contacts,
      ...(props.decisive === undefined ? {} : { contact: props.decisive }),
      ...(props.physical === undefined
        ? {}
        : { physicalWindow: props.physical }),
      ...(props.yields === undefined ? {} : { yields: props.yields }),
      ...(holds.length === 0 ? {} : { holds }),
      ...(wears.length === 0 ? {} : { wears }),
      ...(mounts.length === 0 ? {} : { mounts }),
      ...(drives.length === 0 ? {} : { drives }),
      ...(wields === undefined ? {} : { wields }),
      ...(claims.length === 0 ? {} : { claims }),
      ...(defaults.length === 0 ? {} : { defaults }),
      ...(variations.length === 0 ? {} : { variations }),
      ...(cues.length === 0 ? {} : { cues }),
      ...(flights.length === 0 ? {} : { flight: flights[0]! }),
      ...(limits.length === 0 ? {} : { limits }),
      ...(forces.length === 0 ? {} : { forces }),
      // The base the act ends on: a part's, else the base plan's own (a
      // floor transition ends lying), so the next action enters from it.
      ...((ends ?? props.base.base) === undefined
        ? {}
        : { base: ends ?? props.base.base }),
    };
    const composedPlan: IAutoMovieMotionHumanActionPlan =
      modifiers.length === 0 && weapons.length === 0
        ? plan
        : stacked(plan, modifiers, weapons);
    // A launch reads the held prop on the composed posture, so it resolves
    // last, once, in part order.
    const launches: IAutoMovieMotionPropLaunch[] = [
      ...(composedPlan.launches ?? []),
      ...attachments
        .filter(
          (
            a: IAutoMovieMotionHumanAuthoring.IAttachment,
          ): a is IAutoMovieMotionHumanAuthoringLaunch => a.type === "launch",
        )
        .map(
          (
            launch: IAutoMovieMotionHumanAuthoringLaunch,
          ): IAutoMovieMotionPropLaunch => launch.resolve(composedPlan.posture),
        ),
    ];
    const result: IAutoMovieMotionHumanActionPlan =
      launches.length === 0 ? composedPlan : { ...composedPlan, launches };
    // With no parts, composition only bounds the same base posture reader by
    // the act's clock. Its ordinary native samples stand for that reader as
    // before. Attach a fresh binding so placement still owns its setup and
    // the composed reader remains available wherever no sample applies.
    const playback: IAutoMovieMotionHumanActionPlan["playback"] =
      props.base.playback;
    if (
      props.parts.length === 0 &&
      playback?.original === props.base.posture &&
      playback.body === context.body &&
      playback.source.mode === "posture" &&
      playback.source.preparePlaced === undefined
    )
      HumanPreparedPlayback.attach(result, playback.body, playback.source);
    return result;
  }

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
   *   `parts[i].inputs[j].name` for one name with two frames or delays, axis
   *   `parts[i].weapons[j].id` for a repeated weapon name (name the second
   *   apart); axis `parts[i].forces[j]` for a window that leaves the motion or
   *   is reversed (give one in `feasible`) and `parts[i].forces[j].subject` for
   *   the performer itself (name the partner); axis `parts[i].ends` for two
   *   bases (end on one); axis `decisive` for no event of the motion (name one
   *   in `feasible`).
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis
   *   `parts[i].claims[j]`) for a slot two parts claim at once: claim it in one
   *   part, or at times that do not overlap.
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
    const added: IAutoMovieMotionHumanPreparedPart = joinHumanParts(props.parts);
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
        reason: `the motion names no event "${props.decisive}"`,
        fix: "name the decisive instant by one of the motion's events",
      });
    return {
      ...joined,
      duration: props.phases.duration,
      tracks: orderHumanTracks(joined.tracks),
      events,
      contacts: [
        ...releaseHumanContacts(
          props.base.contacts,
          added.tracks,
          props.phases.duration,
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
          a.seconds - b.seconds ||
          (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0) ||
          (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
      ),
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

/*
 * A plan whose posture runs the modifiers over the composed posture, in run
 * order, each prepared once on the posture so far before it; the channels the
 * modifiers write join the plan's. The weapons' capsules, read on the
 * posture without their ridden modifiers, join the plan's weapons; a
 * committed stop reaches each weapon's own contacts and prepares every
 * modifier again.
 *
 * One read of the posture writes each modifier weighing that second once:
 * within the read, the posture after each prefix of the run order is kept per
 * second, so a modifier reading the posture before it at the read's second (or
 * at any second the read has already reached) takes the kept prefix instead
 * of running the modifiers before it again. The keep lasts for that one read,
 * since a modifier carries no state from one second to the next. A read that
 * leaves out modifiers (a weapon's free trajectory), a read capped to earlier
 * stages for another performer, or a read with borrowed pose metadata runs
 * the stack without the keep.
 */
function stacked(
  plan: IAutoMovieMotionHumanActionPlan,
  modifiers: readonly IAutoMovieMotionHumanModifier[],
  weapons: readonly IAutoMovieMotionHumanAuthoring.IWeapon[],
): IAutoMovieMotionHumanActionPlan {
  const ordered: IAutoMovieMotionHumanModifier[] =
    AutoMovieEngineMotionStack.order(modifiers);
  // Each modifier's channel merge, prepared once and keyed by the identity of
  // its channel list: the stack hands `blend` that very array, so an equal
  // list of another modifier never shares an entry.
  const blends: ReadonlyMap<
    readonly AutoMovieMotionHumanChannel[],
    (
      base: IAutoMovieMotionHumanPosture,
      written: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieMotionHumanPosture
  > = new Map(
    ordered.map(
      (
        modifier: IAutoMovieMotionHumanModifier,
      ): [
        readonly AutoMovieMotionHumanChannel[],
        ReturnType<typeof motionHumanChannel.prepareMerge>,
      ] => [
        modifier.channels,
        motionHumanChannel.prepareMerge(modifier.channels),
      ],
    ),
  );
  type Reader = IAutoMovieMotionHumanPrimitive.Reader;
  // A modifier's write at a second on the posture so far, under its stage.
  const write = (
    modifier: IAutoMovieMotionHumanModifier,
    so: IAutoMovieMotionHumanPosture,
    t: number,
    evaluation: IAutoMovieMotionHumanEvaluation | undefined,
  ): IAutoMovieMotionHumanPosture =>
    motionHumanStageCap.writing(modifier.stage, () =>
      modifier.write({
        posture: so,
        seconds: t,
        before: beforeOf.get(modifier)!,
        ...(evaluation === undefined ? {} : { evaluation }),
      }),
    );
  // A modifier's blend of its target into the posture so far, on its channels.
  const blend = (
    before: IAutoMovieMotionHumanPosture,
    target: IAutoMovieMotionHumanPosture,
    channels: readonly AutoMovieMotionHumanChannel[],
    weight: number,
  ): IAutoMovieMotionHumanPosture =>
    blends.get(channels)!(before, mixHumanPosture(before, target, weight));
  // The postures after each prefix of the run order, by second, kept for one
  // outermost read; absent between reads.
  let kept:
    | Map<number, (IAutoMovieMotionHumanPosture | undefined)[]>
    | undefined;
  // The posture after the first `count` modifiers at a clamped second, every
  // channel, through the keep.
  function prefix(
    count: number,
    t: number,
    evaluation: IAutoMovieMotionHumanEvaluation | undefined,
  ): IAutoMovieMotionHumanPosture {
    let postures: (IAutoMovieMotionHumanPosture | undefined)[] | undefined =
      kept!.get(t);
    if (postures === undefined) {
      postures = new Array<IAutoMovieMotionHumanPosture | undefined>(
        ordered.length + 1,
      );
      kept!.set(t, postures);
    }
    let from: number = count;
    while (from > 0 && postures[from] === undefined) --from;
    let posture: IAutoMovieMotionHumanPosture | undefined = postures[from];
    if (posture === undefined) {
      posture = plan.posture(t, undefined, undefined, undefined, evaluation);
      postures[0] = posture;
    }
    for (let i: number = from; i < count; ++i) {
      const modifier: IAutoMovieMotionHumanModifier = ordered[i]!;
      const w: number = AutoMovieEngineMotionStack.weight(
        modifier.influence,
        t,
      );
      if (w > 0)
        posture = blend(
          posture,
          write(modifier, posture, t, evaluation),
          modifier.channels,
          w,
        );
      postures[i + 1] = posture;
    }
    return posture;
  }
  // The posture after the first `count` modifiers less the skipped ones, at
  // any second.
  function after(count: number, skip: ReadonlySet<string> = NONE): Reader {
    const running: IAutoMovieMotionHumanModifier[] = ordered
      .slice(0, count)
      .filter(
        (modifier: IAutoMovieMotionHumanModifier): boolean =>
          !skip.has(modifier.name),
      );
    const reader: Reader = (
      seconds: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      resolution?: Parameters<Reader>[2],
      projection?: Parameters<Reader>[3],
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture => {
      // The composed posture and the modifiers read one clamped second. A
      // modifier of another performer reading this one sees only the stages
      // before its own (`motionHumanStageCap`).
      const t: number = Math.min(plan.duration, Math.max(0, seconds));
      const capped: boolean = motionHumanStageCap.capped();
      const live: IAutoMovieMotionHumanModifier[] = capped
        ? running.filter((modifier: IAutoMovieMotionHumanModifier): boolean =>
            motionHumanStageCap.admits(modifier.stage),
          )
        : running;
      const active: boolean = live.some(
        (modifier: IAutoMovieMotionHumanModifier): boolean =>
          AutoMovieEngineMotionStack.weight(modifier.influence, t) > 0,
      );
      // A second no modifier weighs reads only the demanded channels of the
      // composed posture.
      if (!active)
        return plan.posture(t, channels, resolution, projection, evaluation);
      // A full run-order prefix reads through the keep, opened by the
      // outermost read and dropped when it returns.
      if (
        live === running &&
        running.length === count &&
        resolution === undefined &&
        projection === undefined
      ) {
        if (kept !== undefined) return prefix(count, t, evaluation);
        kept = new Map();
        try {
          return prefix(count, t, evaluation);
        } finally {
          kept = undefined;
        }
      }
      // A modifier reads the whole posture so far, so a second it weighs
      // reads every channel of the composed posture.
      return AutoMovieEngineMotionStack.apply({
        modifiers: live,
        posture: plan.posture(t, undefined, resolution, projection, evaluation),
        seconds: t,
        write: (
          modifier: IAutoMovieMotionHumanModifier,
          _: number,
          so: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPosture => write(modifier, so, t, evaluation),
        blend,
      });
    };
    return reader;
  }
  const befores: Reader[] = ordered.map(
    (_: IAutoMovieMotionHumanModifier, index: number): Reader => after(index),
  );
  // Each modifier's reader of the posture before it, looked up per write
  // without scanning the run order.
  const beforeOf: ReadonlyMap<IAutoMovieMotionHumanModifier, Reader> = new Map(
    ordered.map(
      (
        modifier: IAutoMovieMotionHumanModifier,
        index: number,
      ): [IAutoMovieMotionHumanModifier, Reader] => [modifier, befores[index]!],
    ),
  );
  const prepare = (): void =>
    ordered.forEach(
      (modifier: IAutoMovieMotionHumanModifier, index: number): void =>
        motionHumanStageCap.writing(modifier.stage, () =>
          modifier.prepare?.({ before: befores[index]! }),
        ),
    );
  prepare();

  // Each weapon's capsules on its free trajectory, read once the modifiers are
  // prepared; the stop routes a contact to the weapon owning its capsule.
  const capsules: (readonly IAutoMovieMotionWeaponPath[])[] = weapons.map(
    (
      weapon: IAutoMovieMotionHumanAuthoring.IWeapon,
    ): readonly IAutoMovieMotionWeaponPath[] =>
      weapon.capsules(after(ordered.length, new Set(weapon.rides))),
  );
  const struck: IAutoMovieMotionHumanAuthoring.IWeapon | undefined =
    weapons.find(
      (weapon: IAutoMovieMotionHumanAuthoring.IWeapon): boolean =>
        weapon.record !== undefined,
    );
  const offered: IAutoMovieMotionWeaponPath[] = [
    ...(plan.weapons ?? []),
    ...capsules.flat(),
  ];
  return {
    ...plan,
    channels: motionHumanChannel.ORDER.filter(
      (channel: AutoMovieMotionHumanChannel): boolean =>
        (plan.channels ?? []).includes(channel) ||
        ordered.some((modifier: IAutoMovieMotionHumanModifier): boolean =>
          modifier.channels.includes(channel),
        ),
    ),
    ...(offered.length === 0 ? {} : { weapons: offered }),
    ...(weapons.length === 0
      ? {}
      : {
          stop: (events: readonly IAutoMovieMotionWeaponContact[]): void => {
            plan.stop?.(events);
            weapons.forEach(
              (
                weapon: IAutoMovieMotionHumanAuthoring.IWeapon,
                i: number,
              ): void => {
                const ids: Set<string> = new Set(
                  capsules[i]!.map(
                    (capsule: IAutoMovieMotionWeaponPath): string => capsule.id,
                  ),
                );
                weapon.stop(
                  events.filter(
                    (event: IAutoMovieMotionWeaponContact): boolean =>
                      ids.has(event.weapon),
                  ),
                );
              },
            );
            prepare();
          },
        }),
    ...(struck === undefined
      ? {}
      : {
          record: (): IAutoMovieMotionHumanStrikingRecord.IRecord =>
            struck.record!(),
        }),
    posture: after(ordered.length),
  };
}

/*
 * No modifier skipped.
 */
const NONE: ReadonlySet<string> = new Set<string>();

/*
 * The base's contact windows less the seconds a primitive moves their limb: a
 * foot or leg window that pins the limb (a plant, a pivot, a bearing, lying)
 * gives way where a primitive claims that leg, a hand or arm one where one
 * claims that arm, so a part that lifts a foot or moves a planted hand
 * reports its own contacts there and the base's stand-in no longer does. A
 * grip, which travels with the hand, a strike and every other window are kept
 * whole. Windows are shares of `duration`, the
 * primitives' windows seconds.
 */
function released(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
  primitives: readonly IAutoMovieMotionHumanPrimitive[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  if (primitives.length === 0 || duration <= 0) return [...windows];
  return windows.flatMap(
    (
      window: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanContactWindow[] => {
      // A grip travels with the moving hand and a strike is the movement's
      // own, so only a window that pins the limb in place gives way.
      const channel: AutoMovieMotionHumanChannel | undefined =
        window.kind === "grip" || window.kind === "strike"
          ? undefined
          : LIMB[window.part];
      if (channel === undefined) return [window];
      // The claimed spans in shares, sorted, then cut out of the window.
      const claimed: [number, number][] = primitives
        .filter((p: IAutoMovieMotionHumanPrimitive): boolean =>
          p.channels.includes(channel),
        )
        .map((p: IAutoMovieMotionHumanPrimitive): [number, number] => [
          p.from / duration,
          p.to / duration,
        ])
        .sort(
          (a: [number, number], b: [number, number]): number => a[0] - b[0],
        );
      const kept: IAutoMovieMotionHumanContactWindow[] = [];
      let from: number = window.from;
      for (const [a, b] of claimed) {
        if (b <= from || a >= window.to) continue;
        if (a - from > 1e-9) kept.push({ ...window, from, to: a });
        from = Math.max(from, b);
      }
      if (window.to - from > 1e-9)
        kept.push({ ...window, from, to: window.to });
      return kept;
    },
  );
}

/*
 * The channel whose primitive moves a contact's body part, for the parts a
 * limb carries; the trunk's, the seat's and the head's contacts stay whole.
 */
const LIMB: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanContactWindow["part"],
      AutoMovieMotionHumanChannel
    >
  >
> = {
  leftFoot: "leftLeg",
  rightFoot: "rightLeg",
  leftLowerLeg: "leftLeg",
  rightLowerLeg: "rightLeg",
  leftUpperLeg: "leftLeg",
  rightUpperLeg: "rightLeg",
  leftHand: "leftArm",
  rightHand: "rightArm",
  leftLowerArm: "leftArm",
  rightLowerArm: "rightArm",
  leftUpperArm: "leftArm",
  rightUpperArm: "rightArm",
};

/*
 * The parts' forces on other performers in list order, refused when a window
 * is reversed or leaves the action's seconds, or when a force acts on the
 * performer itself.
 */
function exerted(
  context: IAutoMovieMotionHumanActionContext,
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
  duration: number,
  axis: (i: number, field: string, j: number) => string,
): IAutoMovieMotionHumanForceSustainedInput[] {
  const forces: IAutoMovieMotionHumanForceSustainedInput[] = [];
  parts.forEach((part: IAutoMovieMotionHumanAuthoring.IPart, i: number): void =>
    (part.forces ?? []).forEach(
      (force: IAutoMovieMotionHumanForceSustainedInput, j: number): void => {
        const at: string = axis(i, "forces", j);
        if (
          !(
            force.from >= 0 &&
            force.from <= force.to &&
            force.to <= duration + 1e-9
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: at,
            value: { from: force.from, to: force.to },
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: duration,
              unit: "s",
            },
            reason: `the force acts from ${force.from} s to ${force.to} s of a ${duration} s action`,
            fix: "give the force a window within the action, its end at or after its start",
          });
        if (force.subject === context.subject)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `${at}.subject`,
            value: force.subject,
            reason: `the force acts on "${force.subject}", the performer exerting it`,
            fix: "name the partner the force acts on",
          });
        forces.push(force);
      },
    ),
  );
  return forces;
}

/*
 * The parts' joint limits in list order, refused when a window is reversed, a
 * range is empty, or two windows that narrow one joint at once leave it no
 * range on some axis.
 */
function narrowed(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
  axis: (i: number, field: string, j: number) => string,
): IAutoMovieMotionHumanAuthoring.ILimit[] {
  const seen: IAutoMovieMotionHumanAuthoring.ILimit[] = [];
  parts.forEach((part: IAutoMovieMotionHumanAuthoring.IPart, i: number): void =>
    (part.limits ?? []).forEach(
      (limit: IAutoMovieMotionHumanAuthoring.ILimit, j: number): void => {
        const at: string = axis(i, "limits", j);
        const empty: (reason: string) => never = (reason: string): never => {
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: at,
            value: limit,
            reason,
            fix: "narrow the joint to a range the other narrowing of that window shares, or narrow it at another time",
          });
        };
        if (limit.to < limit.from)
          empty(
            `the narrowing ends at ${limit.to} s, before it begins at ${limit.from} s`,
          );
        for (const [bone, joint] of Object.entries(limit.joints))
          for (const name of JOINT_AXES) {
            const own: IAutoMovieMotionHumanLimits.IRange = joint![name];
            if (own.minimum > own.maximum)
              empty(`${bone}'s ${name} is narrowed to no range`);
            for (const other of seen) {
              if (
                Math.min(other.to, limit.to) < Math.max(other.from, limit.from)
              )
                continue;
              const theirs: IAutoMovieMotionHumanLimits.IRange | undefined = (
                other.joints as Partial<
                  Record<string, IAutoMovieMotionHumanLimits.IJoint>
                >
              )[bone]?.[name];
              if (
                theirs !== undefined &&
                Math.max(own.minimum, theirs.minimum) >
                  Math.min(own.maximum, theirs.maximum)
              )
                empty(
                  `${bone}'s ${name} is narrowed to ${own.minimum}..${own.maximum} and ${theirs.minimum}..${theirs.maximum} at once, which share no angle`,
                );
            }
          }
        seen.push(limit);
      },
    ),
  );
  return seen;
}

/*
 * The axes a joint's range is narrowed on.
 */
const JOINT_AXES: readonly (keyof IAutoMovieMotionHumanLimits.IJoint)[] = [
  "flexion",
  "abduction",
  "twist",
];

/*
 * Refuses an influence whose ramps exceed its window or whose peak leaves
 * [0, 1], on its axis.
 */
function influenced(
  modifier: IAutoMovieMotionHumanModifier,
  axis: string,
): void {
  const { from, to, rise, fall, peak } = modifier.influence;
  if (to < from || rise < 0 || fall < 0 || rise + fall > to - from)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: modifier.influence,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: Math.max(0, to - from),
        unit: "s",
      },
      reason: `the ramps take ${rise} s and ${fall} s of a ${to - from} s window`,
      fix: "shorten the ramps to fit the window together",
    });
  if (peak < 0 || peak > 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: peak,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `a weight of ${peak} leaves [0, 1]`,
      fix: "give a peak weight from 0 to 1",
    });
}

/*
 * Refuses two parts' claims on one slot of one entity over overlapping
 * windows.
 */
function claimed(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
  axis: (i: number, field: string, j: number) => string,
): void {
  const seen: [IAutoMovieMotionSlot.IClaim, number][] = [];
  parts.forEach((part: IAutoMovieMotionHumanAuthoring.IPart, i: number): void =>
    part.claims.forEach(
      (claim: IAutoMovieMotionSlot.IClaim, j: number): void => {
        const clash: [IAutoMovieMotionSlot.IClaim, number] | undefined =
          seen.find(
            ([other, k]: [IAutoMovieMotionSlot.IClaim, number]): boolean =>
              k !== i &&
              other.entity === claim.entity &&
              other.site === claim.site &&
              Math.min(other.to, claim.to) - Math.max(other.from, claim.from) >
                1e-9,
          );
        if (clash !== undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "affordance",
            axis: axis(i, "claims", j),
            value: `${claim.entity}.${claim.site}`,
            reason: `two parts of the act claim ${claim.entity}'s ${claim.site} from ${Math.max(clash[0].from, claim.from)} s to ${Math.min(clash[0].to, claim.to)} s`,
            fix: "claim the slot in one part, or at times that do not overlap",
          });
        seen.push([claim, i]);
      },
    ),
  );
}

/*
 * The attachments of one kind as the plan records them, without their tag.
 */
function records<T extends IAutoMovieMotionHumanAuthoring.IAttachment>(
  attachments: readonly IAutoMovieMotionHumanAuthoring.IAttachment[],
  type: T["type"],
): Omit<T, "type">[] {
  return attachments
    .filter(
      (a: IAutoMovieMotionHumanAuthoring.IAttachment): a is T => a.type === type,
    )
    .map((a: T): Omit<T, "type"> => {
      const { type: _, ...record } = a;
      return record;
    });
}
