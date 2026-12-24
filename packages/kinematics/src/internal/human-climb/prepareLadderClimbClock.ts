import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieBodyMeasure,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IClockFacts } from "../performance/IClockFacts";
import type { ILadderClimbClock } from "./ILadderClimbClock";

/**
 * Resolve a fixed ladder's measured affordances and plan the four-beat
 * ipsilateral climb sequence (Jensen & Holland 2020) over the action window.
 */
export function prepareLadderClimbClock(input: {
  readonly part: Extract<IHumanAction.Part, { type: "climb" }>;
  readonly entry: Frame | undefined;
  readonly seconds: number;
  readonly stations: IClockFacts["stations"];
  readonly measure: (name: keyof IAutoMovieBodyMeasure) => number | undefined;
}): IAutoMovieResult<ILadderClimbClock, Registry.IRelative<string>, null> {
  const { part, entry, seconds, stations, measure } = input;
  const owner = "motion.climb";
  const fail = (
    kind: string,
    field: string,
    value: string | number | null,
    expected: string,
    reason: string,
  ) =>
    motionFailure(owner, kind, value, expected, reason, ["props", field]);

  if (part.props.route.type !== "ladder")
    return fail("service", "route", part.props.route.type, "a fixed ladder climb route",
      "Only fixed ladder climbing is bound by this climb law.");
  if (!entry || entry.rotation.x !== 0 || entry.rotation.z !== 0)
    return fail("base", "route", null, "an upright standing entry placement",
      "Ladder climbing requires a resolved upright standing entry.");
  if (!Number.isFinite(seconds) || !(seconds > 0))
    return fail("timing", "end", seconds, "a positive finite climb duration",
      "The climb window must have positive duration.");

  const { ladder, rungs, grips, landing, holds, lead, facing } = part.props.route;
  if (!grips || !lead || facing === undefined || !(facing >= 0 && facing <= 90))
    return fail("parameter", "route", ladder, "a grip, leading side and facing limit",
      "Declare the climbing sequence and initial turn range.");
  if (!holds || !holds.prefix || holds.rails[0] === holds.rails[1])
    return fail("reference", "holds", ladder, "a crossbar prefix and two distinct rail sites",
      "The climb needs explicit support references.");
  if (!Number.isInteger(rungs) || rungs === 0)
    return fail("parameter", "rungs", rungs, "a nonzero integer number of rungs",
      "The ladder climb requires a nonzero whole number of rungs.");
  if (rungs < 0)
    return fail("service", "rungs", rungs, "an ascending ladder climb from the floor",
      "Descending from elevated holds requires an entered ladder base.");

  // Verify ladder is a fixed prop with measured rungs and rails.
  const ladderRoot = stations.find(
    (s) => s.id === ladder && s.site === undefined,
  );
  if (!ladderRoot)
    return fail("reference", "ladder", ladder, "a fixed ladder prop",
      "The ladder must be a fixed prop with measured affordances.");

  const rungSites = stations
    .filter((s) => s.id === ladder && s.site?.startsWith(holds.prefix) &&
      s.site === holds.prefix + Number(s.site.slice(holds.prefix.length)) &&
      Number.isSafeInteger(Number(s.site.slice(holds.prefix.length))))
    .map((s) => ({
      index: Number(s.site!.slice(holds.prefix.length)),
      site: s.site!,
      position: s.frame.position,
      aperture: s.aperture,
      length: s.length,
    }))
    .sort((a, b) => a.index - b.index);

  if (rungSites.length < 2 || rungSites[0]!.index !== 1 ||
      rungSites.some((r, i) => r.index !== i + 1))
    return fail("reference", "ladder", ladder, "consecutive numbered crossbars from one",
      "The fixed ladder lacks consecutive numbered rung affordances.");

  const leftRailSite = stations.find(
    (s) => s.id === ladder && s.site === holds.rails[0],
  );
  const rightRailSite = stations.find(
    (s) => s.id === ladder && s.site === holds.rails[1],
  );
  if (!leftRailSite || !rightRailSite)
    return fail("reference", "ladder", ladder, "both declared rail affordances",
      "The fixed ladder must declare both side rails.");

  // Check rung spacing (OSHA 1910.23(b)(2): 25-36 cm) and verticality.
  const firstRung = rungSites[0]!;
  const lastRung = rungSites[rungSites.length - 1]!;
  const spacing = rungSites[1]!.position.y - firstRung.position.y;
  if (!(spacing >= MIN_SPACING - 1e-6 && spacing <= MAX_SPACING + 1e-6))
    return fail("range", "ladder", spacing, "rung spacing in [0.25, 0.36] m (OSHA 1910.23)",
      "The ladder rung spacing lies outside OSHA 1910.23(b)(2).");
  for (let i = 1; i < rungSites.length; ++i) {
    const dy = rungSites[i]!.position.y - rungSites[i - 1]!.position.y;
    if (Math.abs(dy - spacing) > Film.FILM_REFINEMENT)
      return fail("range", "ladder", dy, "uniform rung spacing",
        "The ladder rungs are not uniformly spaced.");
  }
  const totalRise = lastRung.position.y - firstRung.position.y;
  const leanDrift = V.horizontalDistance(firstRung.position, lastRung.position);
  if (!(totalRise > 0) || leanDrift > Film.FILM_REFINEMENT)
    return fail("service", "ladder", leanDrift, "a vertical fixed ladder",
      "Leaning ladders are refused by the vertical fixed-ladder climb law.");

  const rungDiameter = firstRung.aperture;
  const clearWidth = firstRung.length;
  if (!rungDiameter || !clearWidth || !Number.isFinite(rungDiameter + clearWidth) ||
      rungSites.some((r) => r.aperture !== rungDiameter || r.length !== clearWidth) ||
      [leftRailSite, rightRailSite].some((s) => !(s.aperture && s.aperture > 0 &&
        s.length && s.length > 0 && Number.isFinite(s.aperture + s.length))))
    return fail("reference", "holds", ladder, "measured rail dimensions and uniform crossbar dimensions",
      "Every support needs a length and diameter.");
  const rungRadius = rungDiameter / 2;
  if (!(rungRadius > 0 && clearWidth >= 0.25))
    return fail("range", "ladder", clearWidth, "positive rung radius and clear width >= 0.25 m",
      "The ladder dimensions cannot admit the climber.");

  // Derive climber-facing horizontal basis from actual world positions so arbitrary
  // ladder yaw (0, 180, etc.) assigns left/right rails in climber space consistently.
  const ladderCenter: Vector = {
    x: firstRung.position.x,
    y: entry.position.y,
    z: firstRung.position.z,
  };
  const railDelta = V.subtract(
    leftRailSite.frame.position,
    rightRailSite.frame.position,
  );
  const railHoriz = Math.hypot(railDelta.x, railDelta.z);
  if (!(railHoriz > 0))
    return fail("reference", "ladder", ladder, "distinct side rails",
      "The ladder side rails coincide horizontally.");
  const railAxis: Vector = {
    x: railDelta.x / railHoriz,
    y: 0,
    z: railDelta.z / railHoriz,
  };
  const candA: Vector = { x: -railAxis.z, y: 0, z: railAxis.x };
  const toClimber = V.subtract(entry.position, ladderCenter);
  const dotA = toClimber.x * candA.x + toClimber.z * candA.z;
  const front: Vector = dotA >= 0 ? candA : { x: -candA.x, y: 0, z: -candA.z };
  const climberForward: Vector = { x: -front.x, y: 0, z: -front.z };
  // Right-handed: up (0,1,0) x forward = climber's anatomical left (+X in local frame).
  const climberLeft: Vector = {
    x: climberForward.z,
    y: 0,
    z: -climberForward.x,
  };
  const climbRotation = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    V.heading(climberForward),
  );

  // Validate climber stance relative to the ladder.
  const standoff = toClimber.x * front.x + toClimber.z * front.z;
  const lateral = toClimber.x * climberLeft.x + toClimber.z * climberLeft.z;
  const footLength = measure("footLength"), heel = measure("heel");
  const shoulderHeight = measure("shoulderHeight"), hipHeight = measure("hipHeight");
  const handBreadth = measure("handBreadth"), footBreadth = measure("footBreadth");
  const upper = measure("upperArm"), fore = measure("forearm");
  if (!(footLength && heel && heel > 0 && footLength > heel && shoulderHeight && hipHeight &&
      shoulderHeight > hipHeight && hipHeight > 0 && handBreadth && handBreadth > 0 &&
      footBreadth && footBreadth > 0 && upper && upper > 0 && fore && fore > 0 &&
      Number.isFinite(footLength + shoulderHeight + handBreadth + footBreadth + upper + fore)))
    return fail("reference", "ladder", ladder, "measured arms, hands, feet and standing heights",
      "The climber lacks the dimensions required to locate the supports.");
  if (clearWidth < 2 * Math.max(handBreadth, footBreadth))
    return fail("reach", "ladder", clearWidth, "room for both hands and both feet",
      "The paired supports cannot fit between the rails.");
  if (!(standoff > rungRadius && standoff <= upper + fore))
    return fail("reach", "ladder", standoff, "standing before the ladder within reach",
      "The climber stands too far from or behind the ladder rungs.");
  if (Math.abs(lateral) > clearWidth / 2)
    return fail("reach", "ladder", lateral, "standing between the ladder rails",
      "The climber is laterally outside the ladder rails.");

  const entryForward = Q.rotateVector(entry.rotation, { x: 0, y: 0, z: 1 });
  const facingCos = entryForward.x * climberForward.x +
    entryForward.z * climberForward.z;
  if (facingCos < Math.cos(facing * Q.DEG2RAD))
    return fail("reach", "ladder", Math.acos(Math.max(-1, Math.min(1, facingCos))) / Q.DEG2RAD,
      "facing the ladder within " + facing + " degrees",
      "The climber is not facing the ladder.");

  // Assign left/right rails in climber coordinates.
  const railInfo = (s: typeof leftRailSite) => {
    const pos = s.frame.position;
    const radius = s.aperture! / 2;
    const len = s.length!;
    const topY = pos.y + len / 2;
    return { site: s.site!, position: pos, radius, topY };
  };
  const rA = railInfo(leftRailSite);
  const rB = railInfo(rightRailSite);
  const aLeftDot = (rA.position.x - ladderCenter.x) * climberLeft.x +
    (rA.position.z - ladderCenter.z) * climberLeft.z;
  const rails = aLeftDot >= 0
    ? { left: rA, right: rB }
    : { left: rB, right: rA };

  // Validate optional landing for climbLadderAccess.
  let resolvedLanding: ILadderClimbClock["landing"];
  if (landing) {
    if (landing.direction === "down")
      return fail("service", "landing", landing.direction, "an ascending access onto the landing",
        "Descending off a landing requires an entered landing stance.");
    const surface = stations.find(
      (s) => s.id === landing.prop && s.site === landing.point,
    );
    if (!surface)
      return fail("reference", "landing", landing.prop, "a fixed landing prop and surface site",
        "The landing surface is missing or not fixed.");
    if (surface.frame.rotation.x !== 0 || surface.frame.rotation.z !== 0)
      return fail("service", "landing", landing.prop, "a horizontal landing surface",
        "The landing surface must be level.");
    // Step onto the landing just past its ladder-facing edge (by one foot length),
    // staying inside the declared surface depth so the hands can hold the rails
    // during transfer before standing upright on the landing.
    const toSurface = V.subtract(surface.frame.position, ladderCenter);
    const alongLanding = toSurface.x * climberForward.x +
      toSurface.z * climberForward.z;
    const halfDepth = surface.depth !== undefined ? surface.depth / 2 : 0;
    const edgeDist = Math.max(0, alongLanding - halfDepth);
    if (halfDepth > 0 && 2 * halfDepth < footLength)
      return fail("reach", "landing", halfDepth * 2, "a landing deep enough for the feet",
        "The measured sole extends beyond the landing.");
    // Leave room for a forefoot on either side of the ankle while turning
    // off the rails, bounded by the available deck beyond the heel.
    const desiredDist = halfDepth > 0
      ? Math.min(
          edgeDist + Math.max(heel, footLength - heel),
          alongLanding + halfDepth - (footLength - heel),
        )
      : alongLanding;
    const stand: Vector = halfDepth > 0 && desiredDist < alongLanding
      ? {
        x: surface.frame.position.x - climberForward.x * (alongLanding - desiredDist),
        y: surface.frame.position.y,
        z: surface.frame.position.z - climberForward.z * (alongLanding - desiredDist),
      }
      : V.copy(surface.frame.position);
    resolvedLanding =
      { prop: landing.prop, point: landing.point, frame: surface.frame, stand };
  }

  // Choose initial hand hold near shoulder height above entry floor.
  let startHandRung = Math.round((entry.position.y + shoulderHeight - firstRung.position.y) / spacing) +
    1;
  if (grips === "rungs") {
    if (resolvedLanding) {
      // With a landing, hands transition to the side rails at the top so initial
      // holds start near shoulder height on any available rung up to the top rung.
      startHandRung = Math.max(2, Math.min(startHandRung, rungSites.length));
    } else {
      const maxStart = rungSites.length - rungs;
      startHandRung = Math.min(startHandRung, maxStart);
    }
    if (
      !resolvedLanding &&
      (startHandRung < 2 ||
      startHandRung + rungs > rungSites.length)
    )
      return fail("reach", "rungs", rungs, "enough rungs above the initial hand hold",
        "The ladder has too few rungs above the hands for this climb.");
    if (rungs > rungSites.length)
      return fail("reach", "rungs", rungs, "at most the ladder's rung count",
        "The climb requests more rungs than the ladder has.");
  } else {
    if (rungs > rungSites.length)
      return fail("reach", "rungs", rungs, "at most the ladder's rung count",
        "The climb requests more rungs than the ladder has.");
    startHandRung = Math.max(2, Math.min(startHandRung, rungSites.length));
  }

  const railTop = Math.min(rails.left.topY, rails.right.topY);
  const highestGrip = railTop - handBreadth / 2;
  const startHandHeight = grips === "rungs"
    ? rungSites[startHandRung - 1]!.position.y
    : Math.min(highestGrip - rungs * spacing, entry.position.y + shoulderHeight);
  if (grips === "rails" && startHandHeight < firstRung.position.y + spacing)
    return fail("reach", "rungs", rungs, "side rails tall enough for the climb",
      "The ladder side rails end below the requested hand height.");

  // Jensen and Holland (2020), ipsilateral climbing. Each change of
  // support gets one beat of the declared window, including access.
  const order = [lead, lead === "right" ? "left" : "right"] as const;
  type Draft = Omit<ILadderClimbClock.IBeat, "start" | "end">;
  const drafts: Draft[] = [{ kind: "handsOn" }];
  for (let k = 1; k <= rungs; ++k) {
    const handRung = startHandRung + k;
    const onRail = grips === "rails" || handRung > rungSites.length;
    const height = onRail
      ? Math.min(highestGrip, startHandHeight + k * spacing)
      : rungSites[handRung - 1]!.position.y;
    for (const side of order) {
      drafts.push({
        kind: "move",
        limb: `${side}Hand`,
        rung: onRail ? undefined : handRung,
        height,
        onRail,
      });
      drafts.push({ kind: "move", limb: `${side}Foot`, rung: k });
    }
  }
  if (resolvedLanding) {
    const height = Math.min(
      highestGrip,
      resolvedLanding.frame.position.y + hipHeight,
    );
    for (const side of order)
      drafts.push({ kind: "move", limb: `${side}Hand`, height, onRail: true });
    for (const side of order)
      drafts.push({ kind: "move", limb: `${side}Foot`, onLanding: true });
    drafts.push({ kind: "handsFree" });
  }
  const beats: ILadderClimbClock.IBeat[] = [];
  const anchors: Record<string, number> = {};
  const events: { name: string; filmSecond: number }[] = [];
  const limbCount: Record<ILadderClimbClock.Limb, number> = {
    rightHand: 0,
    rightFoot: 0,
    leftHand: 0,
    leftFoot: 0,
  };
  let moveIndex = 0;
  let prevTime = 0;
  for (let i = 0; i < drafts.length; ++i) {
    const d = drafts[i]!;
    const endTime = i + 1 === drafts.length
      ? seconds
      : seconds * ((i + 1) / drafts.length);
    if (!(endTime > prevTime))
      return fail("timing", "end", seconds, "distinct climb beat boundaries",
        "The climb window cannot resolve the individual limb beats.");
    const beat: ILadderClimbClock.IBeat = {
      kind: d.kind,
      ...(d.limb ? { limb: d.limb } : {}),
      start: prevTime,
      end: endTime,
      ...(d.rung !== undefined ? { rung: d.rung } : {}),
      ...(d.height !== undefined ? { height: d.height } : {}),
      ...(d.onRail ? { onRail: true } : {}),
      ...(d.onLanding ? { onLanding: true } : {}),
    };
    beats.push(beat);
    if (d.kind === "handsOn") {
      anchors.handsOn = endTime;
      events.push({ name: "handsOn", filmSecond: endTime });
    } else if (d.kind === "move" && d.limb) {
      ++moveIndex;
      const n = ++limbCount[d.limb];
      const relName = `${d.limb}Release${n}`;
      const conName = `${d.limb}Contact${n}`;
      const moveName = `move${moveIndex}`;
      anchors[relName] = prevTime;
      anchors[conName] = endTime;
      anchors[moveName] = endTime;
      events.push(
        { name: relName, filmSecond: prevTime },
        { name: conName, filmSecond: endTime },
        { name: moveName, filmSecond: endTime },
      );
    } else if (d.kind === "handsFree") {
      anchors.handsFree = endTime;
      events.push({ name: "handsFree", filmSecond: endTime });
    }
    prevTime = endTime;
  }

  const backDist = standoff;
  const finalFootY = resolvedLanding
    ? resolvedLanding.frame.position.y
    : rungSites[rungs - 1]!.position.y + rungRadius;
  const exitPos: Vector = resolvedLanding
    ? V.copy(resolvedLanding.stand)
    : {
        x: ladderCenter.x + front.x * backDist,
        y: finalFootY,
        z: ladderCenter.z + front.z * backDist,
      };

  return {
    success: true,
    value: {
      ladder,
      grips,
      rungs,
      rungRadius,
      standoff,
      footBreadth,
      handBreadth,
      forefoot: footLength - heel,
      clearWidth,
      spacing,
      ladderCenter,
      front,
      climberLeft,
      climbRotation,
      rails,
      rungSites: rungSites.map(({ index, site, position }) => ({
        index,
        site,
        position,
      })),
      ...(resolvedLanding ? { landing: resolvedLanding } : {}),
      startHandRung,
      startHandHeight,
      entry: structuredClone(entry),
      exit: { position: exitPos, rotation: climbRotation },
      exitBase: resolvedLanding ? "standing" : "hanging",
      startName: part.props.start,
      endName: part.props.end,
      seconds,
      beats,
      anchors,
      events,
    },
  };
}
// OSHA 1910.23(b)(2) fixed-ladder rung spacing bounds in metres.
const MIN_SPACING = 0.25;

const MAX_SPACING = 0.36;
