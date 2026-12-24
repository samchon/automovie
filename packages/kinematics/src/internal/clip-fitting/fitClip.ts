import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieClipFit,
  IAutoMovieClipFitReport,
  IAutoMovieCompilerRegistry,
  IAutoMovieDirections,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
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
import { admitClipFit } from "./admitClipFit";
import { carryClipEnds } from "./carryClipEnds";
import { clipFinding } from "./clipFinding";
import { clipTurnAt } from "./clipTurnAt";
import { compareClipPoses } from "./compareClipPoses";
import { compareRigValues } from "./compareRigValues";
import { findContactSpans } from "./findContactSpans";
import { findRigCoordinates } from "./findRigCoordinates";
import { fitContactPlaces } from "./fitContactPlaces";
import { keyClipPoses } from "./keyClipPoses";
import { listClipOmissions } from "./listClipOmissions";
import { listClipSeconds } from "./listClipSeconds";
import { measureClipArrival } from "./measureClipArrival";
import { measureClipScale } from "./measureClipScale";
import { nameRigCoordinate } from "./nameRigCoordinate";
import { prepareClipJoints } from "./prepareClipJoints";
import { prepareClipLinks } from "./prepareClipLinks";
import { prepareClipTouches } from "./prepareClipTouches";
import { readClipFrame } from "./readClipFrame";
import { sampleClip } from "./sampleClip";
import { seeClipTouch } from "./seeClipTouch";
import { seeRigTouch } from "./seeRigTouch";
import { startClipBody } from "./startClipBody";
import { sweepClipLinks } from "./sweepClipLinks";
import { sweepClipPose } from "./sweepClipPose";
import { transferAttitudes } from "./transferAttitudes";
import { warnClipFit } from "./warnClipFit";
import { writeClipStatements } from "./writeClipStatements";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/**
 * Turn a recording into statements for a rig without solving a pose.
 *
 * All seconds are known from the start. So the touches get their edges and one place
 * from their whole spans, the solution of each joint is chosen for the whole recording,
 * and the keys are taken last, from the finished movement.
 *
 * @reference vrm-c/UniVRM@0c9d3359e661
 *   Packages/VRM10/Runtime/ControlRig/Vrm10Retarget.cs lines 15 to 19, MIT. One factor on
 *   the displacement of the root. No code is taken.
 * @reference amazon-far/holosoma@e71feb771f4c
 *   src/holosoma_retargeting/holosoma_retargeting/src/interaction_mesh_retargeter.py,
 *   Apache-2.0. Touches are conditions above the carried pose. No code is taken.
 * @reference Alexander and Jayes, Journal of Zoology 201 (1983), pages 135 to 152. Equal
 *   Froude numbers, by which the time of a movement grows with the root of its size.
 *   Known from the abstract.
 */
export function fitClip(props: AutoMovieKinematicsClipFitting.IProps): IAutoMovieStagingResult<IAutoMovieClipFit> {
  const { clip, rig, map, tolerance } = props;
  const wrong: readonly Finding[] = admitClipFit(props);
  if (wrong.length) return refuse(wrong);

  const links: readonly IClipLink[] = prepareClipLinks(props);
  const compared: IClipFrame = {
    time: 0, jumps: false, numbers: new Float64Array(),
    ...sweepClipLinks(links, ({ rest, compare }) => ({ ...rest, rotation: compare })),
  };
  const values: Float64Array = compareRigValues(rig, map.place.values ?? []);
  const { position, rotation }: IAutoMovieRigidTransform = map.place.root;
  const swept: IAutoMovieStagingResult<Float64Array> = sweepClipPose(rig, {
    root: Float64Array.of(position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, rotation.w), values,
  });
  if (!swept.success) return swept;
  const rested: Float64Array = swept.value;
  const sweep = (pose: IClipPose): Float64Array => {
    const answer: IAutoMovieStagingResult<Float64Array> = sweepClipPose(rig, pose);
    if (!answer.success) throw new Error(`The sweep refused a pose of a rig that it had taken: ${answer.errors[0]!.reason}`);
    return answer.value;
  };

  const { joints, findings } = prepareClipJoints(props, links, compared, rested);
  const touches: readonly IClipTouch[] = prepareClipTouches(props, links, compared, rested);
  const short: readonly Finding[] = [...findings, ...touches.flatMap(({ ratio, entry }, index) => (ratio > 0 && ratio < Infinity ? [] : [clipFinding("error", {
    kind: "range", segments: ["map", "contacts", index, "chain"], value: ratio, expected: "Two chains with a length above 0",
    reason: `The chain of ${entry.id} has no length in the ${ratio > 0 ? "recording" : "rig"}.`, fix: "Name the carrier at which the chain begins, and a site away from it.",
  })]))];
  if (short.length) return refuse(short);

  // What the sampling may miss counts in the lengths of the rig, and no factor is above the greatest one.
  const greatest: number = map.scale ?? Math.max(...touches.map(({ ratio }) => ratio));
  const numbers: readonly IClipNumber[] = map.channels.map(({ node, path, component, factor, error }) => {
    const track = clip.tracks.find(({ channel }) => channel.kind === "node" && channel.node === node && channel.path === path)!;
    return { track, component, width: track.values.length / track.times.length / (track.interpolation === "cubicspline" ? 3 : 1), error: error / Math.abs(factor) };
  });
  const first: readonly IClipFrame[] = sampleClip(links, numbers, listClipSeconds(props, links, numbers), { ...tolerance, distance: tolerance.distance / greatest });
  const seeAt = (touch: IClipTouch, frame: IClipFrame): Float64Array => {
    const { x, y, z } = seeClipTouch(touch, frame).position;
    return Float64Array.of(x, y, z);
  };
  const see = (touch: IClipTouch, frames: readonly IClipFrame[]): readonly Float64Array[] => frames.map((frame) => seeAt(touch, frame));
  // The keys of a cubic track state its rates, so its speed can be read at any second.
  const rated: boolean = links.every(({ used, translation, rotation: turned, scale: sized }) =>
    !used || [translation, turned, sized].every((track) => !track || track.times.length === 1 || track.interpolation === "cubicspline"));
  // An edge that is known no better than its distance from a sample is that sample.
  const snap = (second: number): number => first.find(({ time }) => Math.abs(time - second) < tolerance.time / 2)?.time ?? second;
  const spans: readonly IClipSpan[] = touches.flatMap((touch, contact) => {
    const { when } = touch.entry;
    const read = rated ? (second: number): Float64Array => seeAt(touch, readClipFrame(links, numbers, second, false)) : null;
    return (when.type === "found" ? findContactSpans(when, first, see(touch, first), tolerance.time, read) : when.spans)
      .map(({ start, end }) => ({ contact, during: { start: snap(start), end: snap(end) } }));
  });
  const frames: readonly IClipFrame[] = addClipSeconds(links, numbers, first, spans.flatMap(({ during }) => [during.start, during.end]));

  const scale: number | null = map.scale ?? measureClipScale(touches, spans);
  if (scale === null)
    return refuse([clipFinding("error", {
      kind: "missing", segments: ["map", "scale"], value: null, expected: "A factor, or a touch from which it follows",
      reason: "None of the touches was found in the recording, so nothing tells which chain carries the body.", fix: "State the scale, or thresholds for a body of this size.",
    })]);
  const pace: number = map.pace ?? Math.sqrt(scale);

  const transfer: IClipTransfer = transferAttitudes(props, links, joints, compared, frames, values, scale);
  const channels: readonly number[] = map.channels.map(({ to }) => findRigCoordinates(rig, { of: to })!.coordinates[0]!);
  const cut: Map<number, IClipTransfer.ICut> = new Map(transfer.cut);
  transfer.poses.forEach((pose, second) => map.channels.forEach(({ factor, offset }, index) => {
    const coordinate: number = channels[index]!;
    const { least, most } = rig.coordinates[coordinate]!;
    const value: number = frames[second]!.numbers[index]! * factor + offset;
    const kept: number = Math.min(most, Math.max(least, value));
    pose.values[coordinate] = kept;
    if (Math.abs(value - kept) > (cut.get(coordinate)?.most ?? 0)) cut.set(coordinate, { most: Math.abs(value - kept), at: frames[second]!.time });
  }));

  const bodies: readonly Float64Array[] = transfer.poses.map(sweep);
  const seen: readonly (readonly IAutoMovieRigidTransform[])[] = touches.map((touch) =>
    frames.map((frame, index) => seeRigTouch(touch, frame, bodies[index]!, scale)));
  const holding: readonly IAutoMovieDirections[] = touches.map(({ entry, site }) => entry.hold ?? rig.rig.sites!.find(({ id }) => id === site)!.holds ?? {});
  const holds: readonly IClipHold[] = fitContactPlaces(touches, spans, frames, seen, holding);

  const edges: ReadonlySet<number> = new Set(spans.flatMap(({ during }) => [during.start, during.end]));
  const firm: readonly number[] = frames.flatMap(({ time, jumps }, index) =>
    index === 0 || index === frames.length - 1 || edges.has(time) || jumps || frames[index - 1]!.jumps ? [index] : []);
  const keys: IClipKeys = keyClipPoses(props, frames, transfer.poses, bodies, sweep, firm);
  const ways: readonly IClipWay[] = carryClipEnds(props, links, compared, frames, rested, firm);
  const moved: readonly number[] = [...transfer.moved, ...channels];
  const statements: readonly IAutoMovieStagingStatement[] = writeClipStatements(props, frames, touches, spans, holds, ways, keys, moved, pace);
  const twice: IAutoMovieStagingStatement | undefined = statements.find(({ id }, index) => statements.findIndex((one) => one.id === id) < index);
  if (twice)
    return refuse([clipFinding("error", {
      kind: "duplicate", segments: ["map"], value: twice.id, expected: "Names from which every statement gets one of its own",
      reason: `Two statements would be named ${twice.id}.`, fix: "Rename the touch, or the recording.",
    })]);

  const report: IAutoMovieClipFitReport = {
    scale, pace, gravity: scale / pace ** 2,
    error: { distance: keys.distance, angle: keys.angle, time: 0 },
    keys: keys.kept.length,
    omitted: listClipOmissions(props, links),
    clipped: [...cut].sort(([one], [other]) => one - other).map(([coordinate, { most, at }]) => ({ coordinate: nameRigCoordinate(rig, coordinate), most, at })),
    residual: rig.links.flatMap(({ id }, link) => {
      let most: number = 0;
      let at: number = 0;
      transfer.wanted.get(link)?.forEach((attitude, second) => {
        const missing: number = M.degrees(Q.angle(attitude, clipTurnAt(bodies[second]!, 7 * link + 3)));
        if (missing <= most) return;
        most = missing;
        at = frames[second]!.time;
      });
      return most > tolerance.angle ? [{ link: id, most, at }] : [];
    }),
    contacts: touches.map((touch, contact) => {
      const own: readonly number[] = spans.flatMap((span, index) => (span.contact === contact ? [index] : []));
      const rows: readonly Float64Array[] = see(touch, frames);
      const factor: number = (touch.entry.stands ? scale : touch.entry.scale ?? scale) / pace;
      return {
        id: touch.entry.id,
        spans: own.map((index) => spans[index]!.during),
        slide: Math.max(0, ...own.map((index) => holds[index]!.slide)),
        lift: Math.max(0, ...own.map((index) => holds[index]!.lift)),
        arrives: Math.max(0, ...own.map((index) => factor * measureClipArrival(frames, rows, spans[index]!.during.start))),
      };
    }),
    seam: clip.loop === "repeat" ? { ...compareSeam(props, transfer.poses, sweep), time: 0 } : null,
  };
  const warnings: readonly Finding[] = warnClipFit(props, frames, bodies, spans, holds);
  return {
    success: true,
    value: { statements, report, start: startClipBody(props, transfer.poses[0]!, keys.rates[0]!, pace) },
    ...(warnings.length && { warnings }),
  };
}

function refuse(errors: readonly Finding[]): IAutoMovieResult.IFailure<null, Finding> {
  return { success: false, value: null, errors };
}

/** The first and the last pose, both seen from their root, because the way of a pass is no error. */
function compareSeam(
  { rig }: AutoMovieKinematicsClipFitting.IProps,
  poses: readonly IClipPose[],
  sweep: (pose: IClipPose) => Float64Array,
): { readonly distance: number; readonly angle: number } {
  const root: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  return compareClipPoses(rig, sweep({ root, values: poses[0]!.values }), sweep({ root, values: poses.at(-1)!.values }));
}
