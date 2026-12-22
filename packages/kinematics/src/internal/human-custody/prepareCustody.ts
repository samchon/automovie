import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyLoad } from "../body-solve/IBodyLoad";
import { admitStationary } from "../human-action/admitStationary";
import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import { rigSite, type Rigs } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import { prepareCradle } from "../human-cradle/prepareCradle";
import type { IWearTie } from "../human-dressing/IWearTie";
import { prepareDressing } from "../human-dressing/prepareDressing";
import type { IJuggleThrow } from "../hand-laws/IJuggleThrow";
import { prepareCustodyBend } from "../hand-laws/prepareCustodyBend";
import { prepareCustodyJuggle } from "../hand-laws/prepareCustodyJuggle";
import { prepareWithdraw } from "../hand-laws/prepareWithdraw";
import type { DriveTravels } from "../human-drive/DriveTravels";
import { drivenLimbs } from "../human-goals/drivenLimbs";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { targetMount } from "../human-goals/targetMount";
import { admitHands } from "./admitHands";
import type { IArmTrack } from "./IArmTrack";
import type { ICustodyAction } from "./ICustodyAction";
import type { ICustodyPlan } from "./ICustodyPlan";
import type { IHold } from "./IHold";
import { prepareGrasp } from "./prepareGrasp";
import { prepareHandover } from "./prepareHandover";
import { prepareMaterialGrip } from "./prepareMaterialGrip";
import { heldFrame } from "./heldFrame";
import { prepareHeldBearing } from "./prepareHeldBearing";
import { prepareHeldMove } from "./prepareHeldMove";
import { prepareLaunchRelease } from "./prepareLaunchRelease";
import type { IPushPath } from "./IPushPath";
import { preparePush } from "./preparePush";
import { preparePlacement } from "./preparePlacement";
import { prepareSharedCarry } from "./prepareSharedCarry";
import { custodyProps } from "./custodyProps";
import { gripFreedom } from "./gripFreedom";
import { matchSharedCarry } from "./matchSharedCarry";
import { publishHold } from "./publishHold";
import { regripEntered } from "./regripEntered";
import { prepareHandlebars } from "../human-ride/prepareHandlebars";
import type { IRefusal } from "../performance/IRefusal";
import type { IStage } from "../performance/IStage";

/**
 * Bind what the hands do with the props.
 *
 * What one action does to a prop decides what the next one finds, so an action
 * that is refused is left out and the others are bound without it. Both sides of
 * a handover, and all who carry one load, are refused together.
 *
 * @param missing The refused actions by each prop that they work with. What is
 *   refused here is added, so that whoever binds again names it.
 */
export function prepareCustody(
  snapshot: IPerformanceSnapshot,
  props: IRetainedProps,
  rigs: Rigs,
  initial: readonly Reader.ICustody[],
  base?: ICustodyAction["base"],
  supports: readonly Reader.IContact[] = [],
  verifyTakenAfterFit = false,
  station?: Parameters<typeof admitStationary>[2],
  missing: Map<string, IRefusal> = new Map(),
): IStage<ICustodyPlan> {
  const refusals: IRefusal[] = [];
  let actions: IHumanAction[] = [...(snapshot.timing.humans ?? [])].sort((a, b) => a.row.entry - b.row.entry);
  let entered: readonly Reader.ICustody[] = initial;
  for (;;) {
    const pass = bindCustody(snapshot, props, rigs, entered, actions, base, supports, verifyTakenAfterFit, station);
    if (pass.success) return { value: pass.value, refusals };
    const { rows, errors } = pass;
    if (typeof rows === "string") {
      refusals.push({ performer: rows, action: null, entry: null, errors });
      actions = actions.filter(({ row }) => row.performer !== rows);
      entered = entered.filter((row) => row.carrier !== rows);
      continue;
    }
    const refused = actions.filter(({ row }) => rows.has(row));
    const found = refused.map(({ row, parts }): IRefusal => {
      const absent = custodyProps(parts).flatMap((prop) => {
        const earlier = missing.get(prop);
        return earlier ? motionFailure("motion.custody", "conflict", prop,
          `the refused action ${earlier.action} of ${earlier.performer}`,
          "This action works with a prop of an action that is not played.",
          ["performers", row.performer, "actions", row.action]).errors : [];
      });
      return { performer: row.performer, action: row.action, entry: row.entry, errors: [...errors, ...absent] };
    });
    refusals.push(...found);
    for (const [i, { parts }] of refused.entries())
      for (const prop of custodyProps(parts)) if (!missing.has(prop)) missing.set(prop, found[i]!);
    actions = actions.filter((action) => !refused.includes(action));
  }
}

/** The actions, or the whole performer, that one pass could not bind, and why. */
interface IFault {
  readonly success: false;
  readonly rows: ReadonlySet<Reader.IAction> | string;
  readonly errors: readonly IAutoMovieCompilerFinding[];
}

/** Bind the listed actions, up to the first one that is at fault. */
function bindCustody(
  snapshot: IPerformanceSnapshot,
  props: IRetainedProps,
  rigs: Rigs,
  initial: readonly Reader.ICustody[],
  actions: readonly IHumanAction[],
  base: ICustodyAction["base"] | undefined,
  supports: readonly Reader.IContact[],
  verifyTakenAfterFit: boolean,
  station: Parameters<typeof admitStationary>[2] | undefined,
): { readonly success: true; readonly value: ICustodyPlan } | IFault {
  const { timing } = snapshot;
  const terminal: number = timing.interval.end;
  /** The actions of other performers that stand or fall with the present one. */
  let together: Reader.IAction[] = [];
  const refuse = (rows: IFault["rows"], errors: IFault["errors"]): IFault => ({ success: false, rows, errors });
  const custody: Reader.ICustody[] = [...initial];
  const arms: IArmTrack[] = [];
  const handlebars = new Map<Reader.IAction, NonNullable<ReturnType<typeof prepareHandlebars>>>();
  const goals: IGoalTrack[] = [];
  const ties: IWearTie[] = [];
  const bends = new Map<string, DriveTravels>();
  const throws: IJuggleThrow[] = [];
  const loads = new Map<string, readonly IBodyLoad.IForce[]>();
  let driven: ReturnType<typeof drivenLimbs> | undefined;
  const contacts: Reader.IContact[] = [];
  const declarations = new Map(props.declarations.map((prop) => [prop.id, prop]));
  const held = new Map<string, IHold>();
  const shared = new Set<IHumanAction.Part>();
  const history: IHold[] = [];
  const launched = new Set<string>();
  const transfers = new Map<string, {
    prop: string; carrier: string; site: string; start: number; end: number; giver?: IHold;
  }>();
  function mounted(prop: string): boolean {
    return transfers.has(prop) || custody.some((row) => row.prop === prop && row.bone === null);
  }
  const pushes = new Map<string, IPushPath[]>();
  const locations = new Map<string, { start: number; end: number; pose: Frame }[]>();
  for (const [index, row] of initial.entries()) {
    const hand = declarations.get(row.prop)?.held;
    if (!hand) continue;
    const local = props.sites.get(row.prop)?.get(hand.site);
    if (!local || held.has(row.prop)) return refuse(row.carrier, motionFailure("motion.custody", "reference", row.prop,
      "one measured initial grip", "The initial hold is ambiguous or lacks its affordance.").errors);
    const hold: IHold = {
      index, performer: row.carrier, prop: row.prop, paths: [], requiredUntil: row.interval.start,
      grips: [{ ...row.interval, side: hand.side, site: hand.site, local, entered: true }],
    };
    held.set(row.prop, hold);
    history.push(hold);
  }

  function resolveAttached(id: string, second: number, seen: Set<string> = new Set()): Frame | undefined {
    if (seen.has(id)) return undefined;
    seen.add(id);
    const active = custody.find((row) => row.prop === id && !row.moving &&
      row.interval.start <= second && (row.interval.end > second || (second === terminal && row.interval.end === second)));
    if (!active) {
      const rest = locations.get(id)?.at(-1);
      return rest && rest.start <= second ? rest.pose : declarations.get(id)?.frame;
    }
    if (active.bone !== null) {
      const carrier = base?.(active.carrier, { filmSecond: second });
      const rig = rigs.get(active.carrier);
      const socket = rig && carrier?.bones && rigSite(rig, carrier.bones, active.site);
      return socket ? Rigid.prepareCompose(Rigid.prepareCompose(carrier.root)(socket))(active.frame) : undefined;
    }
    const parent = resolveAttached(active.carrier, second, seen);
    if (!parent) return undefined;
    const socket = props.drives?.has(active.carrier)
      ? props.drives.at(active.carrier, active.site, { filmSecond: second }, parent)
      : (() => {
        const local = props.sites.get(active.carrier)?.get(active.site);
        return local && Rigid.prepareCompose(parent)(local);
      })();
    return socket && Rigid.prepareCompose(socket)(active.frame);
  }

  function mountRests(carrier: string, site: string, start: number, end: number, seen: Set<string> = new Set()): boolean {
    if (seen.has(carrier) || held.has(carrier) || launched.has(carrier) || locations.has(carrier)) return false;
    seen.add(carrier);
    const decl = declarations.get(carrier);
    if (!decl || decl.held || decl.worn || decl.mate || decl.tracks?.length) return false;
    if (props.drives?.has(carrier) && !props.drives.rests?.(carrier, site, { start, end })) return false;
    const active = custody.find((row) => row.prop === carrier && row.bone === null && !row.moving &&
      row.interval.start <= start && row.interval.end >= end);
    if (!active) return !mounted(carrier);
    return mountRests(active.carrier, active.site, start, end, seen);
  }

  function close(hold: IHold, time: number): void {
    const row = custody[hold.index]!;
    custody[hold.index] = { ...row, frame: Rigid.inverse(hold.grips[0]!.local), interval: { start: row.interval.start, end: time } };
    for (const grip of hold.grips) grip.end = time;
    held.delete(hold.prop);
  }

  /**
   * Let a prop go from the launcher that carries it. A staged prop that nothing
   * attached yet lies on the stated seat of the launcher until then.
   */
  function leave(prop: string, time: number, seat?: { readonly prop: string; readonly site: string }):
  IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const transfer = transfers.get(prop);
    if (transfer) {
      if (transfer.start >= time || (seat && (seat.prop !== transfer.carrier || seat.site !== transfer.site)))
        return motionFailure("motion.custody", "conflict", prop, "an entered launcher mount",
          "The release does not follow the declared transfer.");
      transfer.end = time;
    } else if (mounted(prop)) {
      const index: number = custody.findIndex((entry) => entry.prop === prop && entry.bone === null &&
        entry.interval.start < time && time <= entry.interval.end);
      const mount: Reader.ICustody | undefined = custody[index];
      if (!mount || (seat && (mount.carrier !== seat.prop || mount.site !== seat.site)))
        return motionFailure("motion.custody", "conflict", prop, "the stated launcher mount",
          "The projectile has no matching attachment.");
      custody[index] = { ...mount, interval: { start: mount.interval.start, end: time } };
    } else if (seat) {
      if (prop === seat.prop || !declarations.has(seat.prop) || launched.has(seat.prop))
        return motionFailure("motion.custody", "reference", seat.prop, "a distinct staged launcher",
          "The projectile cannot follow this launcher.");
      custody.push({ prop, carrier: seat.prop, site: seat.site, bone: null, moving: false,
        interval: { start: timing.interval.start, end: time },
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
    }
    launched.add(prop);
    return { success: true, value: null };
  }

  function placed(id: string, instant: Reader.IInstant): Frame | null {
    const { filmSecond: t, side } = instant;
    const push = pushes.get(id)?.find(({ start, end }) =>
      side === "left" || (side === undefined && t === terminal)
        ? start < t && t <= end : start <= t && t < end);
    if (push) return structuredClone(push.at(t));
    const found = locations.get(id)?.find(({ start, end }) =>
      side === "left" || (side === undefined && t === terminal)
        ? start < t && t <= end : start <= t && t < end);
    return found ? structuredClone(found.pose) : null;
  }

  function moving(target: IAutoMovieMotionFrameTarget | undefined, window?: { start: number; end: number }): boolean {
    if (!target || target.type === "world") return false;
    if (target.type === "offset") return moving(target.of, window);
    if (target.type === "proportional")
      return moving(target.of, window) || moving(target.toward, window) || moving(target.x?.from, window) ||
        moving(target.y?.from, window) || moving(target.z?.from, window);
    if (target.type === "root" || target.type === "site" || target.type === "link") {
      if (target.entity === undefined) return true;
      const decl = declarations.get(target.entity);
      if (decl && !decl.worn && !mounted(target.entity) && !held.has(target.entity)) return false;
      // What is mounted moves with its carrier, and stands while that carrier rests.
      return !window || target.type !== "site" || !mountRests(target.entity, target.site, window.start, window.end);
    }
    return true;
  }

  function bind(
    context: ICustodyAction, part: IHumanAction.Part,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const { row, times } = context;
    const { performer } = row;
    const done = { success: true, value: null } as const;
    if (part.type === "custodyPush") {
      const { carrier, handles } = part.props;
      const item = declarations.get(carrier);
      const paths = pushes.get(carrier) ?? [];
      const rests = locations.get(carrier) ?? [];
      const prior = rests.at(-1);
      if (!item || item.tracks?.length || item.worn || item.mate || mounted(carrier) || held.has(carrier) ||
          launched.has(carrier) || (item.fixed && part.props.contact !== "palm") ||
          (paths.at(-1)?.release ?? -Infinity) > row.entry || (prior && prior.start > row.entry) ||
          [...held.values()].some((hold) => hold.performer === performer &&
            handles.some(({ side }) => hold.grips.some((g) => g.side === side))))
        return motionFailure("motion.custody", "conflict", carrier, "an available carrier and free hands",
          "The carrier or its operating hands have another owner.");
      const result = preparePush(context, part.props, prior?.pose ?? item.frame, contacts);
      if (!result.success) return result;
      const path = result.value;
      if (prior) prior.end = path.start;
      if (path.force) loads.set(performer, [...loads.get(performer) ?? [], path.force]);
      paths.push(path);
      pushes.set(carrier, paths);
      rests.push({ start: path.end, end: terminal, pose: path.at(path.end) });
      locations.set(carrier, rests);
      return done;
    }
    if (part.type === "custodyTransfer") {
      const { prop, to } = part.props;
      const time = times.get(part.props.time);
      if (time === undefined || time < row.interval.start)
        return motionFailure("motion.custody", "timing", part.props.time, "a covered transfer instant",
          "The transfer has no instant on this action.", ["time"]);
      if (time > row.interval.end) return done;
      if (to.type !== "mount")
        return motionFailure("motion.custody", "service", prop, "a receiving socket",
          "A hand transfer requires a receiving grip.", ["to"]);
      const hold = held.get(prop);
      const giverOk = hold !== undefined && hold.performer === performer &&
        hold.grips.every((g) => g.start < time && time <= g.end) &&
        (hold.paths.at(-1)?.stop ?? time) <= time && hold.requiredUntil <= time;
      const item = declarations.get(prop);
      const receiverHold = held.get(to.entity);
      const scoopTransfer = !hold && !transfers.has(prop) && item !== undefined && !item.fixed && !item.soft && !item.worn &&
        !item.mate && !launched.has(prop) && receiverHold !== undefined && receiverHold.performer === performer &&
        receiverHold.grips.some((g) => g.start <= time && time <= g.end);
      if (!giverOk && !scoopTransfer)
        return motionFailure("motion.custody", "conflict", prop, "a closing hold by the giving performer",
          "The transfer has no matching incoming grip.", ["prop"]);
      if (!declarations.has(to.entity) || !props.sites.get(to.entity)?.has(to.site))
        return motionFailure("motion.custody", "reference", to.site, "a measured receiving socket",
          "The receiving prop has no such socket.", ["to", "site"]);
      const seen = new Set([prop]);
      let owner: string | undefined = to.entity;
      while (owner !== undefined) {
        if (seen.has(owner)) return motionFailure("motion.custody", "conflict", owner,
          "an acyclic mount", "The attachment would carry itself.", ["to", "entity"]);
        seen.add(owner);
        const parent = declarations.get(owner);
        owner = transfers.get(owner)?.carrier ?? (parent?.mate?.type === "socket" ? parent.mate.carrier :
          custody.find((c) => c.prop === owner && c.bone === null && c.interval.end > time)?.carrier);
      }
      if (hold) close(hold, time);
      else {
        const rest = locations.get(prop)?.at(-1);
        if (rest && rest.start <= time && rest.end > time) rest.end = time;
        const mountedIndex = custody.findIndex((c) => c.prop === prop && c.bone === null &&
          c.interval.start <= time && c.interval.end > time);
        if (mountedIndex >= 0) {
          const prev = custody[mountedIndex]!;
          custody[mountedIndex] = { ...prev, interval: { start: prev.interval.start, end: time } };
        }
      }
      transfers.set(prop, { prop, carrier: to.entity, site: to.site, start: time, end: terminal, giver: hold });
      return done;
    }
    if (part.type === "custodyLoose") {
      const { prop, line, side } = part.props;
      const time = times.get(part.props.time);
      if (time === undefined || time < row.interval.start)
        return motionFailure("motion.custody", "timing", part.props.time, "a covered release cue",
          "The loose operation has no release on this action.");
      if (time > row.interval.end) return done;
      const item = declarations.get(prop);
      const hold = held.get(prop);
      const transfer = transfers.get(prop);
      if (!item || item.fixed || ((item.worn || item.mate) && !hold && !transfer) || launched.has(prop))
        return motionFailure("motion.custody", "conflict", prop, "one available rigid projectile",
          "The projectile is missing, constrained or already released.");
      if (hold) {
        if (!side || hold.performer !== performer || hold.grips.length !== 1 || hold.grips[0]!.side !== side ||
            hold.grips[0]!.start >= time || time > hold.grips[0]!.end || (hold.paths.at(-1)?.stop ?? row.entry) > time)
          return motionFailure("motion.custody", "conflict", prop, "one closing grip on the projectile",
            "The requested release disagrees with the held prop.");
        close(hold, time);
      } else if (transfer || mounted(prop) || line?.type === "mouth") {
        // The hand may open on the launcher after handing the projectile
        // to its mount. It no longer carries the projectile independently.
        if (transfer && side && (!transfer.giver || transfer.giver.performer !== performer ||
            !transfer.giver.grips.some((grip) => grip.side === side)))
          return motionFailure("motion.custody", "conflict", prop, "an entered launcher mount",
            "The release does not follow the declared transfer.");
        return leave(prop, time, line?.type === "mouth" ? line : undefined);
      } else if (side)
        return motionFailure("motion.custody", "reference", prop, "an incoming grip",
          "The named hand does not hold the projectile.");
      launched.add(prop);
      return done;
    }
    if (part.type === "custodyLaunch") {
      return prepareLaunchRelease(context, part.props, held, (hold, time, caught) => {
        // Snapshot the registration before close shortens the incoming
        // windows. No grip, load or arm path spans the free flight.
        const prior = custody[hold.index]!;
        const grips = caught === undefined ? [] : hold.grips.map((grip) => ({ ...grip, start: caught }));
        close(hold, time);
        if (caught === undefined) launched.add(hold.prop);
        else {
          const next: IHold = { index: custody.length, performer: hold.performer, prop: hold.prop,
            round: hold.round, requiredUntil: caught, grips, paths: [] };
          custody.push({ ...prior, interval: { start: caught, end: prior.interval.end } });
          history.push(next);
          held.set(next.prop, next);
        }
      }, (prop, time, seat) => {
        const item = declarations.get(prop);
        if (!item || item.fixed || item.soft || item.tracks?.length || item.worn || (item.mate && !mounted(prop)) || launched.has(prop))
          return motionFailure("motion.custody", "conflict", prop, "one available rigid projectile",
            "The projectile is missing, constrained or already released.", ["prop"]);
        if (!props.sites.get(seat.prop)?.has(seat.site))
          return motionFailure("motion.custody", "reference", seat.site, "a measured point of the implement",
            "The implement has no such point for the prop to leave.", ["from", "point"]);
        return leave(prop, time, seat);
      });
    }
    if (part.type === "gripOn") {
      const { target, side, take, release } = part.props;
      const prop = target.entity;
      const item = prop === undefined ? undefined : declarations.get(prop);
      for (const other of held.values()) {
        if (other.performer === performer && other.grips.some((g) => g.side === side))
          return motionFailure("motion.custody", "conflict", prop ?? null, "a free hand",
            "The hand already grips " + other.prop + ".");
      }
      // A handle on another performer follows that body by default.
      // Only staged props may transfer to the gripping hand.
      if (!item && prop && prop !== performer && take !== true && timing.performers.includes(prop)) {
        // The paired contact solver follows an articulated partner directly.
        if (rigs.get(prop)?.human) return done;
        const at = props.carrier?.(prop, undefined, { filmSecond: row.entry });
        if (!at) return motionFailure("motion.custody", "reference", prop, "an independent handle carrier",
          "No placement is available for the moving station.");
        const grasp = prepareGrasp(context, { ...part.props, take: false }, undefined, at, custody, contacts,
          context.rowing?.hull === prop || context.handlebars?.id === prop ? row.interval.end : terminal);
        return grasp.success ? done : grasp;
      }
      // A non-taking site grip on the performer's own body routes to self-body
      // hand contact in prepareGoals without transferring rigid prop custody.
      if (!item && target.type === "site" && (!prop || prop === performer) && take !== true) {
        return done;
      }
      if (!item || prop === undefined) return motionFailure("motion.custody", "reference", prop ?? null,
        "a staged rigid prop", "The grip does not name a staged prop.");
      if (target.type === "material") return prepareMaterialGrip(context, part.props, item, contacts, terminal);
      const closeTime = times.get(part.props.time);
      const attached = (item.worn || mounted(prop)) && !held.has(prop) && take === true &&
        release === undefined && closeTime !== undefined
        ? custody.findIndex((row) => row.prop === prop && !row.moving &&
          row.interval.start <= closeTime && row.interval.end === terminal)
        : -1;
      if (item.soft || item.tracks?.length || item.mate || launched.has(prop) ||
          ((mounted(prop) || item.worn) && !held.has(prop) && attached < 0) ||
          (item.fixed && (take ?? (release === undefined))))
        return motionFailure("motion.custody", "service", prop, "a rigid prop available at the grip",
          "This placement requires a release, material or moving carrier solution.");

      const prior = held.get(prop);
      const rest = locations.get(prop)?.at(-1);
      if (rest && rest.start > row.entry) return motionFailure("motion.custody", "conflict", prop,
        "an established rest before the reach", "The prop is still being placed.");
      const initialFrame = attached >= 0 ? resolveAttached(prop, closeTime!) : rest?.pose ?? item.frame;
      if (!initialFrame) return motionFailure("motion.custody", "reference", prop,
        "a measured placement at closure", "The attached prop has no available frame at closure.");
      // A continuing grip switches from the stationary carrier to the driven
      // one at the next handle window. Never leave two owners on the hand.
      const continuation = target.type === "site" && take === false && release === undefined && closeTime !== undefined
        ? actions.find(({ row: next, parts }) => next.performer === performer && next.entry >= closeTime &&
          parts.some((p) => p.type === "custodyPush" && p.props.carrier === prop &&
            p.props.handles.some((h) => h.side === side && h.site === target.site))) : undefined;
      const push = continuation?.parts.find((p) => p.type === "custodyPush" && p.props.carrier === prop);
      const until = push?.type === "custodyPush"
        ? continuation?.row.instants.find((i) => i.name === push.props.start)?.filmSecond : undefined;
      const result = prepareGrasp(context, part.props, prior, initialFrame, custody, contacts, until ?? terminal);
      if (!result.success) return result;
      if (result.value && !prior) {
        if (attached >= 0) {
          const prev = custody[attached]!;
          custody[attached] = { ...prev, interval: { start: prev.interval.start, end: result.value.grips[0]!.start } };
        } else if (rest) rest.end = result.value.grips[0]!.start;
        held.set(prop, result.value);
        history.push(result.value);
      }
      return done;
    }
    if (part.type === "custodyReceive") {
      if (shared.has(part)) return done;
      const prop = part.props.prop;
      const partnerGive = actions.find((other) => other.row.performer !== performer &&
        other.parts.some((p) => p.type === "custodyGive" && p.props.prop === prop && !shared.has(p)));
      if (partnerGive) return done;
      return motionFailure("motion.custody", "conflict", prop ?? row.action,
        "a matching giver for the handover", "No partner offers this prop at the handover.");
    }
    if (part.type === "custodyGive") {
      if (shared.has(part)) return done;
      const prop = part.props.prop;
      const hold = prop === undefined ? undefined : held.get(prop);
      if (!hold || hold.performer !== performer) {
        return motionFailure("motion.custody", "reference", prop ?? row.action,
          "a prop held by " + performer, "The handover has no matching incoming hold.");
      }
      let match: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "custodyReceive" }> } | undefined;
      for (const other of actions) {
        if (other.row.performer === performer) continue;
        for (const candidate of other.parts) {
          if (candidate.type === "custodyReceive" && candidate.props.prop === prop && !shared.has(candidate)) {
            match = { row: other.row, part: candidate };
            break;
          }
        }
        if (match) break;
      }
      if (!match) {
        return motionFailure("motion.custody", "conflict", prop ?? row.action,
          "a matching receiver for the handover", "No partner receives this prop at the handover.");
      }
      shared.add(part);
      shared.add(match.part);
      together.push(match.row);
      const handed = prepareHandover(context, part, match.row, match.part, hold, custody, close, terminal);
      if (!handed.success) return handed;
      if (handed.value.receiverHold) {
        held.set(prop!, handed.value.receiverHold);
        history.push(handed.value.receiverHold);
      }
      return done;
    }
    if (part.type === "custodyShare") {
      const { prop, path, holders, approach, recourse } = part.props;
      if (shared.has(part)) return done;
      // Several performers, or hands that close, open or lie off the middle of their handle, carry on a clock of their own.
      if (holders.some((g) => (g.subject !== undefined && g.subject !== performer) || g.end !== undefined || g.along !== undefined ||
          (g.start !== undefined && approach !== "together"))) {
        const roles = matchSharedCarry(row, part, actions);
        if (!roles.success) return roles;
        together.push(...roles.value.map((role) => role.row));
        // The hands of a performer who enters later are known once that performer has entered.
        if (roles.value.some((role) => role.row.entry > row.entry)) return done;
        const item = declarations.get(prop);
        const rests = locations.get(prop) ?? [];
        const rest = rests.at(-1);
        if (!item || mounted(prop) || launched.has(prop) || (rest && rest.start > row.entry))
          return motionFailure("motion.custody", "conflict", prop, "a load that lies free or that the carriers hold",
            "The load is absent, attached, released or still being placed.");
        const plan = prepareSharedCarry(context, { roles: roles.value, hold: held.get(prop),
          rest: rest?.pose ?? item.frame, history, custody, interval: timing.interval });
        if (!plan.success) return plan;
        for (const role of roles.value) shared.add(role.part);
        const { from, hold, left } = plan.value;
        if (rest && rest.end > from) rest.end = from;
        if (hold) held.set(prop, hold);
        else held.delete(prop);
        if (left) locations.set(prop, [...rests, { ...left, end: terminal }]);
        return done;
      }
      const first = path[0];
      if (!first || holders.length < 1 || holders.length > 2 ||
          (approach === "together" && holders.length !== 2) ||
          (holders.length === 2 && holders[0]!.side === holders[1]!.side) ||
          holders.some((g) => (g.subject !== undefined && g.subject !== performer) ||
            (g.freedom && g.freedom.type !== "fixed")) || recourse?.length)
        return motionFailure("motion.custody", "service", prop, "one or two fixed grips by one performer",
          "This shared path needs coupled performers or changing holds.");
      if (approach === "together") {
        if (held.has(prop) || holders.some((g) => g.start === undefined ||
            times.get(g.start) !== times.get(first.time)))
          return motionFailure("motion.custody", "conflict", prop, "simultaneous closure on the first key",
            "The two hands must meet the unheld prop together.");
        for (const grip of holders) {
          const result = bind(context, { type: "gripOn", props: {
            side: grip.side, target: { type: "site", entity: prop, site: grip.site },
            time: first.time, take: true,
          } });
          if (!result.success) return result;
        }
      }
      const hold = held.get(prop);
      if (!hold || hold.performer !== performer || hold.grips.length !== holders.length || holders.some((g) =>
          !hold.grips.some((grip) => grip.side === g.side && grip.site === g.site && grip.start <= (approach ? times.get(first.time)! : row.entry))))
        return motionFailure("motion.custody", "reference", prop, "the declared grips",
          "The performer does not hold the shared prop at exactly these sites.");
      return prepareHeldMove(context, hold, part);
    }
    if (part.type === "withdraw") {
      const guided = held.get(part.props.from.prop);
      const drawn = prepareWithdraw(context, part.props, { hold: held.get(part.props.prop), guided, custody, terminal,
        attached: (id, second) => resolveAttached(id, second) });
      if (!drawn.success) return drawn;
      if (guided && drawn.value) {
        close(guided, drawn.value.interval.start);
        if (drawn.value.interval.start < terminal) custody.push(drawn.value);
      }
      return done;
    }
    if (part.type === "custodyBend") {
      const { prop } = part.props;
      const bent = prepareCustodyBend(context, part.props, { hold: held.get(prop), model: props.drives?.bending?.model(prop) });
      if (!bent.success) return bent;
      const start = times.get(part.props.start)!;
      const earlier = bends.get(prop);
      bends.set(prop, earlier ? (second) => (second < start ? earlier : bent.value)(second) : bent.value);
      return done;
    }
    if (part.type === "custodyJuggle") {
      const thrown = prepareCustodyJuggle(context, part.props, { held, terminal, close, open(attachment, entered) {
        const next: IHold = { ...entered, index: custody.length };
        custody.push(attachment);
        history.push(next);
        held.set(next.prop, next);
        return next;
      } });
      if (!thrown.success) return thrown;
      throws.push(...thrown.value);
      for (const { prop, caught } of thrown.value) if (!caught) launched.add(prop);
      return done;
    }
    if (part.type === "claim" && part.props.role === "grip") {
      const { entity, site, side, start, end } = part.props;
      const from = times.get(start);
      const until = end === "after" ? row.interval.end : times.get(end);
      if (from === undefined || until === undefined || from > until ||
          from < row.interval.start || until > row.interval.end)
        return motionFailure("motion.custody", "timing", site,
          "an ordered site claim", "The claimed handle has no bound interval.");
      const hold = held.get(entity);
      if (hold?.performer !== performer || !hold.grips.some((g) =>
          g.site === site && (!side || g.side === side) && g.start <= from && g.end >= until))
        return motionFailure("motion.custody", "reference", site,
          "an entered grip on the claimed handle", "A site claim supplies no grip geometry.");
      hold.requiredUntil = Math.max(hold.requiredUntil, until);
      return done;
    }
    if (part.type !== "custodyCarry" && part.type !== "custodyMove" && part.type !== "moveHeld" &&
        part.type !== "custodyCradle" && part.type !== "custodyPlace" && part.type !== "custodyRegrip") return done;
    const prop: string = part.type === "moveHeld" ? part.held.prop : part.props.prop;
    const hold = held.get(prop);
    if (!hold || hold.performer !== performer)
      return motionFailure("motion.custody", "reference", prop, "a prop held by " + performer,
        "The requested operation has no matching hold.");
    if (part.type === "custodyRegrip") {
      const { side, move, start: startName, end: endName } = part.props;
      const start = times.get(startName);
      const stop = times.get(endName);
      if (start === undefined || stop === undefined || row.interval.start > start || start >= stop || stop > row.interval.end)
        return motionFailure("motion.custody", "timing", prop, "ordered regrip instants",
          "The regrip clock is incomplete or reversed.");
      if (move.type !== "twist")
        return motionFailure("motion.custody", "service", move.type, "a rigid hand-and-prop twist",
          "This regrip requires digit repositioning or an exchange solve.", ["move"]);
      if (hold.grips.length !== 1 || hold.grips[0]!.side !== side || hold.grips[0]!.start > start || stop > hold.grips[0]!.end)
        return motionFailure("motion.custody", "conflict", prop, "one holding hand throughout the regrip",
          "The named hand does not hold the prop across the twist.");
      const axisSite = props.sites.get(prop)?.get(move.axis);
      if (!axisSite || Math.abs(move.angle) === Infinity)
        return motionFailure("motion.custody", "affordance", move.axis, "a measured prop axis and finite angle",
          "The twist axis is missing or invalid.", ["move", "axis"]);
      const owner = context.base(performer, { filmSecond: start });
      const entry = owner && heldFrame(hold, owner, start, rigs);
      const endRoot = context.base(performer, { filmSecond: stop, side: "left" })?.root;
      const previous = hold.paths.at(-1);
      if (!owner || !entry || !endRoot)
        return motionFailure("motion.custody", "reference", prop, "measured entry and exit frames",
          "The held prop frame cannot be read for the regrip.");
      if (previous && previous.stop > start)
        return motionFailure("motion.custody", "timing", prop, "non-overlapping prop paths",
          "The regrip overlaps an earlier prop path.");
      const turnX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
      const invAxis = Rigid.inverse(axisSite);
      const composeAxis = Rigid.prepareCompose(axisSite);
      const composeEntry = Rigid.prepareCompose(entry);
      const zero = { x: 0, y: 0, z: 0 };
      const atAngle = (degrees: number): Frame =>
        composeEntry(composeAxis(Rigid.prepareCompose({ position: zero, rotation: turnX(degrees) })(invAxis)));
      const finish = atAngle(move.angle);
      const carried = Rigid.prepareRelative(endRoot)(finish);
      const { share } = Sampling.prepareMinimumJerk();
      hold.paths.push({
        action: row.action, start, stop, kept: [{ start, end: stop }],
        at(second, subject) {
          if (second > stop) return Rigid.prepareCompose(subject.root)(carried);
          if (second <= start) return entry;
          return atAngle(move.angle * share((second - start) / (stop - start)));
        },
      });
      hold.requiredUntil = Math.max(hold.requiredUntil, stop);
      return done;
    }
    if (part.type === "custodyCradle") {
      const rig = rigs.get(performer);
      if (!rig) return motionFailure("motion.custody", "reference", performer, "a measured carrying rig",
        "The supporting hand has no placed skeleton.");
      for (const previous of held.values()) if (previous !== hold && previous.performer === performer &&
          previous.grips.some((g) => g.side !== part.props.crook && g.start < row.interval.end && g.end > row.entry))
        return motionFailure("motion.custody", "conflict", previous.prop, "a free supporting palm",
          "The other hand already holds a prop.");
      return prepareCradle(context, hold, part, rig, contacts);
    }
    if (part.type === "custodyCarry") {
      const { start, end, sides, orientation } = part.props;
      const a = times.get(start), b = times.get(end);
      if (a === undefined || b === undefined || a > b || a < row.interval.start || b > row.interval.end)
        return motionFailure("motion.custody", "timing", prop, "an ordered carry window",
          "The carry window is outside the placed action.");
      if (!sides.length || new Set(sides).size !== sides.length ||
          !sides.every((side: Side) => hold.grips.some((g) => g.side === side && g.start <= a && b <= g.end)))
        return motionFailure("motion.custody", "conflict", prop,
          "distinct hands holding this prop", "The requested carry does not match the grips.");
      if (orientation === "upright") return motionFailure("motion.custody", "service", prop,
        "a level world path", "The moving hand alone cannot guarantee an upright attitude.");
      hold.requiredUntil = Math.max(hold.requiredUntil, b);
      return done;
    }
    if (part.type !== "custodyPlace") return prepareHeldMove(context, hold, part);
    const target = part.props.target;
    const placeStart = times.get(part.props.start);
    const placeEnd = times.get(part.props.end);
    if (target.type === "mount" && (held.has(target.entity) || launched.has(target.entity) ||
        locations.has(target.entity) || (mounted(target.entity) &&
          !(placeStart !== undefined && placeEnd !== undefined &&
            mountRests(target.entity, target.site, placeStart, placeEnd)))))
      return motionFailure("motion.custody", "service", target.entity, "a stationary receiving prop",
        "This placement needs a moving socket trajectory.", ["target", "entity"]);
    const result = preparePlacement(context, hold, part.props);
    if (!result.success) return result;
    const { time, pose } = result.value;
    close(hold, time);
    if (result.value.mount) {
      custody.push({ ...result.value.mount, prop, bone: null, moving: false, interval: { start: time, end: terminal } });
      return done;
    }
    const rests = locations.get(prop) ?? [];
    rests.push({ start: time, end: terminal, pose });
    locations.set(prop, rests);
    return done;
  }

  for (const action of actions) {
    const { row, parts } = action;
    const errors: IAutoMovieCompilerFinding[] = [];
    together = [];
    const stationary = contacts.length && parts.some((part) => (part.type === "entered" ||
      part.type === "enteredStanding" || part.type === "standingEntry") && part.props.require?.stationary)
      ? admitStationary(row, contacts, station) : null;
    const entry = stationary ?? admitHands(action, history, supports, terminal, declarations,
      verifyTakenAfterFit, timing.performers, contacts);
    const within = (error: IAutoMovieCompilerFinding): IAutoMovieCompilerFinding => ({ ...error,
      segments: ["performers", row.performer, "actions", row.action, ...error.segments] });
    if (!entry.success) return refuse(new Set([row]), entry.errors.map(within));
    let dressed: ReadonlySet<IHumanAction.Part> | undefined;
    if (parts.some((p) => p.type === "handFasten" || p.type === "handSeparatingZip" ||
        p.type === "reachThread" || p.type === "reachOverHead" ||
        (p.type === "custodyPlace" && p.props.target.type === "wear") ||
        (p.type === "gripOn" && p.props.place?.target.type === "wear"))) {
      const dressing = prepareDressing({ ...snapshot, timing: { ...timing, humans: [action] } }, {
        actors: new Set(timing.performers), props, rigs, base: base ?? (() => undefined),
        declarations, custody, terminal, driven: driven ??= drivenLimbs(actions),
      }, held);
      if (!dressing.success) return refuse(new Set([row]), dressing.errors);
      const plan = dressing.value;
      // The placement replaces only the previous attachment. Keep earlier
      // grip history for entry tests and trim the wearer's prior bearing.
      for (const [i, prior] of custody.entries()) {
        const next = plan.custody[i]!;
        if (prior === next) continue;
        const hold = held.get(prior.prop);
        if (hold?.index === i) close(hold, next.interval.end);
        for (const [j, contact] of contacts.entries())
          if (contact.kind === "bear" && contact.performer === prior.carrier &&
              contact.counterpart === prior.prop && contact.end > next.interval.end)
            contacts[j] = { ...contact, end: next.interval.end };
        // What is taken off takes its tie along.
        for (const [j, tie] of ties.entries())
          if (tie.prop === prior.prop && tie.end > next.interval.end) ties[j] = { ...tie, end: next.interval.end };
        custody[i] = next;
      }
      custody.push(...plan.custody.slice(custody.length));
      history.push(...plan.holds);
      ties.push(...plan.ties);
      contacts.push(...plan.contacts);
      goals.push(...plan.arms);
      dressed = plan.consumed;
    }
    if (!parts.some((p) => p.type === "gripOn" || p.type === "moveHeld" ||
        p.type === "custodyCradle" || p.type === "custodyLaunch" || p.type === "custodyLoose" ||
        p.type === "custodyGive" || p.type === "custodyReceive" ||
        p.type === "custodyShare" || p.type === "custodyPush" || p.type === "custodyPlace" || p.type === "custodyTransfer" ||
        p.type === "custodyMove" || p.type === "custodyCarry" || p.type === "custodyRegrip" ||
        p.type === "withdraw" || p.type === "custodyBend" || p.type === "custodyJuggle" ||
        (p.type === "claim" && p.props.role === "grip")))
      continue;
    const support = parts.find((p) => p.type === "support");
    const bearing = support?.props.contacts?.find((c) => c.effector.type === "held")?.effector;
    const ride = parts.find((p) => p.type === "ride");
    const seat = ride?.props.posture === "seat" && ride.props.feet ? ride.props.site : undefined;
    const rowing = seat?.type === "site" && seat.entity && timing.entities?.some((item) =>
      item.performer === seat.entity && item.clock.route?.rowing)
      ? { hull: seat.entity, seat: seat.site } : undefined;
    let context: ICustodyAction = {
      rowing,
      bearing: bearing?.type === "held" ? bearing.prop : undefined,
      row, arms, props, rigs, moving, mountRests, base: base ?? (() => undefined),
      times: new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond])),
      mount: (target, filmSecond) => targetMount({ actors: new Set(rigs.keys()), rigs, custody, terminal }, target, { filmSecond }, row.performer),
      resolve(target, entry, prop, owner, time) {
        return resolveFrame(owner, target, (id, site) => {
          const fixed = declarations.get(id);
          if (!fixed || fixed.soft) {
            const actor = props.carrier?.(id, site, { filmSecond: time }, id === owner.id ? owner : undefined);
            if (actor) return { success: true, value: actor };
          }
          const root = id === prop ? entry
            : fixed?.fixed ? fixed.frame
            : (mounted(id) || fixed?.worn) ? resolveAttached(id, time) : undefined;
          const local = site === undefined ? undefined : props.sites.get(id)?.get(site);
          if (!root || (site !== undefined && !local))
            return motionFailure("motion.custody", "reference", site ?? id,
              "an entered prop or fixed support frame", "The requested material frame is not available.");
          const driven = site !== undefined && id !== prop && props.drives?.has(id)
            ? props.drives.at(id, site, { filmSecond: time }, root) : undefined;
          return { success: true, value: driven ?? (local ? Rigid.prepareCompose(root)(local) : root) };
        }, rigs, props);
      },
    };
    if (ride) {
      const bars = prepareHandlebars(context, parts);
      if (bars) {
        handlebars.set(row, bars);
        context = { ...context, handlebars: bars };
      }
    }
    for (const [index, part] of parts.entries()) {
      if (dressed?.has(part)) continue;
      const result = bind(context, part);
      if (!result.success) for (const error of result.errors)
        errors.push(within({ ...error, segments: ["parts", index, "props", ...error.segments] }));
    }
    if (!errors.length) for (const [index, part] of parts.entries()) {
      if (part.type !== "support") continue;
      const bearings = part.props.contacts?.filter((c) => c.effector.type === "held");
      if (!bearings?.length) continue;
      const result = prepareHeldBearing(context, bearings, held);
      if (!result.success) for (const error of result.errors)
        errors.push(within({ ...error, segments: ["parts", index, "props", ...error.segments] }));
    }
    // Only the action that has just been bound can have opened a hold too early.
    if (!errors.length) for (const hold of history) {
      if (hold.requiredUntil > custody[hold.index]!.interval.end)
        errors.push(...motionFailure("motion.custody", "conflict", hold.prop,
          "a grip through the claimed interval", "Release cuts short a carry or handle claim.").errors.map(within));
    }
    if (errors.length) return refuse(new Set([row, ...together]), errors);
  }
  for (const hold of history) {
    // The first place that a hold is to take its prop to may have chosen another grip.
    if (hold.grips[0]!.entered) custody[hold.index] = { ...custody[hold.index]!, frame: Rigid.inverse(hold.grips[0]!.local) };
    publishHold(hold, actions, rigs, arms, contacts);
  }
  arms.sort((a, b) => a.start - b.start);
  const ends = new Map<string, number>();
  for (const arm of arms) {
    const key: string = `${arm.performer.length}:${arm.performer}:${arm.side}`;
    const end = ends.get(key);
    if (end !== undefined && end > arm.start) {
      const { errors } = motionFailure("motion.custody", "conflict", arm.action,
        "a single target per hand", "Two trajectories drive the same grip at once.",
        ["performers", arm.performer, "actions", arm.action]);
      const latest = actions.filter(({ row }) => row.performer === arm.performer && row.action === arm.action &&
        row.entry <= arm.start).at(-1);
      return refuse(latest ? new Set([latest.row]) : arm.performer, errors);
    }
    ends.set(key, arm.end);
  }
  // automovie 2765abcd, motion-compiler/grip/prepareCustodyTransfer. A transfer
  // changes the carrier without moving the object. Use one fitted left limit
  // for both frames, before any following launch reads the mounted object.
  function attach(reader: Reader, settled: Reader.ICustody[]): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    for (const { prop, carrier, site, start, end } of [...transfers.values()].sort((a, b) => a.start - b.start)) {
      const instant: Reader.IInstant = { filmSecond: start, side: "left" };
      const sample = reader.read(instant);
      if (!sample.success) return sample;
      const incoming = sampleProp(reader, sample.value, instant, prop);
      const socket = sampleProp(reader, sample.value, instant, carrier, site);
      if (!incoming || !socket || !("rotation" in incoming) || !("rotation" in socket))
        return motionFailure("motion.custody", "reference", prop, "two oriented frames at transfer",
          "The prop or its receiving socket has no incoming pose.");
      const frame: Frame = Rigid.prepareRelative(socket)(incoming);
      settled.push({ prop, carrier, site, frame, interval: { start, end }, bone: null, moving: false });
    }
    return { success: true, value: null };
  }
  return { success: true, value: { custody, arms, contacts, placed, goals, handlebars, ties, bends, throws, loads,
    regrip(row, owner, keys) {
      const hold = history.find((item) => custody[item.index] === row);
      if (!hold) return { success: true, value: row };
      const chosen = regripEntered({ props, rigs, base: base ?? (() => undefined) }, hold, owner, keys);
      if (!chosen.success) return chosen;
      if (chosen.value) custody[hold.index] = { ...row, frame: Rigid.inverse(hold.grips[0]!.local) };
      return { success: true, value: custody[hold.index]! };
    },
    grip(performer, side, prop, second) {
      const found = history.flatMap((hold) => hold.performer === performer && hold.prop === prop ? hold.grips : [])
        .filter((grip) => grip.side === side && grip.start <= second && second <= grip.end).at(-1);
      return found ? gripFreedom(performer, prop, found, 1) : [];
    },
    settle(chosen) {
      const settled: Reader.ICustody[] = [...custody];
      for (const { index, performer, prop, grips: [grip] } of history) {
        const row = custody[index]!;
        const socket = rigs.get(performer)?.sites.get(row.site)?.frame;
        const [free] = gripFreedom(performer, prop, grip!, 1);
        const moved = free && row.carrier === performer ? chosen(free) : null;
        // The prop stays where it is while the hand turns under it.
        if (moved && socket) settled[index] = { ...row, frame: Rigid.prepareRelative(Rigid.prepareCompose(moved)(socket))(
          Rigid.prepareCompose(socket)(row.frame)) };
      }
      return settled;
    },
    attach: transfers.size ? attach : undefined } };
}
