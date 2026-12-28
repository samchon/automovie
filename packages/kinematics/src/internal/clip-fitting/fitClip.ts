import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieClipFit,
  IAutoMovieClipFitReport,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { readWritten } from "../staging-reading/readWritten";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { ClipFrameReader } from "./ClipFrameReader";
import type { ClipReflections } from "./ClipReflections";
import type { IClipFrame } from "./IClipFrame";
import type { IClipHold } from "./IClipHold";
import type { IClipKeys } from "./IClipKeys";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import type { IClipPose } from "./IClipPose";
import type { IClipSpan } from "./IClipSpan";
import type { IClipTouch } from "./IClipTouch";
import type { IClipTransfer } from "./IClipTransfer";
import type { IClipWay } from "./IClipWay";
import { addClipSeconds } from "./addClipSeconds";
import { carryClipEnds } from "./carryClipEnds";
import { checkClipClock } from "./checkClipClock";
import { clipFinding } from "./clipFinding";
import { compareClipPoses } from "./compareClipPoses";
import { compareClipSizes } from "./compareClipSizes";
import { compareRigValues } from "./compareRigValues";
import { findContactSpans } from "./findContactSpans";
import { findRigCoordinates } from "./findRigCoordinates";
import { fitContactPlaces } from "./fitContactPlaces";
import { guardClipTurns } from "./guardClipTurns";
import { keyClipPoses } from "./keyClipPoses";
import { listClipOmissions } from "./listClipOmissions";
import { listClipSeconds } from "./listClipSeconds";
import { listRigChain } from "./listRigChain";
import { measureClipArrival } from "./measureClipArrival";
import { measureClipScale } from "./measureClipScale";
import { nameRigCoordinate } from "./nameRigCoordinate";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareClipBody } from "./prepareClipBody";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareClipJoints } from "./prepareClipJoints";
import { prepareClipLinks } from "./prepareClipLinks";
import { prepareClipTouches } from "./prepareClipTouches";
import { prepareHoldSamples } from "./prepareHoldSamples";
import { prepareTouchMotion } from "./prepareTouchMotion";
import { readCarrierTravel } from "./readCarrierTravel";
import { sampleClip } from "./sampleClip";
import { seeClipTouch } from "./seeClipTouch";
import { seeRigTouch } from "./seeRigTouch";
import { settleClipFit } from "./settleClipFit";
import { startClipBody } from "./startClipBody";
import { sweepClipLinks } from "./sweepClipLinks";
import { sweepClipPose } from "./sweepClipPose";
import { transferAttitudes } from "./transferAttitudes";
import { visitTouchPlans } from "./visitTouchPlans";
import { warnClipFit } from "./warnClipFit";
import { writeClipStatements } from "./writeClipStatements";

/**
 * Turn a recording into statements for a rig without solving a pose.
 *
 * All seconds are known from the start. So the touches get their edges and one place
 * from their whole spans, the solution of each joint is chosen for the whole recording,
 * and the keys are taken last, from the finished movement.
 *
 * What cannot be read of the request is left out first, so the steps meet only names that
 * exist. Each finding is told at the place that the entry had in the request.
 *
 * @reference [UniVRM](https://github.com/vrm-c/UniVRM): uniform scale factor on root displacement.
 * @reference [Holosoma](https://github.com/amazon-far/holosoma): contact conditions layered above the transferred pose.
 */
export function fitClip(
  stated: AutoMovieKinematicsClipFitting.IProps,
): IAutoMovieStagingResult<IAutoMovieClipFit, IAutoMovieClipFit> {
  const findings: StagedFinding[] = [];
  const coordinateName = nameRigCoordinate(stated.rig);
  const settled: ReturnType<typeof settleClipFit> = settleClipFit(
    stated,
    findings,
    coordinateName,
  );
  const { clip, rig, tolerance } = settled.props;
  let { props, origins } = settled;
  /** Tell findings of a step, whose numbers of entries are those of the settled map. */
  const tell = (told: readonly StagedFinding[]): void => {
    findings.push(...told.map((finding) => {
      const [top, list, index, ...rest] = finding.segments;
      if (
        top !== "map" || typeof index !== "number" || (list !== "pairs" && list !== "chains" && list !== "contacts")
      )
        return finding;
      return { ...finding, segments: [top, list, origins[list][index]!, ...rest] };
    }));
  };

  const links: readonly IClipLink[] = prepareClipLinks(props, settled.lookup);
  const compared: IClipFrame = {
    time: 0,
    jumps: false,
    numbers: new Float64Array(),
    ...sweepClipLinks(links, ({ rest, compare }) => ({ ...rest, rotation: compare })),
  };
  const leaders = orderClipLeaders(rig);
  const values: Float64Array = compareRigValues(
    rig,
    props.map.place.values ?? [],
    leaders,
  );
  const { position, rotation }: IAutoMovieRigidTransform = props.map.place.root;
  const root = Float64Array.of(position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w);
  const { pairs, chains, ends, contacts } = props.map;
  // A sole attitude pair at the root reads its seven supplied components
  // verbatim. Only direction alignment or another site needs a rig sweep.
  const descendants = pairs.some(({ to, align }) => to !== rig.links[0]!.id || align === "direction");
  const rested = descendants || chains.length || ends.length || contacts.length
    ? sweepClipPose(rig, { root, values })
    : root;
  const sweep = (pose: IClipPose): Float64Array => sweepClipPose(rig, pose);

  const { joints, findings: aimed } = prepareClipJoints(
    props,
    links,
    compared,
    rested,
  );
  tell(aimed);
  const every: readonly (IClipTouch | string)[] = prepareClipTouches(
    props,
    links,
    compared,
    rested,
  );
  const sound: number[] = [];
  const touches: IClipTouch[] = [];
  every.forEach((touch, index) => {
    if (typeof touch === "string") {
      tell([clipFinding("error", {
        kind: "range",
        segments: ["map", "contacts", index, "chain"],
        value: null,
        expected: "Two chains with a length above 0",
        reason: `The chain of ${props.map.contacts[index]!.id} ${touch}, so the touch is left out.`,
        fix: "Name the carrier at which the chain begins, and a site away from it.",
      })]);
      return;
    }
    touches.push(touch);
    sound.push(index);
  });
  props =
    { ...props, map: { ...props.map, contacts: touches.map(({ entry }) => entry) } };
  origins =
    { ...origins, contacts: sound.map((index) => origins.contacts[index]!) };
  const { map } = props;

  // What the sampling may miss counts in the lengths of the rig, and no factor is above the greatest one.
  const size: number = map.scale ?? compareClipSizes(map, rig, links, compared, rested);
  const greatest: number = map.scale ??
    touches.reduce((most, { ratio }) => Math.max(most, ratio), size);
  const numbers: readonly IClipNumber[] = map.channels.map(
    ({ node, path, component, factor, error }) => {
      const track = settled.lookup(node, path)!;
      // Slerp chooses a hemisphere for the whole arc, but a scalar
      // mapped from a quaternion sees the stored sign at the next key.
      const inverted = new Set<number>();
      if (path === "rotation" && track.interpolation === "linear") {
        const { times, values } = track;
        for (let k = 1; k < times.length; ++k) {
          let dot = 0;
          for (let c = 0; c < 4; ++c) dot += values[4 * k + c]! * values[4 * (k - 1) + c]!;
          if (dot < 0 && values[4 * k + component] !== 0) inverted.add(times[k]!);
        }
      }
      return {
        track,
        ...(inverted.size && { inverted }),
        component,
        width: track.values.length / track.times.length / (track.interpolation === "cubicspline" ? 3 : 1),
        error: error / Math.abs(factor),
      };
    },
  );
  const reflections: ClipReflections = new Map();
  const direct = declaredTravel(props, links, compared, joints.length);
  const readFrame: ClipFrameReader | undefined = direct ? undefined
    : prepareClipFrames(clip, links, numbers, undefined, reflections);
  let uncertainScale = false;
  const sourceSeconds = direct ?? listClipSeconds(props, links, numbers, reflections, () => { uncertainScale = true; });
  let exhausted = false;
  const first: readonly IClipFrame[] = direct ?? sampleClip(
    readFrame!,
    links,
    numbers,
    sourceSeconds,
    { ...tolerance, distance: tolerance.distance / greatest },
    () => { exhausted = true; },
  );
  if (exhausted) tell([clipFinding("warning", {
    kind: "undecided", segments: ["clip"], value: clip.duration,
    expected: "A continuous recording within the requested motion tolerances",
    reason: "The recording exceeded the refinement budget before all continuous pieces could be checked.",
    fix: "Split near singular turns or supply shorter, well-conditioned pieces.",
  })]);
  // The keys of a cubic track state its rates, so its speed can be read at any second.
  const rated: boolean = !touches.length || links.every((
    { used, translation, rotation: turned, scale: sized },
  ) =>
    !used || [translation, turned, sized].every((track) => !track || track.times.length === 1 || track.interpolation === "cubicspline"));
  const inferred: IClipSpan[][] = [];
  const arrivals = new Map<number, Map<number, number>>();
  const warnings: StagedFinding[][] = [];
  const searches = new Map<string, number>();
  visitTouchPlans(links, touches, (plan, contact) => {
    const touch = touches[contact]!;
    const { when } = touch.entry;
    if (when.type === "stated") {
      // Select the incoming derivative from the original support-relative
      // polynomial. A scalar key cannot change which velocity arrived.
      const speeds = new Map<number, number>();
      arrivals.set(contact, speeds);
      const ordered = [...when.spans].sort((a, b) => a.start - b.start);
      let i = 0;
      for (const piece of prepareTouchMotion(plan, touch, clip.duration)) {
        while (i < ordered.length && ordered[i]!.start <= piece.end) {
          const { start } = ordered[i++]!;
          if (start <= piece.start) continue;
          const normal = piece.read(start, start)?.[2];
          if (normal) speeds.set(start, Math.max(0, -(normal[0] / 2 + normal[1] / 2)));
        }
        if (i === ordered.length) break;
      }
      return;
    }
    if (plan.curves) {
      const query = JSON.stringify([touch.point, touch.support, when.speed, when.distance, when.gap, when.least]);
      const earlier = searches.get(query);
      if (earlier !== undefined) {
        inferred[contact] = inferred[earlier]!.map((span) => ({ ...span, contact, during: { ...span.during } }));
        warnings[contact] = warnings[earlier]!.map((finding) => ({
          ...finding, segments: ["map", "contacts", contact, "when"],
        }));
        return;
      }
      searches.set(query, contact);
    }
    const notices: StagedFinding[] = [];
    warnings[contact] = notices;
    inferred[contact] = findContactSpans(
        when,
        prepareTouchMotion(plan, touch, clip.duration),
        tolerance.time,
        (before, after) => {
          notices.push(clipFinding("warning", {
            kind: "undecided",
            segments: ["map", "contacts", contact, "when"],
            value: [before, after],
            expected: `A contact edge within ${tolerance.time} s`,
            reason: `The recording leaves contact unresolved between ${before} s and ${after} s at this clock precision.`,
            fix: "State the contact span explicitly if the edge must lie at a particular second.",
          }));
        },
      ).map(({ start, end, arrives, cutAfter, begin, finish }): IClipSpan => {
        const width = finish[0] - begin[1];
        const uncertainty = (finish[1] - finish[0]) + (begin[1] - begin[0]);
        const seconds = width + uncertainty / 2;
        return { contact, during: { start, end }, arrives, cutAfter, seconds };
      });
  });
  const spans: readonly IClipSpan[] = touches.flatMap((touch, contact) => {
    const { when } = touch.entry;
    if (when.type === "found") {
      tell(warnings[contact]!);
      return inferred[contact]!;
    }
    const intervals: readonly IAutoMovieMotionInterval[] = when.spans;
    return intervals.map((during) => {
      const arrives = arrivals.get(contact)?.get(during.start);
      return { contact, during, ...(arrives !== undefined && { arrives }) };
    });
  });
  const borne: number | null = map.scale ?? measureClipScale(touches, spans);
  const scale: number = borne ?? size;
  if (borne === null)
    tell([clipFinding("warning", {
      kind: "missing", segments: ["map", "scale"], value: null, expected: "A factor, or a touch from which it follows",
      reason: `${touches.length ? "None of the touches was found in the recording" : "No touch is stated"}, so nothing tells which chain carries the body. ${size} is taken, the distance of the two mapped links that lie farthest apart over that in the recording.`,
      fix: "State the scale, or thresholds for a body of this size.",
    })]);
  const pace: number = map.pace ?? Math.sqrt(scale);
  const carrier = readCarrierTravel(map, links, clip.duration, clip.loop === "repeat", scale, tolerance.distance);
  const edges = new Set(spans.flatMap(({ during }) => [during.start, during.end]));
  for (const t of carrier.firm) edges.add(t);
  const { frames, fits, unresolved } = direct ? { frames: direct, fits: undefined, unresolved: false } : guardClipTurns(
    addClipSeconds(readFrame!, first, [...edges]), readFrame!, joints.find(({ link }) => link === 0)!,
    links, compared, map.place.turn, clip.loop === "repeat", tolerance.angle,
  );
  if (unresolved || uncertainScale) tell([clipFinding("warning", {
    kind: "undecided", segments: ["clip"], value: clip.duration,
    expected: `A root attitude within ${tolerance.angle} degrees`,
    reason: "The recording does not establish a continuous root turn within the requested angle.",
    fix: "Split the rotation into shorter, nonsingular arcs and key each scale reversal.",
  })]);

  const transfer: IClipTransfer = transferAttitudes(
    props,
    links,
    joints,
    compared,
    frames,
    values,
    scale,
    leaders,
  );
  const resolve = map.channels.length ? findRigCoordinates(rig) : undefined;
  const channels: readonly number[] = map.channels.map(
    ({ to }) => resolve!({ of: to })!.coordinates[0]!,
  );
  const cut: Map<number, IClipTransfer.ICut> = new Map(transfer.cut);
  const applyChannels = (pose: IClipPose, frame: IClipFrame): void => map.channels.forEach((
    { factor, offset },
    index,
  ) => {
    const coordinate: number = channels[index]!;
    const { least, most } = rig.coordinates[coordinate]!;
    const value: number = frame.numbers[index]! * factor + offset;
    const kept: number = Math.min(most, Math.max(least, value));
    pose.values[coordinate] = kept;
    if (Math.abs(value - kept) > (cut.get(coordinate)?.most ?? 0))
      cut.set(coordinate, { most: Math.abs(value - kept), at: frame.time });
  });
  if (channels.length) transfer.poses.forEach((pose, second) => applyChannels(pose, frames[second]!));

  // Sampling the root or a moving support alone never needs a rig sweep.
  const bodies: Float64Array[] = [];
  const bodyAt = (index: number): Float64Array => {
    bodies[index] ??= sweep(transfer.poses[index]!);
    return bodies[index]!;
  };
  const place = prepareClipBody(rig);
  const holding: readonly IAutoMovieDirections[] = touches.map(
    ({ entry, siteIndex }) => entry.hold ?? rig.rig.sites![siteIndex!]!.holds ?? {},
  );
  const travel = frames.map(({ time, jumps }, i) =>
    carrier.read(time, jumps ? -1 : frames[i - 1]?.jumps ? 1 : undefined));
  const firm: readonly number[] = frames.flatMap(({ time, jumps }, index) =>
    index === 0 || index === frames.length - 1 || edges.has(time) || jumps || frames[index - 1]!.jumps || frames[index + 1]?.jumps
      ? [index]
      : [],
  );
  // Zero records both sides. Later contacts cannot make that coordinate one-sided again.
  const contactSides: Map<number, Map<number, -1 | 0 | 1>> = new Map();
  const timeToFrame: Map<number, number> = new Map(
    spans.length ? frames.map(({ time }, index) => [time, index] as const) : [],
  );
  const touchCoords = new Map<number, readonly number[]>();
  const coordinatesOf = (end: number) => {
    const known = touchCoords.get(end);
    if (known) return known;
    const coords: number[] = [];
    for (const link of listRigChain(rig, end)) {
      const { first, count } = rig.links[link]!;
      for (let d = 0; d < count; ++d) coords.push(first + d);
    }
    touchCoords.set(end, coords);
    return coords;
  };
  const markSide = (
    frame: number | undefined,
    coords: readonly number[],
    side: -1 | 1,
  ): void => {
    if (frame === undefined || coords.length === 0) return;
    let mapAt: Map<number, -1 | 0 | 1> | undefined = contactSides.get(frame);
    if (mapAt === undefined) {
      mapAt = new Map();
      contactSides.set(frame, mapAt);
    }
    for (const c of coords) {
      const prev: -1 | 0 | 1 | undefined = mapAt.get(c);
      if (prev === undefined) mapAt.set(c, side);
      else if (prev === -side) mapAt.set(c, 0);
    }
  };
  const byContact: number[][] = touches.map(() => []);
  for (const [index, { contact, during: { start, end } }] of spans.entries()) {
    byContact[contact]!.push(index);
    const coords: readonly number[] = coordinatesOf(touches[contact]!.endIndex!);
    markSide(timeToFrame.get(start), coords, 1);
    const finish = timeToFrame.get(end)!;
    markSide(frames[finish - 1]?.jumps ? finish - 1 : finish, coords, -1);
  }
  const keyTimes: ReadonlySet<number> | undefined = rated || !contactSides.size
    ? undefined
    : new Set(sourceSeconds.map(({ time }) => time));
  const keys: IClipKeys = keyClipPoses(
    props,
    frames,
    transfer.poses,
    bodyAt,
    sweep,
    firm,
    contactSides,
    keyTimes,
    travel,
    fits,
    numbers,
    carrier.incoming,
    leaders,
    place,
    channels,
    direct !== undefined,
  );
  const offset = props.from.offset === undefined ? 0 : readWritten(props.from.offset);
  const clock = checkClipClock(frames, keys, offset ?? 0, pace, tolerance,
    channels.map((coordinate, i) => ({ coordinate, error: map.channels[i]!.error })));
  if (carrier.unresolved || clock.unresolved)
    tell([clipFinding("warning", {
      kind: "undecided", segments: ["clip"], value: clip.duration,
      expected: "Distinct instants within the requested time and motion tolerances",
      reason: "A carrier velocity change or the staging clock leaves the requested motion unresolved.",
      fix: "Move the start nearer zero or lengthen the shortest interval.",
    })]);
  const estimated = new Set<number>();
  const empty = new Float64Array();
  const seen = (contact: number, index: number) => {
    const touch = touches[contact]!;
    return seeRigTouch(touch, frames[index]!, touch.entry.stands ? bodyAt(index) : empty, scale);
  };
  const separated = spans.map((span) => {
    const { contact, during } = span;
    const i = timeToFrame.get(during.end)!;
    if (!frames[i - 1]?.jumps || touches[contact]!.entry.when.type !== "stated") return span;
    const before = seen(contact, i - 1);
    const after = seen(contact, i);
    const a = before.position;
    const b = after.position;
    if (a.x === b.x && a.y === b.y && a.z === b.z && Q.angle(before.rotation, after.rotation) === 0) return span;
    return { ...span, cutAfter: true };
  });
  const holds: readonly IClipHold[] = !spans.length ? [] : fitContactPlaces(
    touches, separated, frames, seen,
    holding,
    prepareHoldSamples(props, links, touches, frames, keys, scale, (contact) => estimated.add(contact), carrier, leaders),
    (first, contact) => { if (estimated.has(first)) estimated.add(contact); },
  );
  const conflicts = new Set<number>();
  for (const contact of estimated) {
    const touch = touches[contact]!;
    const { id, when } = touch.entry;
    // A sampled endpoint outside the fixed plane already proves a
    // conflict. Report its uncertain magnitude with that same finding.
    if (when.type === "stated" && holding[contact]!.y?.type !== "rested" &&
        byContact[contact]!.some((index) => {
          const { start, end } = spans[index]!.during;
          return [start, end].some((t) => {
            const i = timeToFrame.get(t)!;
            if (t === end && frames[i - 1]?.jumps) return false;
            return Math.abs(seen(contact, i).position.y) > tolerance.distance;
          });
        })) {
      conflicts.add(contact);
      continue;
    }
    tell([clipFinding("warning", {
      kind: "undecided", segments: ["map", "contacts", contact, "when"],
      value: id, expected: `A hold determined within ${tolerance.distance} m`,
      reason: `The mean, slide and lift of ${id} are sampled estimates. The motion between samples could not be bounded.`,
      fix: "Review the contact or state the hold and its limits directly.",
    })]);
  }
  const ways: readonly IClipWay[] = carryClipEnds(
    props,
    links,
    compared,
    frames,
    rested,
    firm,
    findings,
  );
  const moved: readonly number[] = [...transfer.moved, ...channels];
  const written: readonly IAutoMovieStagingStatement[] = writeClipStatements(
    props,
    frames,
    touches,
    spans,
    holds,
    ways,
    keys,
    moved,
    pace,
    coordinateName,
    clock.inserts,
  );
  const names: Set<string> = new Set();
  const statements: IAutoMovieStagingStatement[] = [];
  const duplicates: IAutoMovieStagingStatement[] = [];
  for (const statement of written) {
    if (names.has(statement.id)) duplicates.push(statement);
    else {
      names.add(statement.id);
      statements.push(statement);
    }
  }
  tell(
    duplicates.map(({ id }) =>
      clipFinding("error", {
        kind: "duplicate",
        segments: ["map"],
        value: id,
        expected: "Names from which every statement gets one of its own",
        reason: `Two statements would be named ${id}. The first one counts, and touches come first.`,
        fix: "Rename the touch, or the recording.",
      }),
    ),
  );

  const report: IAutoMovieClipFitReport = {
    scale,
    pace,
    gravity: scale / (pace * pace),
    error: { distance: keys.distance, angle: keys.angle, time: clock.drift },
    keys: keys.kept.reduce((count, i) => count + (frames[i]!.jumps ? 0 : 1) + (clock.inserts.get(i)?.length ?? 0), 0),
    omitted: listClipOmissions(props, links, transfer.lost),
    clipped: [...cut].sort(([one], [other]) => one - other).map(
      ([coordinate, { most, at }]) => ({
        coordinate: coordinateName(coordinate),
        most,
        at,
      }),
    ),
    residual: rig.links.flatMap(({ id }, link) => {
      if (!link) return []; // The root receives its requested attitude directly.
      let most: number = 0;
      let at: number = 0;
      transfer.wanted.get(link)?.forEach((attitude, second) => {
        const missing: number = M.degrees(
          Q.angle(attitude, quaternionAt(bodyAt(second), 7 * link + 3)),
        );
        if (missing <= most) return;
        most = missing;
        at = frames[second]!.time;
      });
      return most > tolerance.angle ? [{ link: id, most, at }] : [];
    }),
    contacts: touches.map((touch, contact) => {
      const own: readonly number[] = byContact[contact]!;
      const factor: number = (touch.entry.stands ? scale : (touch.entry.scale ?? scale)) / pace;
      let slide = 0;
      let lift = 0;
      let arrives = 0;
      const height = (index: number): number => seeClipTouch(touch, frames[index]!).position.y;
      for (const index of own) {
        slide = Math.max(slide, holds[index]!.slide);
        lift = Math.max(lift, holds[index]!.lift);
        const start = timeToFrame.get(spans[index]!.during.start)!;
        arrives = Math.max(arrives, factor * (frames[start - 1]?.jumps && height(start - 1) !== height(start) ? 0 :
          spans[index]!.arrives ?? measureClipArrival(frames, height, start)));
      }
      return {
        id: touch.entry.id,
        spans: own.map((index) => spans[index]!.during),
        slide,
        lift,
        arrives,
      };
    }),
    seam: clip.loop === "repeat"
      ? { ...compareSeam(transfer.poses, sweep, place), time: 0 }
      : null,
  };
  tell(warnClipFit(props, frames, bodyAt, spans, holds, conflicts, place));
  return answerWith<IAutoMovieClipFit>(
    {
      statements,
      report,
      start: startClipBody(props, transfer.poses[0]!, keys.rates[0]!, pace, coordinateName, leaders),
    },
    findings,
  );
}

/**
 * Translation of an unparented carrier is already a sequence of Hermite
 * pieces after the rigid change of axes and uniform scaling. Its native
 * velocities (including both sides of a corner) enter key reduction in
 * readCarrierTravel. No other motion here needs an interior source sample.
 */
function declaredTravel(
  props: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  joints: number,
): readonly IClipFrame[] | undefined {
  const { clip, map } = props;
  if (joints !== 1 || map.slides.length || map.channels.length || map.contacts.length ||
      map.ends.length || clip.loop === "repeat" || !Number.isFinite(clip.duration)) return undefined;
  const index = map.carrier === undefined ? 0 : links.findIndex(({ id }) => id === map.carrier);
  const link = links[index]!;
  if (link.parent >= 0 || link.rotation || link.scale || links.some((other) => other.used && other !== link))
    return undefined;
  const track = link.translation;
  if (track && (track.times[0] !== 0 || track.times.at(-1) !== clip.duration ||
      !track.values.every(Number.isFinite) || !track.times.every(Number.isFinite))) return undefined;
  const posture = link.compare === link.rest.rotation ? compared : sweepClipLinks(links, (one) => one.rest);
  const frame = (time: number, jumps: boolean, key: number): IClipFrame => {
    const places = track ? new Float64Array(compared.places.length) : compared.places;
    if (track) {
      const at = track.interpolation === "cubicspline" ? 9 * key + 3 : 3 * key;
      for (let c = 0; c < 3; ++c) places[3 * index + c] = track.values[at + c]!;
    }
    return { time, jumps, places, turns: posture.turns, mirrors: posture.mirrors, numbers: compared.numbers };
  };
  if (!track) return clip.duration ? [frame(0, false, 0), frame(clip.duration, false, 0)] : [frame(0, false, 0)];
  if (track.interpolation !== "step") return track.times.map((t, i) => frame(t, false, i));
  // Preserve the same pre-cut anchors and duplicated clocks as mixed
  // clips. The incoming side still owns the previous stored value.
  const seconds = listClipSeconds(props, links, []);
  const frames: IClipFrame[] = [];
  let key = 0;
  for (const [i, { time, jumps }] of seconds.entries()) {
    while (key + 1 < track.times.length && track.times[key + 1]! <= time) ++key;
    frames.push(frame(time, false, key));
    if (jumps) frames.push(frame(seconds[i + 1]!.time, true, key));
  }
  return frames;
}

/** The first and the last pose, both seen from their root, because the way of a pass is no error. */
function compareSeam(
  poses: readonly IClipPose[],
  sweep: (pose: IClipPose) => Float64Array,
  place: ReturnType<typeof prepareClipBody>,
): { readonly distance: number; readonly angle: number } {
  const root: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  return compareClipPoses(
    place(sweep({ root, values: poses[0]!.values })),
    place(sweep({ root, values: poses.at(-1)!.values })),
  );
}
