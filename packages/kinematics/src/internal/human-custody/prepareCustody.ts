import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { admitStationary } from "../human-action/admitStationary";
import { resolveFrame } from "../human-action/resolveFrame";
import { prepareCradle } from "../human-cradle/prepareCradle";
import { measureOverHeadClearance } from "../human-dressing/measureOverHeadClearance";
import { prepareDressing } from "../human-dressing/prepareDressing";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { drivenLimbs } from "../human-goals/drivenLimbs";
import { prepareAxisWrist } from "../human-held-reach/prepareAxisWrist";
import { propMaterial } from "../human-held-reach/propMaterial";
import { shaftOpening } from "../human-held-reach/shaftOpening";
import { surfaceSpin } from "../human-held-reach/surfaceSpin";
import { prepareHandlebars } from "../human-ride/prepareHandlebars";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import type { IArmTrack } from "./IArmTrack";
import type { ICustodyAction } from "./ICustodyAction";
import type { ICustodyPlan } from "./ICustodyPlan";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import type { IPushPath } from "./IPushPath";
import { admitHands } from "./admitHands";
import { heldFrame } from "./heldFrame";
import { prepareGrasp } from "./prepareGrasp";
import { prepareHandover } from "./prepareHandover";
import { prepareHeldBearing } from "./prepareHeldBearing";
import { prepareHeldMove } from "./prepareHeldMove";
import { prepareLaunchRelease } from "./prepareLaunchRelease";
import { prepareMaterialGrip } from "./prepareMaterialGrip";
import { preparePlacement } from "./preparePlacement";
import { preparePush } from "./preparePush";
import { prepareSharedCarry } from "./prepareSharedCarry";
import { publishHold } from "./publishHold";

export function prepareCustody(
  snapshot: IPerformanceSnapshot,
  props: IRetainedProps,
  rigs: Rigs,
  initial: readonly Reader.ICustody[],
  base?: ICustodyAction["base"],
  supports: readonly Reader.IContact[] = [],
  verifyTakenAfterFit = false,
  station?: Parameters<typeof admitStationary>[2],
  visit?: IGoalContext["visit"],
): IAutoMovieResult<ICustodyPlan, IAutoMovieCompilerFinding, null> {
  const { timing } = snapshot;
  const terminal: number = timing.interval.end;
  const actions: IHumanAction[] = [...(timing.humans ?? [])].sort(
    (a, b) => a.row.entry - b.row.entry,
  );
  const custody: Reader.ICustody[] = [...initial];
  const arms: IArmTrack[] = [];
  const handlebars = new Map<Reader.IAction, NonNullable<ReturnType<typeof prepareHandlebars>>>();
  const goals: IGoalTrack[] = [];
  const solvedSpins = new Map<object, number>();
  let driven: ReturnType<typeof drivenLimbs> | undefined;
  const contacts: Reader.IContact[] = [];
  const declarations = new Map(
    props.declarations.map((prop) => [prop.id, prop]),
  );
  const held = new Map<string, IHold>();
  const shared = new Set<IHumanAction.Part>();
  const history: IHold[] = [];
  const launched = new Set<string>();
  const transfers = new Map<string, {
    prop: string; carrier: string; site: string; start: number; end: number; giver?: IHold;
  }>();
  function mounted(prop: string): boolean {
    return transfers.has(prop) ||
      custody.some((row) => row.prop === prop && row.bone === null);
  }
  const pushes = new Map<string, IPushPath[]>();
  const locations = new Map<string, { start: number; end: number; pose: Frame }[]>();
  for (const [index, row] of initial.entries()) {
    const hand = declarations.get(row.prop)?.held;
    if (!hand) continue;
    const local = props.sites.get(row.prop)?.get(hand.site);
    if (!local || held.has(row.prop)) return motionFailure("motion.custody", "reference", row.prop,
      "one measured initial grip", "The initial hold is ambiguous or lacks its affordance.");
    const hold: IHold = {
      index,
      performer: row.carrier,
      prop: row.prop,
      paths: [],
      requiredUntil: row.interval.start,
      grips: [{ ...row.interval, side: hand.side, site: hand.site, local }],
    };
    held.set(row.prop, hold);
    history.push(hold);
  }

  function resolveAttached(
    id: string,
    second: number,
    seen: Set<string> = new Set(),
  ): Frame | undefined {
    if (seen.has(id)) return undefined;
    seen.add(id);
    const active = custody.find((row) => row.prop === id && !row.moving &&
      row.interval.start <= second && (row.interval.end > second || (second === terminal && row.interval.end === second)));
    if (!active) {
      const rest = locations.get(id)?.at(-1);
      return rest && rest.start <= second
        ? rest.pose
        : declarations.get(id)?.frame;
    }
    if (active.bone !== null) {
      const carrier = base?.(active.carrier, { filmSecond: second });
      const bone = carrier?.bones?.[Index[active.bone]];
      if (!carrier || !bone) return undefined;
      return Rigid.prepareCompose(Rigid.prepareCompose(carrier.root)(Rigid.bone(bone)))(
        active.frame,
      );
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

  function mountRests(
    carrier: string,
    site: string,
    start: number,
    end: number,
    seen: Set<string> = new Set(),
  ): boolean {
    if (
      seen.has(carrier) ||
      held.has(carrier) ||
      launched.has(carrier) ||
      locations.has(carrier)
    )
      return false;
    seen.add(carrier);
    const decl = declarations.get(carrier);
    if (!decl || decl.held || decl.worn || decl.mate || decl.tracks?.length)
      return false;
    if (
      props.drives?.has(carrier) &&
      !props.drives.rests?.(carrier, site, { start, end })
    )
      return false;
    const active = custody.find((row) => row.prop === carrier && row.bone === null && !row.moving &&
      row.interval.start <= start && row.interval.end >= end);
    if (!active) return !mounted(carrier);
    return mountRests(active.carrier, active.site, start, end, seen);
  }

  function close(hold: IHold, time: number): void {
    const row = custody[hold.index]!;
    custody[hold.index] =
      { ...row, interval: { start: row.interval.start, end: time } };
    for (const grip of hold.grips) grip.end = time;
    held.delete(hold.prop);
  }

  function placed(id: string, instant: Reader.IInstant): Frame | null {
    const { filmSecond: t, side } = instant;
    const push = pushes.get(id)?.find(({ start, end }) =>
      side === "left" || (side === undefined && t === terminal)
        ? start < t && t <= end
        : start <= t && t < end,
    );
    if (push) return structuredClone(push.at(t));
    const found = locations.get(id)?.find(({ start, end }) =>
      side === "left" || (side === undefined && t === terminal)
        ? start < t && t <= end
        : start <= t && t < end,
    );
    return found ? structuredClone(found.pose) : null;
  }

  function moving(target: IAutoMovieMotionFrameTarget | undefined): boolean {
    if (!target || target.type === "world") return false;
    if (target.type === "offset") return moving(target.of);
    if (target.type === "proportional")
      return moving(target.of) || moving(target.toward) || moving(target.x?.from) ||
        moving(target.y?.from) || moving(target.z?.from);
    if (
      target.type === "root" ||
      target.type === "site" ||
      target.type === "link"
    ) {
      if (target.entity === undefined) return true;
      const decl = declarations.get(target.entity);
      return !decl ||
        decl.worn !== undefined ||
        mounted(target.entity) ||
        held.has(target.entity);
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
          launched.has(carrier) || (item.fixed &&
            part.props.contact !== "palm") ||
          (paths.at(-1)?.release ??
            -Infinity) > row.entry || (prior &&
            prior.start > row.entry) ||
          [...held.values()].some((hold) => hold.performer === performer &&
            handles.some(({ side }) => hold.grips.some((g) => g.side === side))))
        return motionFailure("motion.custody", "conflict", carrier, "an available carrier and free hands",
          "The carrier or its operating hands have another owner.");
      const result = preparePush(
        context,
        part.props,
        prior?.pose ?? item.frame,
        contacts,
      );
      if (!result.success) return result;
      const path = result.value;
      if (prior) prior.end = path.start;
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
      if (
        !declarations.has(to.entity) ||
        !props.sites.get(to.entity)?.has(to.site)
      )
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
          custody[mountedIndex] =
            { ...prev, interval: { start: prev.interval.start, end: time } };
        }
      }
      transfers.set(prop, {
        prop,
        carrier: to.entity,
        site: to.site,
        start: time,
        end: terminal,
        giver: hold,
      });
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
      if (
        !item ||
        item.fixed ||
        ((item.worn ||
        item.mate) &&
        !hold &&
        !transfer) ||
        launched.has(prop)
      )
        return motionFailure("motion.custody", "conflict", prop, "one available rigid projectile",
          "The projectile is missing, constrained or already released.");
      if (hold) {
        if (!side || hold.performer !== performer || hold.grips.length !== 1 || hold.grips[0]!.side !== side ||
            hold.grips[0]!.start >= time || time > hold.grips[0]!.end || (hold.paths.at(-1)?.stop ??
              row.entry) > time)
          return motionFailure("motion.custody", "conflict", prop, "one closing grip on the projectile",
            "The requested release disagrees with the held prop.");
        close(hold, time);
      } else if (transfer) {
        // The hand may open on the launcher after handing the projectile
        // to its mount. It no longer carries the projectile independently.
        if (transfer.start >= time ||
            (side && (!transfer.giver || transfer.giver.performer !== performer ||
              !transfer.giver.grips.some((grip) => grip.side === side))) ||
            (line?.type === "mouth" &&
              (line.prop !== transfer.carrier ||
              line.site !== transfer.site)))
          return motionFailure("motion.custody", "conflict", prop, "an entered launcher mount",
            "The release does not follow the declared transfer.");
        transfer.end = time;
      } else if (mounted(prop)) {
        const index = custody.findIndex((entry) => entry.prop === prop && entry.bone === null &&
          entry.interval.start < time && time <= entry.interval.end);
        const mount = custody[index];
        if (
          !mount ||
          (line?.type === "mouth" &&
          (mount.carrier !== line.prop ||
          mount.site !== line.site))
        )
          return motionFailure("motion.custody", "conflict", prop, "the stated launcher mount",
            "The projectile has no matching attachment.");
        custody[index] =
          { ...mount, interval: { start: mount.interval.start, end: time } };
      } else if (line?.type === "mouth") {
        if (
          prop === line.prop ||
          !declarations.has(line.prop) ||
          launched.has(line.prop)
        )
          return motionFailure("motion.custody", "reference", line.prop, "a distinct staged launcher",
            "The projectile cannot follow this launcher.");
        custody.push({
          prop,
          carrier: line.prop,
          site: line.site,
          bone: null,
          moving: false,
          interval: { start: timing.interval.start, end: time },
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        });
      } else if (side)
        return motionFailure("motion.custody", "reference", prop, "an incoming grip",
          "The named hand does not hold the projectile.");
      launched.add(prop);
      return done;
    }
    if (part.type === "custodyLaunch") {
      return prepareLaunchRelease(context, part.props, held, (
        hold,
        time,
        caught,
      ) => {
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
      });
    }
    if (part.type === "gripOn") {
      const { target, side, take, release } = part.props;
      const prop = target.entity;
      const item = prop === undefined ? undefined : declarations.get(prop);
      for (const other of held.values()) {
        if (
          other.performer === performer &&
          other.grips.some((g) => g.side === side)
        )
          return motionFailure("motion.custody", "conflict", prop ?? null, "a free hand",
            "The hand already grips " + other.prop + ".");
      }
      // A handle on another performer follows that body by default.
      // Only staged props may transfer to the gripping hand.
      if (
        !item &&
        prop &&
        prop !== performer &&
        take !== true &&
        timing.performers.includes(prop)
      ) {
        // The paired contact solver follows an articulated partner directly.
        if (rigs.get(prop)?.human) return done;
        const at = props.carrier?.(prop, undefined, { filmSecond: row.entry });
        if (!at) return motionFailure("motion.custody", "reference", prop, "an independent handle carrier",
          "No placement is available for the moving station.");
        const grasp = prepareGrasp(
          context,
          { ...part.props, take: false },
          undefined,
          at,
          custody,
          contacts,
          context.rowing?.hull === prop || context.handlebars?.id === prop
            ? row.interval.end
            : terminal,
        );
        return grasp.success ? done : grasp;
      }
      // A non-taking site grip on the performer's own body routes to self-body
      // hand contact in prepareGoals without transferring rigid prop custody.
      if (
        !item &&
        target.type === "site" &&
        (!prop ||
        prop === performer) &&
        take !== true
      ) {
        return done;
      }
      if (!item || prop === undefined) return motionFailure("motion.custody", "reference", prop ?? null,
        "a staged rigid prop", "The grip does not name a staged prop.");
      if (target.type === "material")
        return prepareMaterialGrip(context, part.props, item, contacts, terminal);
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
      const initialFrame = attached >= 0
        ? resolveAttached(prop, closeTime!)
        : (rest?.pose ?? item.frame);
      if (!initialFrame) return motionFailure("motion.custody", "reference", prop,
        "a measured placement at closure", "The attached prop has no available frame at closure.");
      // A continuing grip switches from the stationary carrier to the driven
      // one at the next handle window. Never leave two owners on the hand.
      const continuation = target.type === "site" && take === false && release === undefined && closeTime !== undefined
        ? actions.find(({ row: next, parts }) => next.performer === performer && next.entry >= closeTime &&
          parts.some((p) => p.type === "custodyPush" && p.props.carrier === prop &&
            p.props.handles.some((h) => h.side === side && h.site === target.site))) : undefined;
      const push = continuation?.parts.find(
        (p) => p.type === "custodyPush" && p.props.carrier === prop,
      );
      const until = push?.type === "custodyPush"
        ? continuation?.row.instants.find((i) => i.name === push.props.start)?.filmSecond
        : undefined;
      const result = prepareGrasp(
        context,
        part.props,
        prior,
        initialFrame,
        custody,
        contacts,
        until ?? terminal,
      );
      if (!result.success) return result;
      if (result.value && !prior) {
        if (attached >= 0) {
          const prev = custody[attached]!;
          custody[attached] =
            { ...prev, interval: { start: prev.interval.start, end: result.value.grips[0]!.start } };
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
      return motionFailure(
        "motion.custody",
        "conflict",
        prop ?? row.action,
        "a matching giver for the handover",
        "No partner offers this prop at the handover.",
      );
    }
    if (part.type === "custodyGive") {
      if (shared.has(part)) return done;
      const prop = part.props.prop;
      const hold = prop === undefined ? undefined : held.get(prop);
      if (!hold || hold.performer !== performer) {
        return motionFailure(
          "motion.custody",
          "reference",
          prop ?? row.action,
          "a prop held by " + performer,
          "The handover has no matching incoming hold.",
        );
      }
      let match: { row: Reader.IAction; part: Extract<IHumanAction.Part, { type: "custodyReceive" }> } | undefined;
      for (const other of actions) {
        if (other.row.performer === performer) continue;
        for (const candidate of other.parts) {
          if (
            candidate.type === "custodyReceive" &&
            candidate.props.prop === prop &&
            !shared.has(candidate)
          ) {
            match = { row: other.row, part: candidate };
            break;
          }
        }
        if (match) break;
      }
      if (!match) {
        return motionFailure(
          "motion.custody",
          "conflict",
          prop ?? row.action,
          "a matching receiver for the handover",
          "No partner receives this prop at the handover.",
        );
      }
      shared.add(part);
      shared.add(match.part);
      const handed = prepareHandover(
        context,
        part,
        match.row,
        match.part,
        hold,
        custody,
        close,
        terminal,
      );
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
      if (
        holders.some((g) => g.subject !== undefined && g.subject !== performer)
      ) {
        if (
          held.has(prop) ||
          mounted(prop) ||
          launched.has(prop) ||
          locations.has(prop)
        )
          return motionFailure("motion.custody", "conflict", prop, "an independent shared load",
            "The shared load is already in custody.");
        const plan = prepareSharedCarry(
          context,
          part,
          actions,
          history,
          custody.length,
          terminal,
        );
        if (!plan.success) return plan;
        for (const item of plan.value.consumed) shared.add(item);
        custody.push(plan.value.custody);
        history.push(...plan.value.holds);
        held.set(prop, plan.value.holds[0]!);
        return done;
      }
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
          const result = bind(context, {
            type: "gripOn",
            props: {
              side: grip.side,
              target: { type: "site", entity: prop, site: grip.site },
              time: first.time,
              take: true,
            },
          });
          if (!result.success) return result;
        }
      } else if (holders.some((g) => g.start !== undefined))
        return motionFailure("motion.custody", "service", prop, "entered hand contacts",
          "The path has no approach to the named grip.");
      const hold = held.get(prop);
      if (!hold || hold.performer !== performer || hold.grips.length !== holders.length || holders.some((
        g,
      ) =>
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
        part.type !== "custodyCradle" && part.type !== "custodyPlace" && part.type !== "custodyRegrip") return done;
    const prop: string = part.type === "moveHeld"
      ? part.held.prop
      : part.props.prop;
    const hold = held.get(prop);
    if (!hold || hold.performer !== performer)
      return motionFailure("motion.custody", "reference", prop, "a prop held by " + performer,
        "The requested operation has no matching hold.");
    if (part.type === "custodyRegrip") {
      const { side, move, start: startName, end: endName } = part.props;
      const start = times.get(startName);
      const stop = times.get(endName);
      if (
        start === undefined ||
        stop === undefined ||
        row.interval.start > start ||
        start >= stop ||
        stop > row.interval.end
      )
        return motionFailure("motion.custody", "timing", prop, "ordered regrip instants",
          "The regrip clock is incomplete or reversed.");
      if (move.type !== "twist")
        return motionFailure("motion.custody", "service", move.type, "a rigid hand-and-prop twist",
          "This regrip requires digit repositioning or an exchange solve.", ["move"]);
      if (
        hold.grips.length !== 1 ||
        hold.grips[0]!.side !== side ||
        hold.grips[0]!.start > start ||
        stop > hold.grips[0]!.end
      )
        return motionFailure("motion.custody", "conflict", prop, "one holding hand throughout the regrip",
          "The named hand does not hold the prop across the twist.");
      const axisSite = props.sites.get(prop)?.get(move.axis);
      if (!axisSite || Math.abs(move.angle) === Infinity)
        return motionFailure("motion.custody", "affordance", move.axis, "a measured prop axis and finite angle",
          "The twist axis is missing or invalid.", ["move", "axis"]);
      const owner = context.base(performer, { filmSecond: start });
      const entry = owner && heldFrame(hold, owner, start, rigs);
      const endRoot = context.base(performer, {
        filmSecond: stop,
        side: "left",
      })?.root;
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
        composeEntry(
          composeAxis(
            Rigid.prepareCompose({ position: zero, rotation: turnX(degrees) })(
              invAxis,
            ),
          ),
        );
      const finish = atAngle(move.angle);
      const carried = Rigid.prepareRelative(endRoot)(finish);
      const { share } = Sampling.prepareMinimumJerk();
      hold.paths.push({
        action: row.action,
        start,
        stop,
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
      if (
        a === undefined ||
        b === undefined ||
        a > b ||
        a < row.interval.start ||
        b > row.interval.end
      )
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
    if (part.type !== "custodyPlace")
      return prepareHeldMove(context, hold, part);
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
    const { time, pose, refinedLocal } = result.value;
    if (refinedLocal)
      custody[hold.index] =
        { ...custody[hold.index]!, frame: Rigid.inverse(refinedLocal) };
    close(hold, time);
    if (result.value.mount) {
      custody.push({
        ...result.value.mount,
        prop,
        bone: null,
        moving: false,
        interval: { start: time, end: terminal },
      });
      return done;
    }
    const rests = locations.get(prop) ?? [];
    rests.push({ start: time, end: terminal, pose });
    locations.set(prop, rests);
    return done;
  }

  const errors: IAutoMovieCompilerFinding[] = [];
  for (const [actionIndex, action] of actions.entries()) {
    const { row, parts } = action;
    // The errors of a later action may only follow from those of this one.
    if (errors.length) break;
    visit?.(row);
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
      const dressing = prepareDressing(
        { ...snapshot, timing: { ...timing, humans: [action] } },
        {
          actors: new Set(timing.performers),
          props,
          rigs,
          base: base ?? (() => undefined),
          declarations,
          custody,
          terminal,
          driven: driven ??= drivenLimbs(actions, rigs),
        },
        held,
      );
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
        p.type === "custodyGive" || p.type === "custodyReceive" ||
        p.type === "custodyShare" || p.type === "custodyPush" || p.type === "custodyPlace" || p.type === "custodyTransfer" ||
        p.type === "custodyMove" || p.type === "custodyCarry" || p.type === "custodyRegrip" ||
        (p.type === "claim" && p.props.role === "grip")))
      continue;
    const support = parts.find((p) => p.type === "support");
    const bearing = support?.props.contacts?.find(
      (c) => c.effector.type === "held",
    )?.effector;
    const ride = parts.find((p) => p.type === "ride");
    const seat = ride?.props.posture === "seat" && ride.props.feet
      ? ride.props.site
      : undefined;
    const rowing = seat?.type === "site" && seat.entity && timing.entities?.some((
      item,
    ) =>
      item.performer === seat.entity && item.clock.route?.rowing)
      ? { hull: seat.entity, seat: seat.site } : undefined;
    let context: ICustodyAction = {
      rowing,
      bearing: bearing?.type === "held" ? bearing.prop : undefined,
      row, arms, solvedSpins, props, rigs, moving, mountRests, base: base ?? (() => undefined),
      times: new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond])),
      futureKeys(prop, side, carryLocal) {
        const out: IFrameKey[] = [];
        const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        let carrying = carryLocal;
        for (let i = actionIndex + 1; i < actions.length; ++i) {
          const next = actions[i]!;
          if (next.row.performer !== row.performer) continue;
          const nextTimes = new Map(next.row.instants.map((
            { name, filmSecond },
          ) => [name, filmSecond]));
          if (carrying && !next.parts.some((p) => (p.type === "custodyMove" || p.type === "custodyPlace" ||
              p.type === "custodyTransfer" || p.type === "custodyLaunch" || p.type === "custodyLoose") &&
              p.props.prop === prop) && next.parts.some((p) => p.type === "support" || p.type === "gripDriveTool")) {
            const t = next.row.interval.end;
            const actor = base?.(row.performer, { filmSecond: t, side: "left" }) ?? base?.(row.performer, { filmSecond: t });
            if (actor) {
              const place = Rigid.prepareCompose(actor.root);
              out.push({ time: t, pose: place(carrying.pose),
                carrySocket: carrying.carrySocket && place(carrying.carrySocket) });
            }
          }
          for (const part of next.parts) {
            if (part.type === "custodyMove" && part.props.prop === prop) {
              carrying = undefined;
              const { frame, path } = part.props;
              const isRoot = frame.type === "root" && (!frame.entity || frame.entity === row.performer);
              if (frame.type !== "world" && !isRoot) continue;
              const composeWorld = frame.type === "world" ? Rigid.prepareCompose(frame.transform) : undefined;
              for (const key of path) {
                if ("type" in key.pose) continue;
                const t = nextTimes.get(key.time);
                if (t === undefined) continue;
                if (composeWorld)
                  out.push({ time: t, pose: composeWorld(key.pose) });
                else {
                  const actor = base?.(row.performer, { filmSecond: t });
                  if (actor)
                    out.push({ time: t, pose: Rigid.prepareCompose(actor.root)(key.pose) });
                }
              }
            } else if (part.type === "reachArm" && part.props.side === side) {
              const [first, second] = part.props.stages;
              if (first?.type === "goal" && first.goal.effector.type === "held" &&
                  first.goal.effector.prop === prop && first.goal.effector.site !== undefined &&
                  !moving(first.goal.target)) {
                const t = nextTimes.get(first.start);
                const actor = t === undefined ? undefined : base?.(row.performer, { filmSecond: t });
                const tipSite = props.sites.get(prop)?.get(first.goal.effector.site);
                if (t !== undefined && actor && tipSite) {
                  const resolved = context.resolve(first.goal.target, origin, prop, actor, t);
                  if (resolved.success) {
                    const align = first.goal.align ?? (first.goal.target.type === "site" ? "contact" : "frame");
                    const placed = first.goal.offset ? Rigid.prepareCompose(resolved.value)(first.goal.offset) : resolved.value;
                    const { effector } = first.goal;
                    if (
                      effector.type === "held" && effector.axis && !effector.axis.edge && carrying && !carrying.carrySocket
                    ) {
                      // A shaft with no edge specifies a direction, not a full
                      // working frame. Transport its entered roll exactly as
                      // the trace binding does, in the prop's own coordinates.
                      const local = propMaterial(effector, props.sites.get(prop), []);
                      if (local.success && local.value) {
                        const path = second?.type === "stroke" && second.stroke.type === "trace" ? second.stroke.path : undefined;
                        const offset = first.goal.offset;
                        if (
                          path?.type === "circle" && path.opening && typeof path.radius === "number"
                        ) {
                          const rim = context.resolve(path.opening, origin, prop, actor, t);
                          if (!rim.success) continue;
                          const opening = shaftOpening(props, effector, path.opening, resolved.value, rim.value, path.radius);
                          if (opening.status !== "admitted") continue;
                          const carried = Rigid.prepareCompose(actor.root)(carrying.pose);
                          const xAxis = Q.rotateVector(resolved.value.rotation, { x: path.radius, y: 0, z: 0 });
                          const zAxis = Q.rotateVector(resolved.value.rotation, { x: 0, y: 0, z: path.radius });
                          const posesAt = (deg: number): readonly Frame[] => {
                            const off = opening.offsetAt(deg);
                            const via = Q.rotateVector(off.rotation, { x: 0, y: 0, z: 1 }).y < 0
                              ? Q.rotateVector(resolved.value.rotation, { x: 0, y: -1, z: 0 }) : undefined;
                            const baseProp = prepareAxisWrist(local.value!, carried, via)(Rigid.prepareCompose(resolved.value)(off));
                            return [
                              { position: V.add(baseProp.position, xAxis), rotation: baseProp.rotation },
                              { position: V.add(baseProp.position, zAxis), rotation: baseProp.rotation },
                              { position: V.subtract(baseProp.position, xAxis), rotation: baseProp.rotation },
                              { position: V.subtract(baseProp.position, zAxis), rotation: baseProp.rotation },
                            ];
                          };
                          const midDeg = (opening.minInclinationDeg + opening.maxInclinationDeg) / 2;
                          out.push({
                            time: t,
                            pose: posesAt(midDeg)[0]!,
                            opening: { stage: second, minDeg: opening.minInclinationDeg, maxDeg: opening.maxInclinationDeg, posesAt },
                          });
                          continue;
                        }
                        const via = second?.type === "stroke" && second.stroke.type === "trace" &&
                          second.stroke.path.type === "circle" && offset &&
                          Q.rotateVector(offset.rotation, { x: 0, y: 0, z: 1 }).y < 0
                          ? Q.rotateVector(resolved.value.rotation, { x: 0, y: -1, z: 0 }) : undefined;
                        const carried = Rigid.prepareCompose(actor.root)(carrying.pose);
                        out.push({ time: t, pose: prepareAxisWrist(local.value, carried, via)(offset ? Rigid.prepareCompose(resolved.value)(offset) : placed) });
                        continue;
                      }
                    }
                    const face: Frame = align === "frame" ? placed
                      : { position: placed.position, rotation: Q.multiply(placed.rotation, { x: 0, y: 0, z: 1, w: 0 }) };
                    const parent = Rigid.prepareParent(tipSite);
                    const freedom = first.goal.freedom ?? (align === "contact" ? surfaceSpin(props, first.goal.effector) : undefined);
                    if (
                      freedom?.type === "slab" && !freedom.of && V.length(freedom.normal) > 0
                    ) {
                      const from = freedom.turn?.from ?? -180, to = freedom.turn?.to ?? 180;
                      const bias = freedom.bias ?? Math.min(to, Math.max(from, 0));
                      const spin = Q.prepareAxisAngle(V.normalize(freedom.normal));
                      const isTwist = second?.type === "stroke" && second.stroke.type === "twist" &&
                        Math.abs(second.stroke.angle) !== Infinity;
                      const sweep = isTwist
                        ? [0, second.stroke.angle / 2, second.stroke.angle].map(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 }))
                        : [Q.identity()];
                      const poses = (degrees: number) => {
                        const rotation = Q.multiply(face.rotation, spin(-degrees));
                        return sweep.map((turn) => parent({ position: face.position, rotation: Q.multiply(rotation, turn) }));
                      };
                      out.push({ time: t, pose: parent(face), spin: { stage: first, from, to, bias, poses } });
                      continue;
                    }
                    out.push({ time: t, pose: parent(face) });
                    if (
                      second?.type === "stroke" && second.stroke.type === "twist" && Math.abs(second.stroke.angle) !== Infinity
                    ) {
                      const normal = Q.rotateVector(face.rotation, { x: 0, y: 1, z: 0 });
                      const half = Q.prepareAxisAngle(normal)(second.stroke.angle);
                      out.push({ time: t, pose: Rigid.prepareParent(tipSite)({
                        position: face.position, rotation: Q.multiply(half, face.rotation),
                      }) });
                    }
                  }
                }
              }
            } else if (part.type === "custodyPlace" && part.props.prop === prop) {
              if (
                part.props.side === side && part.props.target.type === "rest" && !moving(part.props.target.on)
              ) {
                const t = nextTimes.get(part.props.time);
                const actor = t === undefined ? undefined : base?.(row.performer, { filmSecond: t });
                if (t !== undefined && actor) {
                  const resolved = context.resolve(part.props.target.on, origin, prop, actor, t);
                  if (resolved.success) {
                    const landing = resolved.value;
                    const viaSite = part.props.via ? props.sites.get(prop)?.get(part.props.via) : undefined;
                    const placeAt = (frame: Frame): Frame => viaSite ? Rigid.prepareParent(viaSite)(frame) : frame;
                    const slab = part.props.freedom && part.props.freedom !== "preferred" &&
                      part.props.freedom.type === "slab" ? part.props.freedom : undefined;
                    if (slab && (!slab.of || slab.of.type === "world")) {
                      const rawAxis = Q.rotateVector(
                        slab.of?.type === "world" ? slab.of.transform.rotation : landing.rotation,
                        slab.normal,
                      );
                      const axisLen = V.length(rawAxis);
                      // Detect overflow in vector length arithmetic.
                      if (axisLen > 0 && axisLen !== Infinity) {
                        const axis = V.scale(rawAxis, 1 / axisLen);
                        const turnAxis = Q.prepareAxisAngle(axis);
                        const from = slab.turn?.from ?? -180;
                        const to = slab.turn?.to ?? 180;
                        const bias = slab.bias ?? Math.min(to, Math.max(from, 0));
                        out.push({
                          time: t,
                          pose: placeAt(landing),
                          spin: {
                            stage: part.props,
                            from,
                            to,
                            bias,
                            poses: (deg: number) => [placeAt({
                              position: landing.position,
                              rotation: Q.multiply(turnAxis(deg), landing.rotation),
                            })],
                          },
                        });
                        return out;
                      }
                    }
                    out.push({ time: t, pose: placeAt(landing) });
                  }
                }
              }
              return out;
            } else if (
              part.type === "reachOverHead" && part.props.prop === prop
            ) {
              carrying = undefined;
              const p = part.props;
              const isNeckLoop = "type" in p && p.type === "neckLoop";
              const wearSite = "type" in p ? "wear" : p.wear;
              const wearerId = p.partner ?? next.row.performer;
              const targetSite = isNeckLoop ? "nape" : "crown";
              const liftedT = nextTimes.get(p.times.lifted);
              const placedT = nextTimes.get(p.times.placed);
              const placedActor = placedT === undefined ? undefined : base?.(row.performer, { filmSecond: placedT });
              const liftedActor = liftedT === undefined ? undefined : base?.(row.performer, { filmSecond: liftedT });
              if (placedT !== undefined && placedActor) {
                const seatRes = context.resolve({ type: "site", entity: wearerId, site: targetSite }, origin, prop, placedActor, placedT);
                if (seatRes.success) {
                  const wearLocal = props.sites.get(prop)?.get(wearSite);
                  const goal: Frame = {
                    position: seatRes.value.position,
                    rotation: Q.multiply(seatRes.value.rotation, { x: 0, y: 0, z: 1, w: 0 }),
                  };
                  const placedPose: Frame = wearLocal ? Rigid.prepareParent(wearLocal)(goal) : goal;
                  if (liftedT !== undefined && liftedActor) {
                    const crownRes = context.resolve({ type: "site", entity: wearerId, site: "crown" }, origin, prop, liftedActor, liftedT);
                    if (crownRes.success) {
                      const upAxis = V.normalize(Q.rotateVector(crownRes.value.rotation, { x: 0, y: 1, z: 0 }));
                      const clearance = measureOverHeadClearance(props, prop, wearSite, placedPose, upAxis);
                      const liftedGoal: Frame = {
                        position: V.addScaled(crownRes.value.position, upAxis, clearance),
                        rotation: wearLocal ? Rigid.prepareCompose(placedPose)(wearLocal).rotation : placedPose.rotation,
                      };
                      const liftedPose: Frame = wearLocal ? Rigid.prepareParent(wearLocal)(liftedGoal) : liftedGoal;
                      out.push({ time: liftedT, pose: liftedPose });
                    }
                  }
                  out.push({ time: placedT, pose: placedPose });
                }
              }
              return out;
            } else if ((part.type === "custodyTransfer" || part.type === "custodyLaunch" ||
                part.type === "custodyLoose") && part.props.prop === prop) return out;
          }
        }
        return out;
      },
      resolve(target, entry, prop, owner, time) {
        return resolveFrame(owner, target, (id, site) => {
          const fixed = declarations.get(id);
          if (!fixed) {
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
      const bearings = part.props.contacts?.filter(
        (c) => c.effector.type === "held",
      );
      if (!bearings?.length) continue;
      const result = prepareHeldBearing(context, bearings, held);
      if (!result.success) for (const error of result.errors)
        errors.push({ ...error, segments: ["performers", row.performer, "actions", row.action,
          "parts", index, "props", ...error.segments] });
    }
  }
  if (!errors.length) for (const hold of history) {
    if (hold.requiredUntil > custody[hold.index]!.interval.end) {
      const claim = hold.paths.at(-1)?.action;
      visit?.(
        actions.find(({ row }) => row.performer === hold.performer && row.action === claim)?.row,
      );
      errors.push(...motionFailure("motion.custody", "conflict", hold.prop,
        "a grip through the claimed interval", "Release cuts short a carry or handle claim.").errors);
      break;
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  visit?.(undefined);
  for (const hold of history) publishHold(hold, actions, arms, contacts);
  arms.sort((a, b) => a.start - b.start);
  const ends = new Map<string, number>();
  for (const arm of arms) {
    const key: string = `${arm.performer.length}:${arm.performer}:${arm.side}`;
    const end = ends.get(key);
    if (end !== undefined && end > arm.start) {
      visit?.(
        actions.find(({ row }) => row.performer === arm.performer && row.action === arm.action)?.row,
      );
      return motionFailure(
        "motion.custody",
        "conflict",
        arm.action,
        "a single target per hand",
        "Two trajectories drive the same grip at once.",
      );
    }
    ends.set(key, arm.end);
  }
  // automovie 2765abcd, motion-compiler/grip/prepareCustodyTransfer. A transfer
  // changes the carrier without moving the object. Use one fitted left limit
  // for both frames, before any following launch reads the mounted object.
  function attach(
    reader: Reader,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    for (
      const { prop, carrier, site, start, end } of
      [...transfers.values()].sort((a, b) => a.start - b.start)
    ) {
      const instant: Reader.IInstant = { filmSecond: start, side: "left" };
      const sample = reader.read(instant);
      if (!sample.success) return sample;
      const incoming = sampleProp(reader, sample.value, instant, prop);
      const socket = sampleProp(reader, sample.value, instant, carrier, site);
      if (
        !incoming ||
        !socket ||
        !("rotation" in
        incoming) ||
        !("rotation" in
        socket)
      )
        return motionFailure("motion.custody", "reference", prop, "two oriented frames at transfer",
          "The prop or its receiving socket has no incoming pose.");
      const frame: Frame = Rigid.prepareRelative(socket)(incoming);
      custody.push({
        prop,
        carrier,
        site,
        frame,
        interval: { start, end },
        bone: null,
        moving: false,
      });
    }
    return { success: true, value: null };
  }
  return {
    success: true,
    value: {
      custody,
      arms,
      contacts,
      placed,
      goals,
      handlebars,
      solvedSpins: solvedSpins.size ? solvedSpins : undefined,
      refineInitialGrip(hold, frame) {
        const index = custody.indexOf(hold);
        if (index >= 0) custody[index] = { ...hold, frame };
      },
      attach: transfers.size ? attach : undefined,
    },
  };
}
