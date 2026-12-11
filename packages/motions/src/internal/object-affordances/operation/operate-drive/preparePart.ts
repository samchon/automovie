import { AutoMovieEngineAffordanceArticulation } from "@automovie/engine";
import type {
  AutoMovieAffordanceKind,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../../../perform/AutoMovieMotionHumanObject";
import { prepareHumanObjectAffordance } from "../../../object-articulation/prepareHumanObjectAffordance";
import { readHumanObjectArticulation } from "../../../object-articulation/readHumanObjectArticulation";
import type { IContext as IOperateDriveContext } from "./IContext";
import type { IPart as IOperateDrivePart } from "./IPart";
import { KINDS as OPERATE_DRIVE_KINDS } from "./KINDS";
import { contactFrame as operateDriveContactFrame } from "./contactFrame";
import { place as operateDrivePlace } from "./place";
import { surface as operateDriveSurface } from "./surface";
import { createHumanMotionAbort } from "../../../human-refusal-diagnostics/humanMotionAbort";
import { readHumanValidation } from "../../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../../human-refusal-diagnostics/toHumanMotionError";

/*
 * The part an operation moves on a prop that articulates, and the drive the
 * operation publishes for it: the hand and the part follow one function of the
 * stroke's progress, the prop posed at the articulation's travel there.
 *
 * The operated contact is the prop's articulation itself (a trigger, a button,
 * a knob) or a contact that rides one of the mechanism's kinds, however far up
 * its chain (a door's lever on its latch on its hinge, a drawer's pull on its
 * slider, `IAutoMovieAffordance.rides`). The stroke moves that articulation
 * from where the performance has it at the operation's start by the mechanism's
 * amount, converting a prior writer's coordinate of that degree through the
 * engine's articulation map, in the articulation's own unit and sign: degrees
 * for a hinge's swing or a knob's turn, metres for a slider's or a button's
 * travel. The hand's goal at a progress is the contact of the prop posed at
 * that travel, so the hand cannot drift from the part; the drive writes the
 * same travel at the same progress.
 */

/**
 * The operated part, when the target is a contact of a prop that articulates
 * and rides or is an articulation.
 * Parameter context: The operation's context.
 * Parameter at: The operated contact.
 * Parameter amount: The mechanism's signed amount in the articulation's unit.
 * Parameter kind: The mechanism's kind, whose articulation kinds (`KINDS`) are
 * looked for up the chain the contact rides.
 * Returns: The part, or undefined for a rigid prop or a target that is not,
 * and rides no, articulation of the mechanism's kinds.
 */
export function preparePart(
  context: IOperateDriveContext,
  at: IAutoMovieMotionTarget,
  amount: number,
  kind: Exclude<IAutoMovieMotionHumanOperate.IMechanism["kind"], "insert">,
): IAutoMovieResult<IOperateDrivePart | undefined, IAutoMovieMotionError, null> {
  if (at.kind !== "prop") return { success: true, value: undefined };
  const subject: string = at.subject;
  const binding: ReturnType<typeof readHumanValidation<IAutoMovieMotionHumanPropReader>> = readHumanValidation(undefined, () => context.prop(subject));
  if (!binding.success) return binding;
  const held: IAutoMovieMotionHumanPropReader = binding.value;
  if (held.prop.articulate === undefined) return { ...binding, value: undefined };
  const sites: readonly IAutoMovieAffordance[] = held.prop.affordances ?? [];
  const contactSite: ReturnType<
    typeof prepareHumanObjectAffordance
  > = prepareHumanObjectAffordance(held.prop, at.point);
  const contact: IAutoMovieAffordance | undefined = contactSite.rest;
  if (contact === undefined) return { ...binding, value: undefined };
  const contactId: string = contact.id;
  // The articulation the mechanism moves: the contact itself or the first
  // one of the mechanism's kinds up the chain it rides, so a door's lever
  // on its latch on its hinge swings the hinge and turns the latch.
  const kinds: readonly AutoMovieAffordanceKind[] = OPERATE_DRIVE_KINDS[kind];
  function named(id: string): IAutoMovieAffordance | undefined {
    return [...sites].reverse().find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
  }
  let link: IAutoMovieAffordance | undefined = contact;
  let operated: IAutoMovieAffordance | undefined;
  const seen: string[] = [];
  const dependencies: string[] = [];
  while (link !== undefined && !seen.includes(link.id)) {
    if (!seen.includes(link.id)) seen.push(link.id);
    const leader: string | null =
      AutoMovieEngineAffordanceArticulation.leader(sites, link.id);
    if (leader !== null && !dependencies.includes(leader))
      dependencies.push(leader);
    if (operated === undefined && kinds.includes(link.kind)) operated = link;
    link = link.rides === undefined ? undefined : named(link.rides);
  }
  if (operated === undefined) return { ...binding, value: undefined };
  const articulation: string = operated.id;
  const before: Readonly<Record<string, number>> =
    held.state?.(context.offset) ?? {};
  const initial: number | null = AutoMovieEngineAffordanceArticulation.travel(
    sites,
    before,
    articulation,
  );
  if (initial === null)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "kind",
      value: articulation,
      reason: `the current state of "${at.subject}" does not determine a valid travel of "${articulation}"`,
      fix: "give one valid input per coupled degree of freedom in the prop's current state",
    }, context.offset);
  const base: number = initial;
  const degree: string =
    AutoMovieEngineAffordanceArticulation.leader(sites, articulation) ??
    articulation;
  const moving: readonly string[] = dependencies.filter(
    (id: string): boolean => id !== degree,
  );

  // A prior writer may name a reversible follower. Resolve its ownership
  // once, retain unrelated opening inputs for legacy full-posing props, and
  // borrow only the current inputs capable of moving this contact.
  function leading(id: string): string {
    return AutoMovieEngineAffordanceArticulation.leader(sites, id) ?? id;
  }
  const narrow: typeof held.prop.articulateSite =
    AutoMovieMotionHumanObject.articulateSite(held.prop);
  const unrelated: Record<string, number> = {};
  for (const [id, travel] of Object.entries(before)) {
    const leader: string = leading(id);
    if (leader !== degree && !moving.includes(leader)) unrelated[id] = travel;
  }
  // The ids of a state that follow a degree this stroke moves: the declared
  // contacts and the moving degrees themselves, judged once.
  const followers: string[] = [];
  for (const id of [...sites.map((a: IAutoMovieAffordance): string => a.id), ...moving])
    if (moving.includes(leading(id))) followers.push(id);
  const reported = new Set<string>();
  function prepareSite(
    id: string,
    site: ReturnType<typeof prepareHumanObjectAffordance>,
  ): (state: Readonly<Record<string, number>>, shown: IAutoMovieRigidTransform, time: number) => IAutoMovieAffordance {
    return (state, shown, time): IAutoMovieAffordance => {
      const nearby = narrow?.(id, state);
      if (nearby !== undefined) return nearby;
      const posed = readHumanObjectArticulation(held.prop, { ...unrelated, ...state });
      for (const source of (posed.success ? posed.warnings : posed.errors) ?? []) {
        const key = `${source.kind}:${source.path}:${source.reason}`;
        if (reported.has(key)) continue;
        reported.add(key);
        context.notice?.(toHumanMotionError({
          kind: source.kind === "affordance" || source.kind === "site" ? "affordance" : "parameter",
          axis: source.path,
          value: source.value,
          feasible: source.feasible,
          reason: source.reason,
          fix: source.fix,
          source,
        }, source.location?.filmTime ?? time, source.location?.point ?? shown.position, source.severity));
      }
      const found: IAutoMovieAffordance | undefined = site.posed(posed.value.affordances);
      if (found === undefined)
        throw createHumanMotionAbort({
          structural: true,
          kind: "affordance",
          axis: "at",
          value: id,
          reason: `the posed ${subject} does not expose its declared contact`,
          fix: "keep this contact in the prop's articulation reader",
        });
      return found;
    };
  }
  const contactAt: ReturnType<typeof prepareSite> = prepareSite(
    contactId,
    contactSite,
  );
  const frame: IAutoMovieRigidTransform = held.frame(context.offset);

  // A hinge's own line, read off the prop posed where the stroke starts.
  const line: IAutoMovieMotionHumanOperateDrive.ILine | undefined = (():
    | IAutoMovieMotionHumanOperateDrive.ILine
    | undefined => {
    if (operated.kind !== "hinge") return undefined;
    const hingeAt: ReturnType<typeof prepareSite> =
      articulation === contactId
        ? contactAt
        : prepareSite(
            articulation,
            prepareHumanObjectAffordance(held.prop, articulation),
          );
    const pin: IAutoMovieAffordance = hingeAt(before, frame, context.offset);
    const placed: IAutoMovieMotionHumanOperateDrive.IPlace = operateDrivePlace(
      frame,
      pin,
    );
    return { point: placed.point, axis: placed.normal };
  })();

  function read(ratio: number, t?: number): IAutoMovieRigidTransform {
    const shown: IAutoMovieRigidTransform =
      t === undefined ? frame : held.frame(t);
    const state: Record<string, number> = {
      [articulation]: base + amount * ratio,
    };
    if (followers.length !== 0) {
      const source: Readonly<Record<string, number>> =
        t === undefined || t === context.offset
          ? before
          : (held.state?.(t) ?? before);
      for (const id of followers) {
        const travel: number | undefined = source[id];
        if (travel !== undefined) state[id] = travel;
      }
    }
    return operateDriveContactFrame(shown, contactAt(state, shown, t ?? context.offset));
  }
  const value: IOperateDrivePart = {
    prop: at.subject,
    contact: contactId,
    articulation,
    base,
    amount,
    ...(line === undefined ? {} : { line }),
    frame: read,
    place: (ratio, t) => operateDriveSurface(read(ratio, t)),
  };
  return { ...binding, value };
}
