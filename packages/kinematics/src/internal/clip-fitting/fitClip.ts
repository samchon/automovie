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
import { clipFinding } from "./clipFinding";
import { compareClipPoses } from "./compareClipPoses";
import { compareClipSizes } from "./compareClipSizes";
import { compareRigValues } from "./compareRigValues";
import { findContactSpans } from "./findContactSpans";
import { findRigCoordinates } from "./findRigCoordinates";
import { findRigEnd } from "./findRigEnd";
import { fitContactPlaces } from "./fitContactPlaces";
import { guardClipTurns } from "./guardClipTurns";
import { keyClipPoses } from "./keyClipPoses";
import { listClipOmissions } from "./listClipOmissions";
import { listClipSeconds } from "./listClipSeconds";
import { listRigChain } from "./listRigChain";
import { measureClipArrival } from "./measureClipArrival";
import { measureClipScale } from "./measureClipScale";
import { nameRigCoordinate } from "./nameRigCoordinate";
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

  const links: readonly IClipLink[] = prepareClipLinks(props);
  const compared: IClipFrame = {
    time: 0,
    jumps: false,
    numbers: new Float64Array(),
    ...sweepClipLinks(links, ({ rest, compare }) => ({ ...rest, rotation: compare })),
  };
  const values: Float64Array = compareRigValues(
    rig,
    props.map.place.values ?? [],
  );
  const { position, rotation }: IAutoMovieRigidTransform = props.map.place.root;
  const rested: Float64Array = sweepClipPose(rig, {
    root: Float64Array.of(
      position.x,
      position.y,
      position.z,
      rotation.x,
      rotation.y,
      rotation.z,
      rotation.w,
    ),
    values,
  });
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
  const size: number = compareClipSizes(map, rig, links, compared, rested);
  const greatest: number = map.scale ??
    touches.reduce((most, { ratio }) => Math.max(most, ratio), size);
  const numbers: readonly IClipNumber[] = map.channels.map(
    ({ node, path, component, factor, error }) => {
      const track = clip.tracks.find(({ channel }) => channel.kind === "node" && channel.node === node && channel.path === path)!;
      return {
        track,
        component,
        width: track.values.length / track.times.length / (track.interpolation === "cubicspline" ? 3 : 1),
        error: error / Math.abs(factor),
      };
    },
  );
  const readFrame: ClipFrameReader = prepareClipFrames(clip, links, numbers);
  const reflections = new Set<number>();
  let uncertainScale = false;
  const sourceSeconds = listClipSeconds(props, links, numbers, reflections, () => { uncertainScale = true; });
  const first: readonly IClipFrame[] = sampleClip(
    readFrame,
    links,
    numbers,
    sourceSeconds,
    { ...tolerance, distance: tolerance.distance / greatest },
  );
  // The keys of a cubic track state its rates, so its speed can be read at any second.
  const rated: boolean = links.every((
    { used, translation, rotation: turned, scale: sized },
  ) =>
    !used || [translation, turned, sized].every((track) => !track || track.times.length === 1 || track.interpolation === "cubicspline"));
  // Keep the first sample strictly within half the time tolerance of the edge.
  const snap = (second: number): number => {
    const half: number = tolerance.time / 2;
    let lo: number = 0;
    let hi: number = first.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (second - first[mid]!.time >= half) lo = mid + 1;
      else hi = mid;
    }
    const frame: IClipFrame | undefined = first[lo];
    return frame && frame.time - second < half ? frame.time : second;
  };
  const inferred: IClipSpan[][] = [];
  const warnings: StagedFinding[][] = [];
  const searches = new Map<string, number>();
  visitTouchPlans(links, touches, (plan, contact) => {
    const touch = touches[contact]!;
    const { when } = touch.entry;
    if (when.type !== "found") return;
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
    const least: number = tolerance.time;
    return intervals.map((during, index): IClipSpan => {
      const { start, end } = during;
      // Two edges closer than the clock can share a sample. Keep them distinct,
      // including the edges on opposite sides of a short gap.
      if (end - start < tolerance.time) return { contact, during };
      const before = intervals[index - 1];
      const after = intervals[index + 1];
      const from = before && start - before.end < tolerance.time ? start : snap(start);
      const to = after && after.start - end < tolerance.time ? end : snap(end);
      return { contact, during: to > from && to - from >= least ? { start: from, end: to } : during };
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
  for (const t of carrier?.firm ?? []) edges.add(t);
  const { frames, fits, unresolved } = guardClipTurns(
    addClipSeconds(readFrame, first, [...edges]), readFrame, joints.find(({ link }) => link === 0)!,
    links, compared, map.place.turn, clip.loop === "repeat", tolerance.angle, reflections,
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
  );
  const channels: readonly number[] = map.channels.map(
    ({ to }) => findRigCoordinates(rig, { of: to })!.coordinates[0]!,
  );
  const cut: Map<number, IClipTransfer.ICut> = new Map(transfer.cut);
  const applyChannels = (pose: IClipPose, frame: IClipFrame, report: boolean): void => map.channels.forEach((
    { factor, offset },
    index,
  ) => {
    const coordinate: number = channels[index]!;
    const { least, most } = rig.coordinates[coordinate]!;
    const value: number = frame.numbers[index]! * factor + offset;
    const kept: number = Math.min(most, Math.max(least, value));
    pose.values[coordinate] = kept;
    if (report && Math.abs(value - kept) > (cut.get(coordinate)?.most ?? 0))
      cut.set(coordinate, { most: Math.abs(value - kept), at: frame.time });
  });
  transfer.poses.forEach((pose, second) => applyChannels(pose, frames[second]!, true));

  const bodies: readonly Float64Array[] = transfer.poses.map(sweep);
  const holding: readonly IAutoMovieDirections[] = touches.map(
    ({ entry, site }) => entry.hold ?? rig.rig.sites!.find(({ id }) => id === site)!.holds ?? {},
  );
  const travel = carrier && frames.map(({ time }) => carrier.read(time));
  const firm: readonly number[] = frames.flatMap(({ time, jumps }, index) =>
    index === 0 || index === frames.length - 1 || edges.has(time) || jumps || frames[index - 1]!.jumps
      ? [index]
      : [],
  );
  // Zero records both sides. Later contacts cannot make that coordinate one-sided again.
  const contactSides: Map<number, Map<number, -1 | 0 | 1>> = new Map();
  const timeToFrame: Map<number, number> = new Map(
    frames.map(({ time }, index) => [time, index]),
  );
  const touchCoords: readonly (readonly number[])[] = touches.map((touch) => {
    const end: number = findRigEnd(rig, touch.entry.chain);
    if (end < 0) return [];
    const coords: number[] = [];
    for (const link of listRigChain(rig, end)) {
      const { first, count } = rig.links[link]!;
      for (let d: number = 0; d < count; ++d) coords.push(first + d);
    }
    return coords;
  });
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
    const coords: readonly number[] = touchCoords[contact]!;
    markSide(timeToFrame.get(start), coords, 1);
    markSide(timeToFrame.get(end), coords, -1);
  }
  const keyTimes: ReadonlySet<number> | undefined = rated
    ? undefined
    : new Set(sourceSeconds.map(({ time }) => time));
  const keys: IClipKeys = keyClipPoses(
    props,
    frames,
    transfer.poses,
    bodies,
    sweep,
    firm,
    contactSides,
    keyTimes,
    travel,
    fits,
  );
  const offset = props.from.offset === undefined ? 0 : readWritten(props.from.offset);
  const instant = (index: number) => (offset ?? 0) + pace * frames[index]!.time;
  let drift = 0;
  let misplaced = false;
  for (const i of keys.kept) {
    const error = Math.abs((instant(i) - (offset ?? 0)) - pace * frames[i]!.time);
    drift = Math.max(drift, error);
    const rate = keys.rates[i]!;
    if (error > tolerance.time || error * M.norm(rate.travel) > pace * tolerance.distance ||
        error * M.norm(rate.turning) > pace * M.radians(tolerance.angle)) misplaced = true;
  }
  if (carrier?.unresolved || misplaced || keys.kept.some((i, k) => k > 0 && instant(i) <= instant(keys.kept[k - 1]!)))
    tell([clipFinding("warning", {
      kind: "undecided", segments: ["clip"], value: clip.duration,
      expected: "Distinct instants within the requested time and motion tolerances",
      reason: "A carrier velocity change or the staging clock leaves the requested motion unresolved.",
      fix: "Move the start nearer zero or lengthen the shortest interval.",
    })]);
  const estimated = new Set<number>();
  const seen = (contact: number, index: number) =>
    seeRigTouch(touches[contact]!, frames[index]!, bodies[index]!, scale);
  // Evaluate each cut once, holding STEP channels on the incoming side
  // and reading continuous channels at the actual end of the interval.
  const limits = new Map<number, { frame: IClipFrame; body?: Float64Array }>();
  const incoming = (contact: number, index: number) => {
    const touch = touches[contact]!;
    let limit = limits.get(index);
    if (!limit) {
      limit = { frame: readFrame(frames[index + 1]!.time, false, frames[index]!.time) };
      limits.set(index, limit);
    }
    if (touch.entry.stands && !limit.body) {
      const pose = transferAttitudes(props, links, joints, compared, [limit.frame], values, scale).poses[0]!;
      applyChannels(pose, limit.frame, false);
      limit.body = sweep(pose);
    }
    return seeRigTouch(touch, limit.frame, limit.body ?? bodies[index]!, scale);
  };
  const separated = spans.map((span) => {
    const { contact, during } = span;
    const i = timeToFrame.get(during.end)!;
    if (!frames[i - 1]?.jumps || touches[contact]!.entry.when.type !== "stated") return span;
    const before = incoming(contact, i - 1);
    const after = seen(contact, i);
    const a = before.position;
    const b = after.position;
    if (a.x === b.x && a.y === b.y && a.z === b.z && Q.angle(before.rotation, after.rotation) === 0) return span;
    return { ...span, cutAfter: true };
  });
  const holds: readonly IClipHold[] = fitContactPlaces(
    touches, separated, frames, seen,
    holding,
    prepareHoldSamples(props, links, touches, frames, keys, scale, (contact) => estimated.add(contact), carrier, incoming),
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
            return Math.abs(seeRigTouch(touch, frames[i]!, bodies[i]!, scale).position.y) > tolerance.distance;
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
    error: { distance: keys.distance, angle: keys.angle, time: drift },
    keys: keys.kept.length,
    omitted: listClipOmissions(props, links, transfer.lost),
    clipped: [...cut].sort(([one], [other]) => one - other).map(
      ([coordinate, { most, at }]) => ({
        coordinate: coordinateName(coordinate),
        most,
        at,
      }),
    ),
    residual: rig.links.flatMap(({ id }, link) => {
      let most: number = 0;
      let at: number = 0;
      transfer.wanted.get(link)?.forEach((attitude, second) => {
        const missing: number = M.degrees(
          Q.angle(attitude, quaternionAt(bodies[second]!, 7 * link + 3)),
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
        arrives = Math.max(arrives, factor * (spans[index]!.arrives ?? measureClipArrival(frames, height, start)));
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
      ? { ...compareSeam(props, transfer.poses, sweep), time: 0 }
      : null,
  };
  tell(warnClipFit(props, frames, bodies, spans, holds, conflicts));
  return answerWith<IAutoMovieClipFit>(
    {
      statements,
      report,
      start: startClipBody(props, transfer.poses[0]!, keys.rates[0]!, pace, coordinateName),
    },
    findings,
  );
}

/** The first and the last pose, both seen from their root, because the way of a pass is no error. */
function compareSeam(
  { rig }: AutoMovieKinematicsClipFitting.IProps,
  poses: readonly IClipPose[],
  sweep: (pose: IClipPose) => Float64Array,
): { readonly distance: number; readonly angle: number } {
  const root: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  const place: ReturnType<typeof prepareClipBody> = prepareClipBody(rig);
  return compareClipPoses(
    place(sweep({ root, values: poses[0]!.values })),
    place(sweep({ root, values: poses.at(-1)!.values })),
  );
}
