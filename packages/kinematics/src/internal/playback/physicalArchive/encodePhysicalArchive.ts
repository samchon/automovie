import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";
import type { IAutoMoviePhysicsHistory } from "@automovie/physics";

import { playbackError } from "../playbackError";
import { writeHistory } from "../writeHistory";
import { archiveLayout } from "./archiveLayout";
import { segmentComponents } from "./segmentComponents";
import { validSegment } from "./validSegment";

export function encodePhysicalArchive(
  prefix: IAutoMoviePhysicalSimulation.IPrefix,
  identity: string,
  maximumBytes: number,
  history?: IAutoMoviePhysicsHistory,
): IAutoMovieResult<Motion.IArchive, IAutoMoviePhysicalPlaybackError, null> {
  const { protocol, encoder, signature, digestLength, headerLength, recordLength } = archiveLayout;
  const { rate, end, frames } = prefix;
  if (!/^sha256:[0-9a-f]{64}$/.test(identity)) return { success: false, value: null, errors: [
    playbackError("identity", "Missing sampled input identity.", identity),
  ] };
  if (!(rate > 0 && Number.isSafeInteger(rate) && end > 0 && Number.isSafeInteger(end * rate) &&
      frames.length === end * rate + 1 && frames.every((row, i) => row.time === (i === frames.length - 1 ? end : i / rate))))
    return { success: false, value: null, errors: [
      playbackError("metadata", "Require a complete sequence on the declared clock.", frames.length),
    ] };
  const collector = new AutoMovieGeometryViolationCollector();
  const records: { name: Uint8Array; link: Uint8Array; body: string; bone: string; held: boolean }[] = [];
  let length: number = headerLength + digestLength;
  for (const [body, bones] of Object.entries(frames[0]!.bodies)) for (
    const [bone, state] of
    Object.entries(bones)
  ) {
    const name = encoder.encode(body);
    const link = encoder.encode(bone);
    const first = segmentComponents(state);
    let held = true;
    for (const frame of frames) {
      const item = frame.bodies[body]?.[bone];
      const row = item ? segmentComponents(item) : [];
      if (!validSegment(row, collector)) return { success: false, value: null, errors: [
        playbackError("records", "Missing or invalid segment pose.", body),
      ] };
      if (held) {
        for (let i = 0; i < row.length; ++i) {
          if (!Object.is(row[i], first[i])) {
            held = false;
            break;
          }
        }
      }
    }
    records.push({ name, link, body, bone, held });
    length +=
      9 + name.length + link.length + recordLength * (held ? 1 : frames.length);
  }
  if (!records.length || frames.some((frame) => Object.values(frame.bodies).reduce(
    (n, bones) => n + Object.keys(bones).length, 0) !== records.length))
    return { success: false, value: null, errors: [
      playbackError("metadata", "Require a stable nonempty segment set.", records.length),
    ] };
  const evidence: IAutoMoviePhysicsHistory = history ?? { ...prefix, contacts: [], impulses: [],
    ownership: records.map(({ body, bone }) => ({ body, bone, kind: "authored", time: 0 })) };
  length += writeHistory(evidence);
  if (!Number.isSafeInteger(maximumBytes) || length > maximumBytes)
    return { success: false, value: null, errors: [
      playbackError("budget", "The encoded archive exceeds the byte limit.", length),
    ] };
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(length);
  const view: DataView = new DataView(bytes.buffer);
  let offset: number = 0;
  function put(value: Uint8Array): void {
    bytes.set(value, offset);
    offset += value.length;
  }
  put(signature);
  put(encoder.encode(identity));
  view.setFloat64(offset, end);
  view.setFloat64(offset + 8, rate);
  view.setUint32(offset + 16, records.length);
  offset += 20;
  for (const { name, link, body, bone, held } of records) {
    for (const id of [name, link]) {
      view.setUint32(offset, id.length);
      offset += 4;
      put(id);
    }
    bytes[offset++] = held ? 1 : 0;
    for (let i = 0; i < frames.length; ++i) {
      const { position: p, rotation: q, velocity: v, angularVelocity: w } = frames[i]!.bodies[body]![bone]!;
      view.setFloat64(offset, p.x);
      view.setFloat64(offset + 8, p.y);
      view.setFloat64(offset + 16, p.z);
      view.setFloat64(offset + 24, q.x);
      view.setFloat64(offset + 32, q.y);
      view.setFloat64(offset + 40, q.z);
      view.setFloat64(offset + 48, q.w);
      view.setFloat64(offset + 56, v.x);
      view.setFloat64(offset + 64, v.y);
      view.setFloat64(offset + 72, v.z);
      view.setFloat64(offset + 80, w.x);
      view.setFloat64(offset + 88, w.y);
      view.setFloat64(offset + 96, w.z);
      offset += 104;
      if (held) break;
    }
  }
  offset += writeHistory(evidence, bytes.subarray(offset));
  put(
    encoder.encode(
      AutoMovieGeometryPicture.digestAutoMovieBytes(bytes.subarray(0, offset)),
    ),
  );
  return {
    success: true,
    value: { bytes, header: { identity, protocol, end, rate } },
  };
}
