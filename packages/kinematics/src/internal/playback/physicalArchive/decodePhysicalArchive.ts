import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryViolationCollector,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalPlaybackError,
  IAutoMovieResult,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePhysicalSegmentState as State,
} from "@automovie/interface";

import { playbackError } from "../playbackError";
import { readHistory } from "../readHistory";
import { archiveLayout } from "./archiveLayout";
import { playbackOf } from "./playbackOf";
import { validSegment } from "./validSegment";

export function decodePhysicalArchive(
  input: Uint8Array,
  identity: string,
  limits: Motion.IArchiveLimits,
): ReturnType<Motion["physics"]["decodeSimulation"]> {
  const { signature, digestLength, headerLength, recordLength } = archiveLayout;
  function refuse(kind: IAutoMoviePhysicalPlaybackError["kind"], reason: string):
    IAutoMovieResult.IFailure<null, IAutoMoviePhysicalPlaybackError> {
    return {
      success: false,
      value: null,
      errors: [playbackError(kind, reason, input.byteLength)],
    };
  }
  if (![limits.maximumBytes, limits.maximumFrames, limits.maximumSegments].every(
    (n) => Number.isSafeInteger(n) && n >= 0) || input.length > limits.maximumBytes)
    return refuse("budget", "Invalid limits or oversized archive.");
  if (input.length < headerLength + digestLength)
    return refuse("format", "Missing header or digest.");
  const bytes: Uint8Array = new Uint8Array(input);
  const view: DataView = new DataView(bytes.buffer);
  const endOffset: number = bytes.length - digestLength;
  if (!signature.every((n, i) => bytes[i] === n))
    return refuse("format", "Unknown archive protocol.");
  if (!/^sha256:[0-9a-f]{64}$/.test(identity))
    return refuse("identity", "The archive belongs to different simulation inputs.");
  for (let i = 0; i < identity.length; ++i) {
    if (bytes[signature.length + i] !== identity.charCodeAt(i))
      return refuse("identity", "The archive belongs to different simulation inputs.");
  }
  const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    bytes.subarray(0, endOffset),
  );
  for (let i = 0; i < digest.length; ++i) {
    if (bytes[endOffset + i] !== digest.charCodeAt(i))
      return refuse("integrity", "The archive digest does not match its contents.");
  }
  const end: number = view.getFloat64(headerLength - 20);
  const rate: number = view.getFloat64(headerLength - 12);
  const count: number = view.getUint32(headerLength - 4);
  if (!(end > 0 && rate > 0 && Number.isSafeInteger(rate) && Number.isSafeInteger(end * rate) &&
      Number.isSafeInteger(end * rate + 1) && count > 0))
    return refuse("metadata", "The duration, rate or segment count is invalid.");
  if (count > limits.maximumSegments || end * rate + 1 > limits.maximumFrames)
    return refuse("budget", "The expanded segment or frame count exceeds the limit.");
  const records: { body: string; bone: string; held: boolean; start: number }[] = [];
  const collector = new AutoMovieGeometryViolationCollector();
  const keys: Set<string> = new Set();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let offset: number = headerLength;
  function name(): string | null {
    if (offset + 4 > endOffset) return null;
    const size = view.getUint32(offset);
    offset += 4;
    if (!size || size > endOffset - offset) return null;
    offset += size;
    try {
      return decoder.decode(bytes.subarray(offset - size, offset));
    } catch {
      return null;
    }
  }
  const rowBuf: number[] = new Array<number>(13);
  for (let i = 0; i < count; i++) {
    const body = name();
    const bone = name();
    if (!body || !bone)
      return refuse("metadata", "Missing or duplicate segment.");
    const key = `${body.length}:${body}:${bone}`;
    if (keys.has(key))
      return refuse("metadata", "Missing or duplicate segment.");
    keys.add(key);
    const flag = bytes[offset++];
    if (flag !== 0 && flag !== 1)
      return refuse("format", "Invalid run encoding.");
    const held = flag === 1;
    const rows = held ? 1 : end * rate + 1;
    if (rows > (endOffset -
      offset) / recordLength)
      return refuse("records", "Truncated segment.");
    records.push({ body, bone, held, start: offset });
    for (let j = 0; j < rows; j++) {
      for (let axis = 0; axis < 13; ++axis)
        rowBuf[axis] = view.getFloat64(offset + 8 * axis);
      if (!validSegment(rowBuf, collector))
        return refuse("records", "Invalid segment state.");
      offset += recordLength;
    }
  }
  const history = readHistory(bytes.subarray(offset, endOffset), records, end);
  if (!history) return refuse("metadata", "Invalid causal history.");
  function state(start: number): State {
    return {
      position: {
        x: view.getFloat64(start),
        y: view.getFloat64(start + 8),
        z: view.getFloat64(start + 16),
      },
      rotation: {
        x: view.getFloat64(start + 24),
        y: view.getFloat64(start + 32),
        z: view.getFloat64(start + 40),
        w: view.getFloat64(start + 48),
      },
      velocity: {
        x: view.getFloat64(start + 56),
        y: view.getFloat64(start + 64),
        z: view.getFloat64(start + 72),
      },
      angularVelocity: {
        x: view.getFloat64(start + 80),
        y: view.getFloat64(start + 88),
        z: view.getFloat64(start + 96),
      },
    };
  }
  return {
    success: true,
    value: playbackOf(identity, end, rate, history, records, (record, index) =>
      state(record.start + index * recordLength),
    ),
  };
}
