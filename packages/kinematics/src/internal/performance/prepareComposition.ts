import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieMotionHumanOutput,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionOccurrence,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieMotionHumanPhases as Phases,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { prepareAgreement } from "../agreed-timing/prepareAgreement";
import type { IHumanAction } from "../human-action/IHumanAction";
import { humanParts } from "../human-action/humanParts";
import { resolveFrame } from "../human-action/resolveFrame";
import { unplayedField } from "../human-action/unplayedField";
import type { IAerialClock } from "../human-aerial/IAerialClock";
import { prepareAerialClock } from "../human-aerial/prepareAerialClock";
import type { ILadderClimbClock } from "../human-climb/ILadderClimbClock";
import { prepareLadderClimbClock } from "../human-climb/prepareLadderClimbClock";
import type { IClosedLoop } from "../human-cycles/IClosedLoop";
import { closeLoop } from "../human-cycles/closeLoop";
import { expandCycle } from "../human-cycles/expandCycle";
import { prepareForceClock } from "../human-force/prepareForceClock";
import { swingSeconds } from "../human-hand/swingSeconds";
import { bindToolAxis } from "../human-held-reach/bindToolAxis";
import { interceptClock } from "../human-intercept/interceptClock";
import { interceptRequest } from "../human-intercept/interceptRequest";
import { reflectDeclaration } from "../human-mirror/reflectDeclaration";
import { prepareTypingClock } from "../human-score/prepareTypingClock";
import { prepareVoiceClock } from "../human-score/prepareVoiceClock";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { prepareQuantities } from "../human-selection/prepareQuantities";
import { proficiencyShare } from "../human-selection/proficiencyShare";
import { selectHumanBinding } from "../human-selection/selectHumanBinding";
import { selectHumanPart } from "../human-selection/selectHumanPart";
import { selectHumanSide } from "../human-selection/selectHumanSide";
import { settleQuantities } from "../human-selection/settleQuantities";
import type { IStanceClock } from "../human-stance/IStanceClock";
import { prepareStanceClock } from "../human-stance/prepareStanceClock";
import { stanceEntry } from "../human-stance/stanceEntry";
import type { IClimbClock } from "../human-step-climb/IClimbClock";
import { prepareClimbClock } from "../human-step-climb/prepareClimbClock";
import type { IStepClock } from "../human-step-over/IStepClock";
import { prepareStepClock } from "../human-step-over/prepareStepClock";
import { prepareScootClock } from "../human-support/prepareScootClock";
import { prepareSwimClock } from "../human-swim/prepareSwimClock";
import type { ITravelClock } from "../human-travel/ITravelClock";
import { followTravelClock } from "../human-travel/followTravelClock";
import { locomoteToRoute } from "../human-travel/locomoteToRoute";
import { prepareTravelClock } from "../human-travel/prepareTravelClock";
import { prepareWindowTravel } from "../human-travel/prepareWindowTravel";
import { travelFilmTime } from "../human-travel/travelFilmTime";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPhaseRequest } from "./IPhaseRequest";
import { actionRootExit } from "./actionRootExit";
import { measureAimedSites } from "./measureAimedSites";
import { mergeOperationClock } from "./mergeOperationClock";
import { mergeShuffleClock } from "./mergeShuffleClock";
import { phaseSizes } from "./phaseSizes";
import type { registerPhaseClock } from "./registerPhaseClock";
import { rigSite } from "./retainedRigs";
import { strokeAnchors } from "./strokeAnchors";
import { visitPhaseSizes } from "./visitPhaseSizes";

/** Resolve the timing inputs before preparing the entered pose and its layers. */
export function prepareComposition(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  command: Context.IData<IAutoMovieMotionCompose>,
  input: Context.IData<IAutoMovieMotionHumanInput>,
  occurrence: IAutoMovieMotionOccurrence,
  request: Omit<IPhaseRequest, "sequence">,
  placed: boolean = false,
  entry?: () => IAutoMovieRigidTransform | undefined,
  shared?: { previousAerial?: IAerialClock; call: IPerformanceCall; agree: ReturnType<typeof prepareAgreement> },
  selection?: IHumanSelection,
): IAutoMovieResult<{ readonly step?: IStepClock;
  readonly opening?: IClosedLoop["opening"];
  readonly eventSides?: IHumanAction["eventSides"];
  readonly aerial?: IAerialClock;
  readonly force?: IHumanAction["force"];
  readonly intercept?: IHumanAction["intercept"];
  readonly climb?: IClimbClock;
  readonly ladder?: ILadderClimbClock;
  readonly score?: IHumanAction["score"];
  readonly stanceDefaults?: IStanceClock["defaults"];
  readonly travel?: ITravelClock; readonly travelOffset?: number; readonly parts: readonly IHumanAction.Part[]; readonly clock: IPhasePlan; readonly output: IAutoMovieMotionHumanOutput
},
  Registry.IRelative<string>, null> {
  if (selection && input.binding) {
    const chosen = selectHumanBinding(input.binding, selection);
    if (!chosen.success) return chosen;
    if (chosen.value !== input.binding)
      input = { ...input, binding: chosen.value };
  }
  // The roles of an agreement compare their declarations as stated.
  const stated = { command, input };
  if (input.binding?.mirror) {
    const image = reflectDeclaration(
      command.law,
      input.binding,
      input.performer,
    );
    command = { ...command, law: image.law };
    input = { ...input, binding: image.binding };
  }
  const { timing, base, policy } = command.law;
  const { binding } = input;
  const sequence: Context.IData<Phases.ISequence<string, string>> | undefined = timing.type === "sequence"
    ? timing.props
    : timing.type === "input"
      ? binding?.timing
      : timing.type === "agreed"
        ? timing.roles[timing.role]?.props
        : undefined;
  if (!sequence) return motionFailure("motion.phase", "service", timing.type,
    "the prepared timing source", "The requested clock has no bound sequence.");
  const lengths: Readonly<Partial<Record<string, number>>> | undefined =
    binding?.lengths;
  const bound = humanParts(command.law, binding);
  if (!bound.success) return bound;
  const parts: IHumanAction.Part[] = [];
  const branches = new Map<IHumanAction.Part, IHumanAction.Part | undefined>();
  for (const [index, part] of bound.value.entries()) {
    if (
      selection &&
      (part.type === "sided" ||
      part.type === "freeHand" ||
      part.type === "holdsProp")
    ) {
      const chosen = selectHumanPart(part, selection);
      if (!chosen.success) return { ...chosen, errors: chosen.errors.map((
        error,
      ) => ({
        ...error, segments: ["parts", index, ...error.segments],
      })) };
      branches.set(part, chosen.value);
      if (chosen.value) parts.push(chosen.value);
    } else parts.push(part);
  }
  for (const [index, part] of parts.entries()) {
    const path = unplayedField(part);
    if (path) return motionFailure("motion.action", "service", path.join("."), "a field the engine plays",
      `The part "${part.type}" has an unsupported "${path.join(".")}".`, ["parts", index, ...path]);
  }
  // A dorsal contact is an open-hand reach. Lower it before collecting
  // frame demands so both the moving surface and its carrier are retained.
  for (const [index, part] of parts.entries()) if (part.type === "handBack") {
    const { side, site, contact, release, back, elbow, turn } = part.props;
    if (!Number.isFinite(turn)) return motionFailure("motion.hand", "range", turn,
      "a finite turn in degrees", "The contact turn cannot be represented.", ["parts", index, "turn"]);
    parts[index] = { type: "reachArm", props: {
      side, back, elbow, shape: "flat", stages: [{
        type: "goal", start: contact, end: release, touch: true,
        goal: {
          effector: { type: "hand", side, surface: "handBack" },
          target: { type: "site", site }, align: "contact", track: "live",
          offset: { position: { x: 0, y: 0, z: 0 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(turn) },
        },
      }],
    } };
  }
  const facts = shared?.call.facts;
  const station = (id: string, site?: string) =>
    facts?.stations.find((item) => item.id === id && item.site === site)?.frame;
  const measure = (name: keyof IAutoMovieBodyMeasure) =>
    facts?.measures.find(
      (item) => item.actor === input.performer && item.name === name,
    )?.value;
  const followers = parts.filter(
    (item) => item.type === "meetingLink" && item.props.role === "follow",
  );
  const follow = followers[0];
  let route = parts.find((item) => item.type === "travel");
  const locomote = !route
    ? parts.find((item) => item.type === "stepLocomote")
    : undefined;
  // Resolve each unbound operation once, including operations inside a
  // fraction, conditional or split. A named input keeps its part identity.
  const owners = new Map<Context.IData<Phases.Length>, IHumanAction.Part>();
  const timedParts = new Set<IHumanAction.Part>();
  const choices = new Map<Context.IData<Phases.Length>, Context.IData<Phases.Length>>();
  const selectionErrors: Registry.IRelative<string>[] = [];
  const eventSides: NonNullable<IHumanAction["eventSides"]>[number][] = [];
  const intervals = new Map<Context.IData<Phases.Length>, Context.IData<Phases.Length>>();
  const enteredEvents = new Map<string, number>();
  let predecessor: IHumanAction | null | undefined;
  visitPhaseSizes(sequence, lengths, { operation(length) {
    const op = length.operation;
    const operand = op.type === "input" ? binding?.operands?.[op.name] : op;
    const active = operand && branches.has(operand) ? branches.get(operand) : operand;
    if (!active) return;
    const owner = parts.find((part) => part === active) ?? parts.find((part) =>
      part.type === active.type && context.digest(part) === context.digest(active));
    if (!owner) return;
    owners.set(length, owner);
    timedParts.add(owner);
  }, entered(length) {
    if (!selection) return undefined;
    if (predecessor === undefined) {
      predecessor = null;
      const previous = selection.previous;
      for (let i = previous.length - 1; i >= 0; --i) {
        const item = previous[i]!;
        if (
          item.row.performer === input.performer && item.row.overlay === null && item.row.interval.end <= request.start
        ) {
          predecessor = item;
          break;
        }
      }
    }
    const { interval, event } = length;
    const prior = predecessor && (predecessor.family ?? predecessor.row.program) === length.family
      ? predecessor.row.events.find((item) => item.name === event) : undefined;
    if (prior) enteredEvents.set(event, prior.filmSecond);
    if (typeof interval !== "object" || !("limb" in interval))
      return prior ? interval : undefined;
    const current = selectHumanSide(interval.side, selection, ["timing", "phases", "length", "interval", "side"]);
    if (!current.success) {
      if (prior) selectionErrors.push(...current.errors);
      return undefined;
    }
    eventSides.push({ event, limb: interval.limb, side: current.value });
    if (!prior) return undefined;
    const previous = predecessor?.eventSides?.find((item) => item.event === event && item.limb === interval.limb);
    if (!previous) return undefined;
    const duration = current.value === previous.side ? interval.same : interval.alternating;
    intervals.set(length, duration);
    return duration;
  }, choose: selection ? (length) => {
    let selected: Context.IData<Phases.Length>;
    if (length.type === "oneFooted") {
      if (!selection.oneFooted) return undefined;
      selected = selection.oneFooted(input.performer) ? length.match : length.otherwise;
    } else {
      const side = selectHumanSide(length.by, selection, ["timing", "phases", "length", "by"]);
      if (!side.success) {
        selectionErrors.push(...side.errors);
        return undefined;
      }
      selected = length[side.value];
    }
    choices.set(length, selected);
    return selected;
  } : undefined });
  if (selectionErrors.length)
    return { success: false, value: null, errors: selectionErrors };
  const drivesTravel = route && timedParts.has(route);
  const windowed = route && !route.props.steps && timing.type !== "agreed" && !drivesTravel
    ? route
    : undefined;
  const timedLocomote = locomote && timedParts.has(locomote)
    ? locomote
    : undefined;
  const timedRoute = (route && !windowed ? route : undefined) ?? timedLocomote;
  let leadStart: number | undefined;
  let travel: ITravelClock | undefined;
  let agreedTravel: ReturnType<typeof clock> | undefined;
  function resolveTravelContext(
    travelPart: Extract<IHumanAction.Part, { type: "travel" }>,
  ) {
    const { target } = travelPart.props;
    // A released carrier stays at its last world endpoint, including when
    // another performer takes over the route.
    function enteredFrame(id: string, site?: string) {
      const original = station(id, site) ??
        facts?.targets?.find((item) => item.id === id && item.site === site)?.frame;
      const previous = selection?.previous;
      let last = -Infinity;
      let placed: IAutoMovieRigidTransform | undefined;
      for (const item of previous ?? []) {
        const end = item.row.interval.end;
        if (end > request.start || end <= last) continue;
        for (const part of item.parts) {
          if (part.type !== "custodyPush" || part.props.carrier !== id)
            continue;
          const pose = part.props.path?.at(-1)?.pose;
          last = end;
          placed =
            pose && !("type" in pose) && !part.props.frame ? pose : undefined;
        }
      }
      if (!placed) return original;
      if (site === undefined) return placed;
      const initial = station(id) ??
        facts?.targets?.find((item) => item.id === id && item.site === undefined)?.frame;
      return initial && original
        ? Rigid.prepareCompose(placed)(Rigid.prepareRelative(initial)(original))
        : undefined;
    }
    let resolvedTarget: { readonly position: IAutoMovieRigidTransform["position"]; readonly rotation?: IAutoMovieRigidTransform["rotation"] } | undefined;
    let stationary = true;
    if ("kind" in target && target.kind === "person") {
      if (target.subject !== input.performer)
        selection?.beforeHands?.(target.subject, request.start);
      let otherRoot: IAutoMovieRigidTransform | undefined;
      const history = selection?.previous ?? [];
      for (let i = history.length - 1; i >= 0; --i) {
        const item = history[i]!;
        if (item.row.performer !== target.subject || item.row.overlay !== null)
          continue;
        if (item.row.interval.end <= request.start) {
          const exit = shared ? actionRootExit(item, shared.call) : undefined;
          if (exit) {
            otherRoot = exit;
            break;
          }
        } else if (
          item.travel ||
          item.step ||
          item.climb ||
          item.aerial ||
          item.tumble
        ) {
          stationary = false;
        }
      }
      otherRoot ??= shared?.call.performerEntry?.(target.subject);
      if (otherRoot) {
        const otherBar = shared?.call.performerBar?.(target.subject);
        const localSite = otherBar?.bones &&
          rigSite(otherBar.rig, otherBar.bones, target.region);
        resolvedTarget = {
          position: localSite ? Rigid.preparePoint(otherRoot)(localSite.position) : otherRoot.position,
          rotation: otherRoot.rotation,
        };
      }
    } else if ("kind" in target && target.kind === "prop") {
      const propFrame = enteredFrame(target.subject, target.point);
      if (propFrame) resolvedTarget = propFrame;
    } else if ("type" in target) {
      const root = entry?.();
      if (root) {
        const found = resolveFrame({ id: input.performer, root, bones: null, frames: [] }, target, (
          id,
          site,
        ) => {
          const frame = enteredFrame(id, site) ??
            (site === undefined ? shared?.call.performerEntry?.(id) : undefined);
          return frame ? { success: true, value: frame } : motionFailure("motion.travel", "reference", id,
            "a placed target", "The travel target has no entry frame.");
        });
        if (found.success) resolvedTarget = found.value;
      }
    }
    const selfBar = travelPart.props.gap !== undefined
      ? shared?.call.bar?.()
      : undefined;
    const sternumSite = selfBar?.bones &&
      rigSite(selfBar.rig, selfBar.bones, "sternum");
    const sternum = sternumSite
      ? Math.max(0, sternumSite.position.z)
      : undefined;
    return resolvedTarget || sternum !== undefined || !stationary
      ? { target: resolvedTarget, sternum, stationary }
      : undefined;
  }
  if (placed && follow?.type === "meetingLink" && selection) {
    if (followers.length !== 1 || route)
      return motionFailure("motion.link", "conflict", input.performer, "one walking leader",
        "The linked actor already has another route.");
    const sharedRoute = followTravelClock(follow.props, selection, entry?.());
    if (!sharedRoute.success) return sharedRoute;
    ({ route, travel, start: leadStart } = sharedRoute.value);
    parts.push(route);
  } else if (timedRoute) {
    const frame = entry?.();
    if (!frame) return motionFailure("motion.travel", "reference", input.performer,
      "a resolved entry placement", "The route has no placed origin.");
    let activeRoute: Extract<IHumanAction.Part, { type: "travel" }>;
    if (timedRoute.type === "stepLocomote") {
      const converted = locomoteToRoute(timedRoute, frame, {
        hipHeight: measure("hipHeight"),
        thigh: measure("thigh"),
        shank: measure("shank"),
      });
      if (!converted.success) return converted;
      activeRoute = converted.value;
      route = activeRoute;
      parts[parts.indexOf(timedRoute)] = activeRoute;
    } else {
      activeRoute = timedRoute;
    }
    const { target, steps, start, end } = activeRoute.props;
    let seconds: number | undefined;
    if (
      placed &&
      shared &&
      timing.type === "agreed" &&
      !steps &&
      activeRoute.props.pace === undefined
    ) {
      // All roles use the same boundaries. Resolve them before creating
      // footfalls so the closing foot lands on the agreed release.
      agreedTravel =
        shared.agree(shared.call, stated.command, stated.input, request);
      if (agreedTravel.success) {
        const { instants } = agreedTravel.value;
        const from = instants.find((a) => a.name === start)?.filmSecond;
        const until = instants.find((a) => a.name === end)?.filmSecond;
        if (from !== undefined && until !== undefined) seconds = until - from;
      }
    }
    const travelContext = resolveTravelContext(activeRoute);
    const hasOtherPhase = sequence.phases.length > 1;
    const planned = prepareTravelClock({
      entry: frame,
      part: activeRoute,
      seconds,
      allowStationary: hasOtherPhase,
      measure: {
        hipHeight: steps ? undefined : measure("hipHeight"),
        thigh: steps ? undefined : measure("thigh"),
        shank: steps ? undefined : measure("shank"),
        heel: steps ? undefined : measure("heel"),
        footLength: steps ? undefined : measure("footLength"),
        stature: "kind" in target && target.kind === "point" && target.frame === "stature"
          ? measure("stature")
          : undefined,
        upperArm: typeof activeRoute.props.gap?.distance === "object"
          ? measure("upperArm")
          : undefined,
        forearm: typeof activeRoute.props.gap?.distance === "object"
          ? measure("forearm")
          : undefined,
      },
      ...(travelContext ? { resolved: travelContext } : {}),
    });
    if (!planned.success) return planned;
    travel = planned.value;
  }
  const receiving = parts.find((item) => item.type === "intercept");
  let intercept: IHumanAction["intercept"];
  if (receiving) {
    const selected = shared &&
      interceptRequest(shared.call, request.start, context);
    if (selected && !selected.success) return selected;
    // A fixed meeting is bound after phase placement and cue alignment.
    // Only a solved approach needs a launch before we can place the action.
    if (selected?.value) {
      const { against, prop } = receiving.props;
      const matches = facts?.releases?.filter(({ event, action }) =>
        action === against.action && event.actor === against.performer && event.object === prop);
      if (matches?.length !== 1)
        return motionFailure("motion.intercept", "reference", prop, "a unique preceding release",
          "The receiver has no independent launch for this prop.", ["against"]);
      const { event, launch } = matches[0]!;
      const duration = interceptClock(event, launch, selected.value);
      if (!duration.success) return duration;
      intercept =
        { ...selected.value, occurrence, release: matches[0]!, clock: duration.value };
    } else if (typeof receiving.props.after !== "number")
      return motionFailure("motion.intercept", "service", input.performer, "a placed catch and timed give",
        "The receiving hands need a named release and an approach clock.");
  }
  const stairs = parts.find((item) => item.type === "stepClimb");
  const passage = parts.find((
    item,
  ): item is Extract<IHumanAction.Part, { type: "typing" | "voice" | "pressSites" }> =>
    item.type === "typing" || item.type === "voice" || (item.type === "pressSites" && item.props.arms !== "kept"));
  const scoresClock = passage && timedParts.has(passage);
  const typingReach = (
    props: Extract<IHumanAction.Part, { type: "typing" | "pressSites" }>["props"],
  ): number | undefined => {
    const target = "contacts" in props
      ? props.contacts?.[0]?.target
      : undefined;
    const keyboard = "text" in props
      ? props.keyboard
      : target && "type" in target && target.type === "site"
        ? target.entity
        : undefined;
    if (!keyboard) return undefined;
    const board = station(keyboard);
    const root = entry?.();
    if (!board || !root) return undefined;
    const hipHeight = measure("hipHeight");
    if (hipHeight === undefined) return undefined;
    const handY = root.position.y + hipHeight;
    const dx = board.position.x - root.position.x;
    const dy = board.position.y - handY;
    const dz = board.position.z - root.position.z;
    return Math.hypot(dx, dy, dz);
  };
  let score: IHumanAction["score"];
  if (passage && scoresClock) {
    const player = selection?.performers.find(
      ({ id }) => id === input.performer,
    );
    const planned = passage.type !== "voice"
      ? prepareTypingClock(
          passage.props,
          player?.profile?.proficiency,
          player?.seed === undefined
            ? undefined
            : context.digest([
                "typing",
                player.seed,
                input.performer,
                occurrence,
              ]),
          undefined,
          typingReach(passage.props),
        )
      : prepareVoiceClock(passage.props);
    if (!planned.success) return planned;
    score = planned.value;
  }
  const shuffle = parts.find((item) => item.type === "stepShuffle");
  const shift = parts.find((item) => item.type === "scoot");
  const scoot = shift && timedParts.has(shift)
    ? prepareScootClock(shift, measure)
    : undefined;
  const swim = parts.find((item) => item.type === "swim");
  const water = swim && prepareSwimClock(swim, sequence.phases.length);
  if (water && !water.success) return water;
  const answer = parts.find((item) => item.type === "answerForce");
  const transition = parts.find((item) => item.type === "stanceSupport");
  const stepOver = parts.find((item) => item.type === "stepOver");
  const push = parts.find((item) => item.type === "flightTakeoff");
  const flight = parts.find(
    (item) => item.type === "flight" || item.type === "flightFall",
  );
  const airborne = push ||
    flight ||
    parts.some((item) => item.type === "flightLand");
  if (answer && intercept)
    return motionFailure("motion.phase", "conflict", input.performer, "one response clock",
      "The catch and force response both set the recovery instants.");
  if (Number(!!airborne) + parts.filter((item) => item.type === "travel" || item.type === "stepLocomote" || item.type === "stepOver" ||
      item.type === "stepClimb" || item.type === "climb" || item.type === "stepShuffle" || item.type === "stepLunge" ||
      item.type === "swim" || item.type === "answerForce" || item.type === "stanceSupport").length > 1)
    return motionFailure("motion.action", "conflict", input.performer, "one root trajectory",
      "The composition requests more than one independent root motion.");
  let climb: IClimbClock | undefined;
  let stance: IStanceClock | undefined;
  if (stairs) {
    const frame = entry?.();
    if (!frame) return motionFailure("motion.stepClimb", "reference", input.performer,
      "a standing entry placement", "The stairs have no measured origin.");
    const planned = prepareClimbClock({ part: stairs, entry: frame, measure });
    if (!planned.success) return planned;
    climb = planned.value;
  }
  if (transition) {
    if (!selection) return motionFailure("motion.stanceSupport", "reference", input.performer,
      "the entered supports", "The stance has no placed predecessor.");
    const incoming = stanceEntry(
      selection.previous,
      input.performer,
      request.start,
    );
    const planned = prepareStanceClock(
      transition,
      incoming,
      request.start,
      context,
    );
    if (!planned.success) return planned;
    stance = planned.value;
    parts[parts.indexOf(transition)] = stance.support;
  }
  // A free response determines the sequence. A fixed recovery instead has to
  // fit the measured disturbance and recovery boundaries of that sequence.
  let force: IHumanAction["force"];
  const needsTiming = !!((answer &&
    timedParts.has(answer)) ||
    (stepOver &&
    timedParts.has(stepOver)));
  if (answer && needsTiming) {
    const response = prepareForceClock(
      answer,
      facts,
      input.performer,
      entry?.(),
      request.start,
    );
    if (!response.success) return response;
    force = response.value;
  }
  let operation: Parameters<typeof mergeOperationClock>[1] | undefined = climb ?? stance ?? force ?? (intercept && {
    seconds: intercept.clock.approach + intercept.give,
    anchors: { caught: intercept.clock.approach, secured: intercept.clock.approach + intercept.give },
    events: [
      { name: "caught", filmSecond: intercept.clock.approach },
      { name: "secured", filmSecond: intercept.clock.approach + intercept.give },
    ],
  });
  let step: IStepClock | undefined;
  let aerial: IAerialClock | undefined;
  if (stepOver) {
    const frame = entry?.();
    const { obstacle } = stepOver.props;
    const edge = station(obstacle, "edge"), top = station(obstacle, "top");
    const hipHeight = measure("hipHeight"), heel = measure("heel"), footLength = measure("footLength");
    const thigh = measure("thigh"), shank = measure("shank");
    if (!frame || !edge || !top || hipHeight === undefined || heel === undefined || footLength === undefined ||
        thigh === undefined || shank === undefined)
      return motionFailure("motion.stepOver", "reference", obstacle, "a standing actor and a fixed ledge",
        "The crossing needs measured legs, feet and both obstacle frames.");
    const planned = prepareStepClock({
      part: stepOver,
      entry: frame,
      edge,
      top,
      measure: { hipHeight, heel, footLength, thigh, shank },
      needsTiming,
    });
    if (!planned.success) return planned;
    step = planned.value;
  }
  if (airborne) {
    const frame = entry?.();
    if (!frame) return motionFailure("motion.aerial", "reference", input.performer, "a resolved takeoff",
      "The preceding motion has no known endpoint.");
    if (push && (!flight || flight.type !== "flight" || !flight.props.launch ||
      context.digest(push.props.launch) !== context.digest(flight.props.launch)))
      return motionFailure("motion.aerial", "conflict", input.performer, "the same launch at takeoff and in flight",
        "The two stages specify different launch conditions.");
    let pushSeconds: number | undefined;
    if (push) {
      let span = 0;
      for (const phase of sequence.phases) {
        const names = sequence.names?.[phase.name];
        if (
          phase.name === push.props.time ||
          (typeof names === "string" ? names === push.props.time : names?.includes(push.props.time))
        ) {
          pushSeconds = span;
          break;
        }
        const length = lengths && Object.hasOwn(lengths, phase.name)
          ? lengths[phase.name]
          : phase.length;
        if (typeof length !== "number") break;
        span += length;
      }
    }
    const settle = parts.find(
      (p) => p.type === "immersed" || (p.type === "glide" && p.props.on.type === "body"),
    );
    const startName = settle?.type === "immersed"
      ? settle.props.start
      : settle?.type === "glide" && settle.props.on.type === "body"
        ? settle.props.on.start
        : undefined;
    let settleSeconds: number | undefined;
    if (startName !== undefined) {
      const phase = sequence.phases.find((p) => {
        const names = sequence.names?.[p.name];
        return p.name === startName || (typeof names === "string" ? names === startName : names?.includes(startName));
      });
      if (phase) {
        const length = lengths && Object.hasOwn(lengths, phase.name)
          ? lengths[phase.name]
          : phase.length;
        if (typeof length === "number") settleSeconds = length;
      }
    }
    const aerialStation = (id: string, site?: string) =>
      station(id, site) ??
        facts?.targets?.find((item) => item.id === id && item.site === site)?.frame;
    const planned = prepareAerialClock({
      parts,
      entry: frame,
      performer: input.performer,
      station: aerialStation,
      measure,
      pushSeconds,
      settleSeconds,
      rig: shared?.call.bar?.()?.rig,
      joints: shared?.call.bar?.()?.joints,
      center: facts?.balances?.find((b) => b.actor === input.performer)?.center,
      velocity: shared?.previousAerial?.velocity,
    });
    if (!planned.success) return planned;
    aerial = planned.value;
  }
  let resolved: readonly IHumanAction.Part[] = parts;
  let travelAnchors = travel && {
    lastFootfall: travel.footfalls.at(-1)?.time ?? 0, arrive: travel.seconds,
  };
  function bindLength(
    length: Context.IData<Phases.Length>,
  ): Context.IData<Phases.Length> {
    if (!length || typeof length === "number") return length;
    if (length.type === "part") return { ...length, of: bindLength(length.of) };
    if (length.type === "longest")
      return { ...length, of: length.of.map(bindLength) };
    if (length.type === "split")
      return { ...length, of: bindLength(length.of), lead: bindLength(length.lead) };
    if (length.type === "reaction")
      return { ...length, movement: bindLength(length.movement) };
    if (length.type === "sided" || length.type === "oneFooted") {
      const selected = choices.get(length);
      return selected === undefined ? length : bindLength(selected);
    }
    if (length.type === "entered") {
      const interval = intervals.get(length) ?? length.interval;
      return {
        ...length,
        otherwise: bindLength(length.otherwise),
        interval: interval === undefined
          ? undefined
          : typeof interval === "object" && "limb" in interval
            ? {
                ...interval,
                same: bindLength(interval.same),
                alternating: bindLength(interval.alternating),
              }
            : bindLength(interval),
      };
    }
    if (length.type === "until" || length.type === "film") return {
      ...length, before: length.before === undefined ? undefined : bindLength(length.before),
      ...(length.type === "until" && length.after !== undefined ? { after: bindLength(length.after) } : {}),
    };
    if (length.type !== "operation") return length;
    const owner = owners.get(length);
    if (!owner) return length;
    const measured = owner === route || owner === timedLocomote
      ? travel && { seconds: travel.seconds, anchors: travelAnchors }
      : owner === shift
        ? scoot
        : owner === swim
          ? water?.value
          : owner === stepOver
            ? step
            : owner === flight
              ? aerial
              : owner === passage
                ? score
                : owner === stairs || owner === transition || owner === answer || owner.type === "intercept"
                  ? operation
                  : undefined;
    if (!measured) return length;
    const anchors: Readonly<Record<string, number>> | undefined = measured.anchors;
    const from = length.start === undefined ? 0 : anchors?.[length.start];
    const until = length.end === undefined
      ? measured.seconds
      : anchors?.[length.end];
    return typeof from === "number" && typeof until === "number"
      ? until - from
      : length;
  }
  const profile = selection?.performers.find(
    ({ id }) => id === input.performer,
  )?.profile;
  let declared: IPhaseRequest["sequence"] = !lengths && !choices.size && !intervals.size && !travel && !step && !aerial && !operation && !score && !water && !scoot ? sequence : { ...sequence,
    phases: sequence.phases.map((phase) => {
      if (
        lengths && Object.hasOwn(lengths, phase.name) && lengths[phase.name] !== undefined
      )
        return { ...phase, length: lengths[phase.name]! };
      return { ...phase, length: bindLength(phase.length) };
    }) };
  const quantities = selection &&
    prepareQuantities(selection, profile?.proficiency);
  if (quantities) {
    declared = settleQuantities(declared, quantities.settle);
    resolved = settleQuantities(resolved, quantities.settle);
  }
  if (shared && timing.type !== "agreed")
    declared =
      measureAimedSites(declared, shared.call, request.start, selection);
  if (binding?.cycle) {
    if (timing.type !== "input") return motionFailure("motion.phase", "parameter", timing.type,
      "a bound input sequence", "Only an input sequence declares a repeatable phase range.", ["cycle"]);
    const expanded = expandCycle(declared, resolved, binding.cycle);
    if (!expanded.success) return expanded;
    declared = expanded.value.sequence;
    resolved = expanded.value.parts;
  } else for (const [i, part] of resolved.entries()) {
    if (
      part.type === "drive" &&
      (part.props.advance !== undefined ||
      part.props.keys.some((
      key,
    ) => key.firstStop))
    )
      return motionFailure("motion.action", "parameter", i, "a bound cycle",
        "Only a repeated drive has a first pass or an advance.", ["parts", i, "props"]);
  }
  for (const part of resolved) {
    if (part.type !== "gripDrive") continue;
    const { mechanism, target, time, driveStart = time, holdEnd = "end" } = part.props;
    if (mechanism.type !== "swing" || !mechanism.load || typeof mechanism.angle === "string" ||
        target.type !== "site") continue;
    const arm = facts?.hinges?.find(
      (item) => item.id === target.entity && item.site === target.site,
    );
    if (!arm) continue;
    const minimum = swingSeconds(mechanism.angle, mechanism.load, arm.radius);
    if (!Number.isFinite(minimum)) return motionFailure("motion.drive", "range", target.site,
      "positive acceleration under the available torque", `The hinge cannot accelerate with ${mechanism.load.maxForce} N at ${arm.radius} m against ${mechanism.load.frictionTorque} Nm and inertia ${mechanism.load.inertia} kg m².`);
    const boundary = (name: string, at: string) => name === at ||
      declared.names?.[at]?.includes(name);
    const phases = declared.phases.map((phase, index) => {
      const next = declared.phases[index + 1]?.name ?? "end";
      if (
        phase.fixed || !boundary(driveStart, phase.name) || !boundary(holdEnd, next)
      )
        return phase;
      const floor = minimum * (declared.manner?.pace ?? 1);
      if (typeof phase.length === "number")
        return phase.length < 0 ? phase : { ...phase, length: Math.max(phase.length, floor) };
      return { ...phase, length: { type: "longest" as const, of: [phase.length, floor] } };
    });
    declared = { ...declared, phases };
  }
  const responder = selection && declared.phases.some(({ length }) =>
    length !== undefined && typeof length !== "number" && length.type === "reaction")
    ? selection.performers.find(({ id }) => id === input.performer) : undefined;
  const defender = responder?.profile && responder.seed !== undefined ? {
    proficiency: responder.profile.skills?.defend ?? responder.profile.proficiency,
    seed: context.digest(["reaction", responder.seed, input.performer, occurrence]),
  } : undefined;
  const entered = predecessor && enteredEvents.size
    ? {
        family: predecessor.family ?? predecessor.row.program,
        events: Object.fromEntries(enteredEvents),
      }
    : undefined;
  let phases: ReturnType<typeof clock> = placed && timing.type === "agreed"
    ? shared
      ? (agreedTravel ?? shared.agree(shared.call, stated.command, stated.input, request))
      : motionFailure(
          "motion.phase",
          "reference",
          input.performer,
          "a placed role group",
          "The agreement has no partner context.",
        )
    : clock(context, {
        type: "content",
        input: {
          ...request,
          ...phaseSizes(shared?.call, declared),
          ...(defender && { defender }),
          ...(entered && { entered }),
          sequence: declared,
        },
      });
  if (!phases.success) return { ...phases, errors: phases.errors.map((error) => ({
    ...error, segments: ["timing", ...(timing.type === "sequence" ? ["props"] : []), ...error.segments],
  })) };
  if (water) {
    if (
      operation ||
      phases.value.spans.length !== water.value.cycles ||
      phases.value.spans.some((
      span,
    ) => span <= 0)
    )
      return motionFailure("motion.swim", "timing", input.performer, "one positive phase per cycle",
        "The water rhythm requires an independent cycle clock.");
    operation = water.value.place(phases.value);
  }
  if (answer && !force) {
    const response = prepareForceClock(
      answer,
      facts,
      input.performer,
      entry?.(),
      request.start,
      phases.value,
    );
    if (!response.success) return response;
    force = response.value;
    if (force.refusal && (!command.law.onBaseFailure || answer !== parts[0]))
      return { success: false, value: null, errors: [force.refusal] };
    operation = force;
  }
  const timed = windowed ??
    resolved.find((part) => part.type === "stepLocomote");
  if (timed) {
    const act = shared?.call.program.id ?? occurrence.root;
    const instance = (selection?.previous.filter((item) =>
      item.row.performer === input.performer && item.row.program === act).length ?? 0) + 1;
    const travelContext = timed.type === "travel"
      ? resolveTravelContext(timed)
      : undefined;
    const bound = prepareWindowTravel(timed, phases.value, entry?.(), {
      hipHeight: measure("hipHeight"), thigh: measure("thigh"), shank: measure("shank"),
      heel: measure("heel"), footLength: measure("footLength"),
      stature: measure("stature"), shoulderHalfWidth: measure("shoulderHalfWidth"),
      upperArmRadius: measure("upperArmRadius"),
      ...(timed.type === "travel" && typeof timed.props.gap?.distance === "object"
        ? { upperArm: measure("upperArm"), forearm: measure("forearm") } : {}),
    }, { performer: input.performer, act, instance }, travelContext);
    if (!bound.success) return bound;
    const replacement = bound.value.route;
    resolved = resolved.map((part) => part === timed ? replacement : part);
    route = replacement;
    travel = bound.value.clock;
    travelAnchors =
      { lastFootfall: travel.footfalls.at(-1)?.time ?? 0, arrive: travel.seconds };
  }
  const travelOffset = route &&
    phases.value.instants.find((a) => a.name === route.props.start)?.filmSecond;
  if (route && travelAnchors) {
    const arrival = phases.value.instants.find(
      (a) => a.name === route.props.end,
    )?.filmSecond;
    const blockedTravel = !!travel?.refusal;
    if (travelOffset === undefined || arrival === undefined ||
        (blockedTravel
          ? travelOffset + travelAnchors.arrive > arrival + 1e-12
          : Math.abs(travelOffset + travelAnchors.arrive - arrival) > 1e-12) ||
        (leadStart !== undefined &&
          Math.abs(request.start + travelOffset - leadStart) > 1e-12))
      return motionFailure("motion.travel", "timing", phases.value.seconds, "one complete step sequence",
        "The placed phase clock does not cover exactly the requested steps.");
    const linked = leadStart !== undefined || parts.some((part) => part.type === "meetingLink" &&
      part.props.holds.some((hold) => hold.effector.type === "forearm"));
    const anchors: Record<string, number> = blockedTravel
      ? { lastFootfall: travelOffset + travelAnchors.lastFootfall }
      : {
          lastFootfall: travelOffset + travelAnchors.lastFootfall,
          arrive: arrival,
          ...(linked && { drape: travelOffset }),
        };
    if (travel && !route.props.steps) {
      let leftCount = 0;
      let rightCount = 0;
      const limit = blockedTravel ? travelOffset + travel.seconds : Infinity;
      for (const step of travel.footfalls) {
        const leaveAt = travelFilmTime(
          travelOffset,
          travel.seconds,
          step.leave,
          step.leaveFraction,
        );
        const strikeAt = travelFilmTime(
          travelOffset,
          travel.seconds,
          step.time,
          step.timeFraction,
        );
        const count = step.side === "left" ? ++leftCount : ++rightCount;
        if (leaveAt <= limit) anchors[`${step.side}ToeOff${count}`] = leaveAt;
        if (strikeAt <= limit)
          anchors[`${step.side}HeelStrike${count}`] = strikeAt;
      }
    }
    operation = {
      seconds: phases.value.seconds, anchors,
      events: Object.entries(anchors).map(([name, filmSecond]) => ({ name, filmSecond })),
    };
  }
  if (passage) {
    if (operation || parts.some((item) => (item.type === "typing" || item.type === "voice" ||
        (item.type === "pressSites" && item.props.arms !== "kept")) && item !== passage))
      return motionFailure("motion.phase", "timing", score?.seconds ?? phases.value.seconds, "one passage inside the action",
        "A simultaneous or truncated passage cannot be placed on this clock.");
    const instants = phases.value.instants;
    const instantOf = (name: string) => instants.find(
      (item) => item.name === name,
    )?.filmSecond;
    if (!score) {
      const player = selection?.performers.find(
        ({ id }) => id === input.performer,
      );
      const startAt = instantOf(passage.props.start);
      if (startAt === undefined)
        return motionFailure("motion.phase", "reference", passage.props.start, "a declared passage start instant",
          "The passage start instant is missing from the action clock.");
      if (passage.type !== "voice") {
        const planned = prepareTypingClock(
          passage.props,
          player?.profile?.proficiency,
          player?.seed === undefined
            ? undefined
            : context.digest([
                "typing",
                player.seed,
                input.performer,
                occurrence,
              ]),
          startAt,
          typingReach(passage.props),
        );
        if (!planned.success) return planned;
        score = planned.value;
      } else {
        const timeAt = instantOf(passage.props.time);
        const endAt = passage.props.end === undefined
          ? undefined
          : instantOf(passage.props.end);
        if (
          timeAt === undefined ||
          (passage.props.end !== undefined &&
          endAt === undefined)
        )
          return motionFailure("motion.phase", "reference", timeAt === undefined ? passage.props.time : passage.props.end!,
            "declared passage instants", "The passage timing instant is missing from the action clock.");
        const planned = prepareVoiceClock(passage.props, {
          start: startAt,
          time: timeAt,
          end: endAt,
          duration: phases.value.seconds,
        });
        if (!planned.success) return planned;
        score = planned.value;
      }
    } else if (passage.type === "voice" && passage.props.end !== undefined) {
      const endAt = instantOf(passage.props.end);
      if (endAt === undefined)
        return motionFailure("motion.phase", "reference", passage.props.end, "a declared passage end instant",
          "The passage return instant is missing from the action clock.");
      if (score.seconds > endAt)
        return motionFailure("motion.phase", "timing", score.seconds, "a passage finishing before its return",
          "The passage extends past its return instant.");
      score = { ...score, returnEnd: endAt };
    }
    if (score.seconds > phases.value.seconds)
      return motionFailure("motion.phase", "timing", score.seconds, "one passage inside the action",
        "A simultaneous or truncated passage cannot be placed on this clock.");
    operation = { ...score, seconds: phases.value.seconds };
  }
  if (aerial && !operation) {
    const flightStart = flight
      ? phases.value.instants.find((a) => a.name === flight.props.start)?.filmSecond
      : undefined;
    const anchors: Record<string, number> = {};
    const events: { name: string; filmSecond: number }[] = [];
    const seen = new Set(phases.value.events.map((e) => e.name));
    if (push) {
      const takeoffAt = phases.value.instants.find(
        (a) => a.name === push.props.time,
      )?.filmSecond;
      if (takeoffAt !== undefined && !seen.has("takeoff")) {
        anchors.takeoff = takeoffAt;
        events.push({ name: "takeoff", filmSecond: takeoffAt });
      }
    }
    if (
      flightStart !== undefined &&
      aerial.anchors.apex !== undefined &&
      !seen.has("apex")
    ) {
      const apexAt = flightStart + aerial.anchors.apex;
      if (apexAt <= phases.value.seconds) {
        anchors.apex = apexAt;
        events.push({ name: "apex", filmSecond: apexAt });
      }
    }
    if (events.length)
      operation = { seconds: phases.value.seconds, anchors, events };
  }
  let ladder: ILadderClimbClock | undefined;
  const climbPart = resolved.find((part) => part.type === "climb");
  if (climbPart?.type === "climb") {
    const startAt = phases.value.instants.find(
      (a) => a.name === climbPart.props.start,
    )?.filmSecond;
    const endAt = phases.value.instants.find(
      (a) => a.name === climbPart.props.end,
    )?.filmSecond;
    if (startAt === undefined || endAt === undefined || endAt <= startAt)
      return motionFailure("motion.climb", "timing", climbPart.props.start, "ordered climb boundaries",
        "Both climb boundaries must be placed with a positive duration.");
    const planned = prepareLadderClimbClock({
      part: climbPart,
      entry: entry?.(),
      seconds: endAt - startAt,
      stations: facts?.stations ?? [],
      measure,
    });
    if (!planned.success) return planned;
    ladder = planned.value;
    const anchors: Record<string, number> = {};
    for (const [name, offset] of Object.entries(ladder.anchors))
      anchors[name] =
      startAt + offset;
    operation = {
      seconds: phases.value.seconds,
      anchors,
      events: ladder.events.map((e) => ({ name: e.name, filmSecond: startAt + e.filmSecond })),
    };
  }
  if (operation) {
    phases =
      mergeOperationClock(phases.value, operation, !!binding?.omitPhaseEvents);
    if (!phases.success) return phases;
  }
  if (shuffle) {
    phases =
      mergeShuffleClock(phases.value, shuffle, !operation && !!binding?.omitPhaseEvents);
    if (!phases.success) return phases;
  }
  let closure = false;
  for (const part of resolved) {
    const strokes = strokeAnchors(part, phases.value.instants);
    if (!strokes.success) return strokes;
    if (!strokes.value) continue;
    phases = mergeOperationClock(phases.value, {
      seconds: phases.value.seconds, anchors: strokes.value,
      events: Object.entries(strokes.value).map(([name, filmSecond]) => ({ name, filmSecond })),
    }, !operation && !shuffle && !closure && !!binding?.omitPhaseEvents);
    if (!phases.success) return phases;
    closure = true;
  }
  for (const part of resolved) if ((part.type === "handClose" &&
    part.events !== "none") ||
      (part.type === "lookAt" &&
        part.props.quiet &&
        part.props.arrival !== undefined) ||
      part.type === "handSequence" || part.type === "handFasten" || part.type === "gripDrive") {
    const anchors: Record<string, number> = {};
    if (part.type === "lookAt") {
      const { opens, decisive } = part.props.quiet!;
      const open = phases.value.instants.find(
        (item) => item.name === opens,
      )?.filmSecond;
      const contact = phases.value.instants.find(
        (item) => item.name === decisive,
      )?.filmSecond;
      const skill = selection?.performers.find(
        ({ id }) => id === input.performer,
      )?.profile?.proficiency;
      // Vickers 1996, J Exp Psychol Hum Percept Perform 22:342, free throws.
      // HUMAN_VARIATION_MECHANISMS.quietEye at c86e551ac2^.
      if (!skill || open === undefined || contact === undefined)
        return motionFailure("motion.look", "timing", opens, "a quiet-eye interval within the act",
          "The movement needs an anticipation lead and an ordered decisive instant.", ["timing"]);
      const lead = 0.357 +
        (0.972 -
        0.357) * proficiencyShare(skill, "anticipation");
      if (open < lead || contact < open)
        return motionFailure("motion.look", "timing", opens, "a quiet-eye interval within the act",
          "The movement needs an anticipation lead and an ordered decisive instant.", ["timing"]);
      anchors[part.props.arrival!] = open - lead;
    } else if (part.type === "handSequence") {
      let previous: number = -Infinity;
      for (const [index, key] of part.props.keys.entries()) {
        const instant = phases.value.instants.find(
          (item) => item.name === key.time,
        );
        if (!instant || instant.filmSecond <= previous)
          return motionFailure("motion.hand", "parameter", key.time, "a later digit key on this clock",
            "The digit keys need distinct, increasing instants.", ["keys", index, "time"]);
        previous = instant.filmSecond;
        if (key.event === undefined) continue;
        if (Object.hasOwn(anchors, key.event))
          return motionFailure("motion.hand", "parameter", key.event, "a unique event",
            "Two digit keys emit the same event.", ["keys", index, "event"]);
        anchors[key.event] = previous;
      }
      if (!Object.keys(anchors).length) continue;
    } else for (const [name, at] of part.type === "handFasten"
      ? [["pinched", part.props.time], ["fastened", part.props.holdEnd]] as const
      : part.type === "gripDrive"
      ? [["drive", part.props.driveStart ?? part.props.time], ["driven", part.props.holdEnd ?? "end"]] as const
      : [["gripClosed", part.props.start], ["gripOpen", part.props.end]] as const) {
      if (at === undefined) continue;
      const instant = phases.value.instants.find((item) => item.name === at);
      if (!instant) return motionFailure("motion.hand", "reference", at, "a grip instant on this action",
        "The grip event has no phase.", [name]);
      anchors[name] = instant.filmSecond;
    }
    phases = mergeOperationClock(phases.value, {
      seconds: phases.value.seconds, anchors,
      events: Object.entries(anchors).map(([name, filmSecond]) => ({ name, filmSecond })),
    }, !operation && !shuffle && !closure && !!binding?.omitPhaseEvents);
    if (!phases.success) return phases;
    closure = true;
  }
  if (!operation && timing.type === "sequence" && phases.value.seconds === 0)
    return motionFailure("motion.phase", "timing", 0, "a positive sequence duration",
      "Every phase in the sequence has zero length.", ["timing", "props", "phases"]);
  const blockedTravelEnd = travel?.refusal && travelOffset !== undefined
    ? travelOffset + travel.seconds
    : undefined;
  const failure = force?.refusal ? command.law.onBaseFailure : undefined;
  const omit = failure?.policy === "omit" || blockedTravelEnd !== undefined;
  const decisive: string | undefined = omit
    ? undefined
    : (binding?.decisive ?? policy.decisive);
  if (decisive && !phases.value.instants.some((row) => row.name === decisive))
    return motionFailure("motion.phase", "reference", decisive, "a decisive instant on this clock",
      "The decisive instant is missing.");
  if (!placed && (base.type !== "entered" || base.props.require || base.props.releaseArm ||
      resolved.slice(1).some((part) => part.type !== "cue" && part.type !== "expression") || command.law.stages?.length || command.law.each || command.law.tail?.length))
    return motionFailure("motion.action", "service", base.type, "a resolved pose and part law",
      "The composition requires a pose or contact solution unavailable in the entered state.");
  const cues: IAutoMovieMotionHumanPrepared["cues"][number][] = [];
  for (const [i, part] of resolved.entries()) if (part.type === "cue") {
    const { time, entity, name } = part.props;
    const instant = phases.value.instants.find((row) => row.name === time);
    if (!instant) return motionFailure("motion.cues", "reference", time,
      "a cue instant on this action", "The cue references an unavailable phase.", ["parts", i, "props", "time"]);
    cues.push({ entity, name, time: instant.filmSecond });
  }
  const value: IAutoMovieMotionHumanPrepared = {
    end: force?.refusal ? force.push : (blockedTravelEnd ?? phases.value.seconds), decisive,
    interrupts: omit ? {} : (binding?.interrupts ?? policy.interrupts ?? {}),
    ...(!omit && { family: binding?.family ?? policy.family,
      accepts: binding?.accepts ?? policy.accepts, overlay: policy.overlay, physical: policy.physical,
      physicalWindow: policy.physicalWindow, yields: binding?.yields ?? policy.yields }),
    events: failure?.events === "none" || (!operation && !shuffle && !closure && binding?.omitPhaseEvents) ? [] :
      // Plan events exclude the clock boundaries. Keep their aliases and all timing anchors.
      phases.value.events.filter((row) => row.name !== "start" && row.name !== "end" &&
        (failure?.events !== "throughEnd" || row.filmSecond <= force!.push) &&
        (blockedTravelEnd === undefined || (row.filmSecond <= blockedTravelEnd && row.name !== "arrive")))
        .map((row) => ({ name: row.name, time: row.filmSecond })),
    tracks: [], inputs: [], contacts: [], claims: [], defaults: [], variations: quantities ? [...quantities.uses()] : [], holds: [], wears: [],
    mounts: [], drives: [], launches: [], cues, weapons: [], limits: [], forces: [], flights: 0,
  };
  const closed = binding?.loop
    ? closeLoop(resolved, phases.value.instants, binding.loop)
    : undefined;
  if (closed && !closed.success) return closed;
  return {
    success: true,
    value: {
      parts: bindToolAxis(closed?.value.parts ?? resolved),
      opening: closed?.value.opening,
      eventSides: eventSides.length ? eventSides : undefined,
      score,
      step,
      aerial,
      climb,
      ladder,
      force,
      intercept,
      stanceDefaults: stance?.defaults,
      travel,
      travelOffset,
      clock: phases.value,
      output: {
        type: "human",
        occurrence,
        value: { success: true, value },
      },
    },
  };
}
