import { AutoMovieKinematicsScheduleCut } from "@automovie/kinematics";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieMotionHumanChain, type AutoMovieMotionHumanChainCore } from "@automovie/motions";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { MotionInventory } from "../../motions/package/MotionInventory";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { playMovement } from "./playMovement";
import { playgroundActionIds } from "./playgroundActionIds";
import { PlaygroundObjects } from "./PlaygroundObjects";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

/** Bind the playground's saved action names to the templates played by the SDK. */
export namespace PlaygroundChain {
  /** The saved action's registered binding is missing. */
  export const MISSING_ACTION_PATH = PlaygroundConstraintRefusal.MISSING_ACTION_PATH;

  export function build(
    data: IPlaygroundComposition,
    models?: ReadonlyMap<string, SceneArchetype.Model>,
    hold?: true,
  ): IAutoMovieResult<ReadonlyMap<string, AutoMovieMotionHumanChainCore>, IAutoMovieError> {
    const objects: readonly IPlaygroundComposition.IObject[] = data.objects ?? [];
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];

    const anchors = new Map<string, string>();
    function index(subject: string, actions: readonly IPlaygroundComposition.IAction[]): void {
      for (const action of actions) {
        if (action.anchor !== undefined) {
          if (anchors.has(action.anchor))
            errors.push(PlaygroundConstraintRefusal.finding(subject, "anchor", action.anchor,
              "Two actions use the same anchor.", "Give each occurrence a unique anchor."));
          anchors.set(action.anchor, subject);
        }
        if (action.over) index(subject, action.over);
      }
    }
    for (const person of data.performers) index(person.subject, person.actions);
    function cue(of: string, event?: string, occurrence = 0, offset?: number): IAutoMovieMotionPerformance.ICue {
      const performer = anchors.get(of);
      return performer === undefined
        ? { type: "cue", track: of, event: event ?? "", index: occurrence, offset }
        : { type: "instant", performer, anchor: of, calls: [], iterations: [], name: event ?? null, offset };
    }
    const identified = playgroundActionIds(data.performers);
    const positions = new Map<string, number>();
    function prefix(
      chain: AutoMovieMotionHumanChainCore,
      actions: readonly IPlaygroundComposition.IAction[],
      subject: string,
    ): AutoMovieMotionHumanChainCore {
      let next = chain;
      for (const action of actions) {
        const binding = MotionInventory.templates.get(action.name);
        if (binding === undefined) {
          errors.push(missingAction(action.name, MotionInventory.missingAction(action.name), subject));
          break;
        }
        const params = PlaygroundObjects.resolve(action.params, objects, models);
        warnings.push(...(params.warnings ?? []));
        if (!params.success) {
          errors.push(...params.errors);
          break;
        }
        const result = PlaygroundConstraintRefusal.located(binding.bind(params.value), subject);
        warnings.push(...(result.warnings ?? []));
        if (!result.success) {
          errors.push(...result.errors);
          break;
        }
        const position = positions.get(subject) ?? 0;
        positions.set(subject, position + 1);
        const { id } = identified.get(subject)![position]!;
        if (action.catching && !Object.values(result.value.binding?.operands ?? {}).some(
          (operand) => operand.type === "intercept" && operand.props.prop === action.catching!.prop,
        )) {
          errors.push(PlaygroundConstraintRefusal.finding(subject, "catching", action.catching,
            "The action does not intercept the named prop.", "Declare a matching launch and receiver."));
          break;
        }
        next = next.play({ ...result.value, id, location: playMovement.location });
        if (action.until !== undefined) {
          const cut = AutoMovieKinematicsScheduleCut.normalize(action.until);
          next = next.until(cut.type === "anchor-event"
            ? cue(cut.of, cut.event, cut.index)
            : cut.type === "event"
              ? { type: "instant", performer: subject, anchor: id, calls: [], iterations: [], name: cut.event }
              : cut);
        }
        const over = action.over;
        if (over !== undefined && over.length !== 0)
          next = next.over((overlay) => prefix(overlay, over, subject));
        if (action.sync !== undefined) {
          const { hit, of, event, index, align, latency, offset } = action.sync;
          if (hit) next = next.sync({ type: "hit", ...hit, offset, latency }, align);
          else if (of) next = next.sync({ ...cue(of, event, index, offset), latency }, align);
          else errors.push(PlaygroundConstraintRefusal.finding(subject, "sync", action.sync,
            "A sync needs a track, action or hit.", "Name the event source."));
        }
      }
      return next;
    }

    const chains = new Map<string, AutoMovieMotionHumanChainCore>();
    for (const person of data.performers)
      chains.set(person.subject, prefix(AutoMovieMotionHumanChain.subject(person.subject), person.actions, person.subject));
    const seenMutuals = new Map<string, number>();
    for (const mutual of errors.length === 0 ? data.mutuals : []) {
      const count = (seenMutuals.get(mutual.name) ?? 0) + 1;
      seenMutuals.set(mutual.name, count);
      const roles = parts(mutual, objects, models, count > 1 ? count : undefined);
      warnings.push(...(roles.warnings ?? []));
      if (!roles.success) {
        errors.push(...roles.errors);
        break;
      }
      const before = errors.length;
      const bound = roles.value.flatMap(({ subject, play, role, id }) => {
        const chain = chains.get(subject);
        if (!chain) {
          errors.push(PlaygroundConstraintRefusal.finding(subject, "cast", subject,
            "A mutual role has no performer.", "Cast a placed performer."));
          return [];
        }
        return [{ chain, playing: {
          ...play, role, location: playMovement.location, id,
        } }];
      });
      if (errors.length > before) break;
      const [first, ...rest] = [...chains.values()].flatMap((chain) =>
        chain.actions.map(({ id }) => ({ performer: chain.subject, action: id })));
      for (const track of AutoMovieMotionHumanChain.together(bound))
        chains.set(track.subject, first ? track.sync({ type: "join", after: [first, ...rest] }) : track);
    }
    if (![...chains.values()].some((chain) => chain.actions.length) && errors.length === 0 && hold !== true)
      errors.push(PlaygroundConstraintRefusal.finding(
        data.performers[0]?.subject ?? "composition", "performers.actions", [],
        "The composition has no action.",
        "Add an action to a performer.",
      ));
    const value = chains;
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };
  }

  export interface IPart {
    role: string;
    subject: string;
    id: string;
    play: MotionInventory.Play;
    act: { readonly name: string };
  }

  /** Select each mutual role's play before handing it to together. */
  export function parts(
    mutual: IPlaygroundComposition.IMutual,
    objects: readonly IPlaygroundComposition.IObject[],
    models?: ReadonlyMap<string, SceneArchetype.Model>,
    occurrence?: number,
  ): IAutoMovieResult<IPart[], IAutoMovieError, null> {
    const binding = MotionInventory.mutual(mutual.name);
    if (binding === undefined)
      return {
        success: false,
        value: null,
        errors: [missingAction(mutual.name, `the mutual action "${mutual.name}" in @automovie/motions`)],
      };
    const uncast: string[] = binding.roles.filter(
      (role) => (mutual.cast[role] ?? "") === "",
    );
    if (uncast.length !== 0)
      return PlaygroundConstraintRefusal.unavailable(
        mutual.name, "cast", uncast,
        `The mutual action ${mutual.name} has no performer cast as ${uncast.join(", ")}.`,
        "Choose one performer for each role.",
      );
    const params = PlaygroundObjects.resolve(mutual.params, objects, models);
    if (!params.success) return params;
    const suffix = occurrence === undefined ? "" : `-${occurrence}`;
    const actionIds: Record<string, string> = Object.fromEntries(
      binding.roles.map((role) => [role, `${mutual.name}${suffix}-${role}`]),
    );
    const value: IPart[] = binding
      .play(params.value, mutual.cast, actionIds)
      .map(({ role, subject, play }, index) => ({
        role: play.role ?? role,
        subject,
        id: (actionIds[binding.roles[index]!] ?? actionIds[role])!,
        play,
        act: { name: play.name },
      }));
    return { ...params, value };
  }

  /** Keep an unavailable saved action with the authored chain prefix. */
  function missingAction(
    action: string,
    need: string,
    subject?: string,
  ): IAutoMovieConstraintError {
    return {
      domain: "constraint",
      kind: "type",
      severity: "error",
      path: MISSING_ACTION_PATH,
      value: action,
      expected: need,
      reason: `The composition needs ${need}`,
      fix: "Use a published action or install the package that supplies the named action.",
      location: { ...(subject === undefined ? {} : { subject }), act: action },
    };
  }
}
