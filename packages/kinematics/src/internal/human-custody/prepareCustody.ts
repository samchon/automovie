import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { admitStationary } from "../human-action/admitStationary";
import type { IHumanAction } from "../human-action/IHumanAction";
import { resolveFrame } from "../human-action/resolveFrame";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import { prepareCradle } from "../human-cradle/prepareCradle";
import { prepareDressing } from "../human-dressing/prepareDressing";
import { drivenLimbs } from "../human-goals/drivenLimbs";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { admitHands } from "./admitHands";
import type { IArmTrack } from "./IArmTrack";
import type { ICustodyAction } from "./ICustodyAction";
import type { ICustodyPlan } from "./ICustodyPlan";
import type { IHold } from "./IHold";
import { prepareGrasp } from "./prepareGrasp";
import { prepareHeldBearing } from "./prepareHeldBearing";
import { prepareHeldMove } from "./prepareHeldMove";
import { prepareLaunchRelease } from "./prepareLaunchRelease";
import { preparePlacement } from "./preparePlacement";
import { publishHold } from "./publishHold";
import { prepareHandlebars } from "../human-ride/prepareHandlebars";

export function prepareCustody(
  snapshot: IPerformanceSnapshot,
  props: IRetainedProps,
  rigs: Rigs,
  initial: readonly Reader.ICustody[],
  base?: ICustodyAction["base"],
  supports: readonly Reader.IContact[] = [],
  verifyTakenAfterFit = false,
  station?: Parameters<typeof admitStationary>[2],
): IAutoMovieResult<ICustodyPlan, IAutoMovieCompilerFinding, null> {
  const { timing } = snapshot;
  const terminal: number = timing.interval.end;
  const actions: IHumanAction[] = [...(timing.humans ?? [])].sort((a, b) => a.row.entry - b.row.entry);
  const custody: Reader.ICustody[] = [...initial];
  const arms: IArmTrack[] = [];
  const handlebars = new Map<Reader.IAction, NonNullable<ReturnType<typeof prepareHandlebars>>>();
  const goals: IGoalTrack[] = [];
  let driven: ReturnType<typeof drivenLimbs> | undefined;
  const contacts: Reader.IContact[] = [];
  const declarations = new Map(props.declarations.map((prop) => [prop.id, prop]));
  const held = new Map<string, IHold>();
  const history: IHold[] = [];
  const launched = new Set<string>();
  const transfers = new Map<string, {
    prop: string; carrier: string; site: string; start: number; end: number; giver: IHold;
  }>();
  function mounted(prop: string): boolean {
    return transfers.has(prop) || custody.some((row) => row.prop === prop && row.bone === null);
  }
  const locations = new Map<string, { start: number; end: number; pose: Frame }[]>();
  for (const [index, row] of initial.entries()) {
    const hand = declarations.get(row.prop)?.held;
    if (!hand) continue;
    const local = props.sites.get(row.prop)?.get(hand.site);
    if (!local || held.has(row.prop)) return motionFailure("motion.custody", "reference", row.prop,
      "one measured initial grip", "The initial hold is ambiguous or lacks its affordance.");
    const hold: IHold = {
      index, performer: row.carrier, prop: row.prop, paths: [], requiredUntil: row.interval.start,
      grips: [{ ...row.interval, side: hand.side, site: hand.site, local }],
    };
    held.set(row.prop, hold);
    history.push(hold);
  }

  function close(hold: IHold, time: number): void {
    const row = custody[hold.index]!;
    custody[hold.index] = { ...row, interval: { start: row.interval.start, end: time } };
    for (const grip of hold.grips) grip.end = time;
    held.delete(hold.prop);
  }

  function placed(id: string, instant: Reader.IInstant): Frame | null {
    const { filmSecond: t, side } = instant;
    const found = locations.get(id)?.find(({ start, end }) =>
      side === "left" || (side === undefined && t === terminal)
        ? start < t && t <= end : start <= t && t < end);
    return found ? structuredClone(found.pose) : null;
  }

  function moving(target: IAutoMovieMotionFrameTarget | undefined): boolean {
    if (!target || target.type === "world") return false;
    if (target.type === "offset") return moving(target.of);
    if (target.type === "proportional")
      return moving(target.of) || moving(target.toward) || moving(target.x?.from) ||
        moving(target.y?.from) || moving(target.z?.from);
    if (target.type === "root" || target.type === "site" || target.type === "link")
      return target.entity === undefined || !declarations.has(target.entity);
    return true;
  }

  function bind(
    context: ICustodyAction, part: IHumanAction.Part,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const { row, times } = context;
    const { performer } = row;
    const done = { success: true, value: null } as const;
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
      if (!hold || hold.performer !== performer || !hold.grips.every((g) => g.start < time && time <= g.end) ||
          (hold.paths.at(-1)?.stop ?? time) > time || hold.requiredUntil > time)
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
      close(hold, time);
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
      if (!item || item.fixed || item.worn || item.mate || launched.has(prop))
        return motionFailure("motion.custody", "conflict", prop, "one available rigid projectile",
          "The projectile is missing, constrained or already released.");
      const hold = held.get(prop);
      const transfer = transfers.get(prop);
      if (hold) {
        if (!side || hold.performer !== performer || hold.grips.length !== 1 || hold.grips[0]!.side !== side ||
            !(hold.grips[0]!.start < time && time <= hold.grips[0]!.end) || (hold.paths.at(-1)?.stop ?? row.entry) > time)
          return motionFailure("motion.custody", "conflict", prop, "one closing grip on the projectile",
            "The requested release disagrees with the held prop.");
        close(hold, time);
      } else if (transfer) {
        // The hand may open on the launcher after handing the projectile
        // to its mount. It no longer carries the projectile independently.
        if (transfer.start >= time ||
            (side && (transfer.giver.performer !== performer ||
              !transfer.giver.grips.some((grip) => grip.side === side))) ||
            (line?.type === "mouth" && (line.prop !== transfer.carrier || line.site !== transfer.site)))
          return motionFailure("motion.custody", "conflict", prop, "an entered launcher mount",
            "The release does not follow the declared transfer.");
        transfer.end = time;
      } else if (mounted(prop)) {
        const index = custody.findIndex((entry) => entry.prop === prop && entry.bone === null &&
          entry.interval.start < time && time <= entry.interval.end);
        const mount = custody[index];
        if (!mount || (line?.type === "mouth" && (mount.carrier !== line.prop || mount.site !== line.site)))
          return motionFailure("motion.custody", "conflict", prop, "the stated launcher mount",
            "The projectile has no matching attachment.");
        custody[index] = { ...mount, interval: { start: mount.interval.start, end: time } };
      } else if (line?.type === "mouth") {
        if (prop === line.prop || !declarations.has(line.prop) || launched.has(line.prop))
          return motionFailure("motion.custody", "reference", line.prop, "a distinct staged launcher",
            "The projectile cannot follow this launcher.");
        custody.push({ prop, carrier: line.prop, site: line.site, bone: null, moving: false,
          interval: { start: timing.interval.start, end: time },
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } });
      } else if (side)
        return motionFailure("motion.custody", "reference", prop, "an incoming grip",
          "The named hand does not hold the projectile.");
      launched.add(prop);
      return done;
    }
    if (part.type === "custodyLaunch") {
      return prepareLaunchRelease(context, part.props, held, (hold, time) => {
        close(hold, time);
        launched.add(hold.prop);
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
      if (!item || prop === undefined) return motionFailure("motion.custody", "reference", prop ?? null,
        "a staged rigid prop", "The grip does not name a staged prop.");
      if (item.soft || item.tracks?.length || mounted(prop) || item.worn || item.mate || launched.has(prop) ||
          (item.fixed && (take ?? (release === undefined))))
        return motionFailure("motion.custody", "service", prop, "a rigid prop available at the grip",
          "This placement requires a release, material or moving carrier solution.");

      const prior = held.get(prop);
      const rest = locations.get(prop)?.at(-1);
      if (rest && rest.start > row.entry) return motionFailure("motion.custody", "conflict", prop,
        "an established rest before the reach", "The prop is still being placed.");
      const result = prepareGrasp(context, part.props, prior, rest?.pose ?? item.frame, custody, contacts, terminal);
      if (!result.success) return result;
      if (result.value && !prior) {
        if (rest) rest.end = result.value.grips[0]!.start;
        held.set(prop, result.value);
        history.push(result.value);
      }
      return done;
    }
    if (part.type === "custodyShare") {
      const { prop, path, holders, approach, recourse } = part.props;
      const first = path[0];
      if (!first || holders.length < 1 || holders.length > 2 ||
          (approach === "together" && holders.length !== 2) ||
          (holders.length === 2 && holders[0]!.side === holders[1]!.side) ||
          holders.some((g) => (g.subject !== undefined && g.subject !== performer) ||
            (g.freedom && g.freedom.type !== "fixed") || g.end !== undefined) || recourse?.length)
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
      } else if (holders.some((g) => g.start !== undefined))
        return motionFailure("motion.custody", "service", prop, "entered hand contacts",
          "The path has no approach to the named grip.");
      const hold = held.get(prop);
      if (!hold || hold.performer !== performer || hold.grips.length !== holders.length || holders.some((g) =>
          !hold.grips.some((grip) => grip.side === g.side && grip.site === g.site && grip.start <= (approach ? times.get(first.time)! : row.entry))))
        return motionFailure("motion.custody", "reference", prop, "the declared grips",
          "The performer does not hold the shared prop at exactly these sites.");
      return prepareHeldMove(context, hold, part);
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
        part.type !== "custodyCradle" && part.type !== "custodyPlace") return done;
    const prop: string = part.type === "moveHeld" ? part.held.prop : part.props.prop;
    const hold = held.get(prop);
    if (!hold || hold.performer !== performer)
      return motionFailure("motion.custody", "reference", prop, "a prop held by " + performer,
        "The requested operation has no matching hold.");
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
    if (target.type === "mount" && (held.has(target.entity) || mounted(target.entity) ||
        launched.has(target.entity) || locations.has(target.entity)))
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

  const errors: IAutoMovieCompilerFinding[] = [];
  for (const action of actions) {
    const { row, parts } = action;
    const stationary = contacts.length && parts.some((part) => (part.type === "entered" ||
      part.type === "enteredStanding" || part.type === "standingEntry") && part.props.require?.stationary)
      ? admitStationary(row, contacts, station) : null;
    const entry = stationary ?? admitHands(action, history, supports, terminal, declarations,
      verifyTakenAfterFit, timing.performers, contacts);
    if (!entry.success) {
      for (const error of entry.errors) errors.push({ ...error,
        segments: ["performers", row.performer, "actions", row.action, ...error.segments] });
      continue;
    }
    let dressed: ReadonlySet<IHumanAction.Part> | undefined;
    if (parts.some((p) => p.type === "handFasten" || p.type === "handSeparatingZip" ||
        p.type === "reachThread" || p.type === "reachOverHead" ||
        (p.type === "custodyPlace" && p.props.target.type === "wear") ||
        (p.type === "gripOn" && p.props.place?.target.type === "wear"))) {
      const dressing = prepareDressing({ ...snapshot, timing: { ...timing, humans: [action] } }, {
        actors: new Set(timing.performers), props, rigs, base: base ?? (() => undefined),
        declarations, custody, terminal, driven: driven ??= drivenLimbs(actions),
      }, held);
      if (!dressing.success) return dressing;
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
        custody[i] = next;
      }
      custody.push(...plan.custody.slice(custody.length));
      contacts.push(...plan.contacts);
      goals.push(...plan.arms);
      dressed = plan.consumed;
    }
    if (!parts.some((p) => p.type === "gripOn" || p.type === "moveHeld" ||
        p.type === "custodyCradle" || p.type === "custodyLaunch" || p.type === "custodyLoose" ||
        p.type === "custodyShare" || p.type === "custodyPlace" || p.type === "custodyTransfer" ||
        p.type === "custodyMove" || p.type === "custodyCarry" || (p.type === "claim" && p.props.role === "grip")))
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
      row, arms, props, rigs, moving, base: base ?? (() => undefined),
      times: new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond])),
      resolve(target, entry, prop, owner, time) {
        return resolveFrame(owner, target, (id, site) => {
          const fixed = declarations.get(id);
          if (!fixed) {
            const actor = props.carrier?.(id, site, { filmSecond: time }, id === owner.id ? owner : undefined);
            if (actor) return { success: true, value: actor };
          }
          const root = id === prop ? entry : fixed?.fixed ? fixed.frame : undefined;
          const local = site === undefined ? undefined : props.sites.get(id)?.get(site);
          if (!root || (site !== undefined && !local))
            return motionFailure("motion.custody", "reference", site ?? id,
              "an entered prop or fixed support frame", "The requested material frame is not available.");
          return { success: true, value: local ? Rigid.prepareCompose(root)(local) : root };
        }, rigs, props);
      },
    };
    if (ride && !rowing) {
      const bars = prepareHandlebars(context, parts);
      if (bars) {
        handlebars.set(row, bars);
        context = { ...context, handlebars: bars };
      }
    }
    const before: number = errors.length;
    for (const [index, part] of parts.entries()) {
      if (dressed?.has(part)) continue;
      const result = bind(context, part);
      if (!result.success) for (const error of result.errors)
        errors.push({ ...error, segments: ["performers", row.performer, "actions", row.action,
          "parts", index, "props", ...error.segments] });
    }
    if (errors.length === before) for (const [index, part] of parts.entries()) {
      if (part.type !== "support") continue;
      const bearings = part.props.contacts?.filter((c) => c.effector.type === "held");
      if (!bearings?.length) continue;
      const result = prepareHeldBearing(context, bearings, held);
      if (!result.success) for (const error of result.errors)
        errors.push({ ...error, segments: ["performers", row.performer, "actions", row.action,
          "parts", index, "props", ...error.segments] });
    }
  }
  for (const hold of history) {
    if (hold.requiredUntil > custody[hold.index]!.interval.end)
      errors.push(...motionFailure("motion.custody", "conflict", hold.prop,
        "a grip through the claimed interval", "Release cuts short a carry or handle claim.").errors);
  }
  if (errors.length) return { success: false, value: null, errors };
  for (const hold of history) publishHold(hold, actions, arms, contacts);
  arms.sort((a, b) => a.start - b.start);
  const ends = new Map<string, number>();
  for (const arm of arms) {
    const key: string = JSON.stringify([arm.performer, arm.side]);
    const end = ends.get(key);
    if (end !== undefined && end > arm.start) return motionFailure("motion.custody", "conflict", arm.action,
      "a single target per hand", "Two trajectories drive the same grip at once.");
    ends.set(key, arm.end);
  }
  // automovie 2765abcd, motion-compiler/grip/prepareCustodyTransfer. A transfer
  // changes the carrier without moving the object. Use one fitted left limit
  // for both frames, before any following launch reads the mounted object.
  function attach(reader: Reader): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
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
      custody.push({ prop, carrier, site, frame, interval: { start, end }, bone: null, moving: false });
    }
    return { success: true, value: null };
  }
  return { success: true, value: { custody, arms, contacts, placed, goals, handlebars,
    attach: transfers.size ? attach : undefined } };
}
