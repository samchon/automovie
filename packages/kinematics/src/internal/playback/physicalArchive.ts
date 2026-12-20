import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSegmentState as State,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { playbackError } from "./playbackError";

// This protocol stores the full held run of each authored rigid root in
// one record. A different ownership history requires a different protocol.
const protocol: string = "automovie/3/authored-roots/1";
const encoder: TextEncoder = new TextEncoder();
const signature: Uint8Array = encoder.encode(protocol);
const digestLength: number = "sha256:".length + 64;
const headerLength: number = signature.length + digestLength + 8 + 8 + 4;
const recordLength: number = 13 * Float64Array.BYTES_PER_ELEMENT;

function components(state: State): number[] {
  const { position: p, rotation: q, velocity: v, angularVelocity: w } = state;
  return [p.x, p.y, p.z, q.x, q.y, q.z, q.w, v.x, v.y, v.z, w.x, w.y, w.z];
}

function held(values: readonly number[]): boolean {
  return values.every(Number.isFinite) && values.slice(7).every((n) => n === 0) &&
    Math.hypot(...values.slice(3, 7)) > 0;
}

export function encodePhysicalArchive(
  prefix: IAutoMoviePhysicalSimulation.IPrefix,
  identity: string,
  maximumBytes: number,
): IAutoMovieResult<Motion.IArchive, IAutoMoviePhysicalPlaybackError, null> {
  const { rate, end, frames } = prefix;
  const records: { name: Uint8Array; values: number[] }[] = [];
  let length: number = headerLength + digestLength;
  for (const [id, body] of Object.entries(frames[0]!.bodies)) {
    const name: Uint8Array = encoder.encode(id);
    const values: number[] = components(body.root!);
    if (!held(values) || frames.some((frame) =>
      components(frame.bodies[id]!.root!).some((value, i) => !Object.is(value, values[i]))))
      return { success: false, value: null, errors: [
        playbackError("records", "A moving segment cannot be published as a held run.", id),
      ] };
    records.push({ name, values });
    length += 4 + name.length + recordLength;
  }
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
  for (const { name, values } of records) {
    view.setUint32(offset, name.length);
    offset += 4;
    put(name);
    for (const value of values) {
      view.setFloat64(offset, value);
      offset += 8;
    }
  }
  put(encoder.encode(AutoMovieGeometryPicture.digestAutoMovieBytes(bytes.subarray(0, offset))));
  return { success: true, value: { bytes, header: { identity, protocol, end, rate } } };
}

export function decodePhysicalArchive(
  input: Uint8Array,
  identity: string,
  limits: Motion.IArchiveLimits,
): ReturnType<Motion["decodeSimulation"]> {
  function refuse(kind: IAutoMoviePhysicalPlaybackError["kind"], reason: string):
    IAutoMovieResult.IFailure<null, IAutoMoviePhysicalPlaybackError> {
    return { success: false, value: null, errors: [playbackError(kind, reason, input.byteLength)] };
  }
  if (![limits.maximumBytes, limits.maximumFrames, limits.maximumSegments].every(
    (n) => Number.isSafeInteger(n) && n >= 0) || input.length > limits.maximumBytes)
    return refuse("budget", "Invalid limits or oversized archive.");
  if (input.length < headerLength + digestLength) return refuse("format", "Missing header or digest.");
  const bytes: Uint8Array = new Uint8Array(input);
  const view: DataView = new DataView(bytes.buffer);
  const endOffset: number = bytes.length - digestLength;
  if (!signature.every((n, i) => bytes[i] === n)) return refuse("format", "Unknown archive protocol.");
  if (!/^sha256:[0-9a-f]{64}$/.test(identity) ||
      !encoder.encode(identity).every((n, i) => bytes[signature.length + i] === n))
    return refuse("identity", "The archive belongs to different simulation inputs.");
  const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(bytes.subarray(0, endOffset));
  if (!encoder.encode(digest).every((n, i) => bytes[endOffset + i] === n))
    return refuse("integrity", "The archive digest does not match its contents.");
  const end: number = view.getFloat64(headerLength - 20);
  const rate: number = view.getFloat64(headerLength - 12);
  const count: number = view.getUint32(headerLength - 4);
  if (!(end > 0 && rate > 0 && Number.isSafeInteger(rate) && Number.isSafeInteger(end * rate) &&
      Number.isSafeInteger(end * rate + 1) && count > 0))
    return refuse("metadata", "The duration, rate or segment count is invalid.");
  if (count > limits.maximumSegments || end * rate + 1 > limits.maximumFrames)
    return refuse("budget", "The expanded segment or frame count exceeds the limit.");
  const offsets: Map<string, number> = new Map();
  const ownership: IAutoMoviePhysicalOwnershipEvent[] = [];
  const decoder: TextDecoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let offset: number = headerLength;
  for (let i: number = 0; i < count; i++) {
    if (offset + 4 > endOffset) return refuse("format", "Incomplete segment length.");
    const size: number = view.getUint32(offset);
    offset += 4;
    if (size === 0 || offset + size + recordLength > endOffset)
      return refuse("records", "Missing segment id or incomplete record.");
    let id: string;
    try {
      id = decoder.decode(bytes.subarray(offset, offset + size));
    } catch {
      return refuse("metadata", "A segment name is not UTF-8.");
    }
    offset += size;
    if (offsets.has(id)) return refuse("metadata", "Duplicate body.");
    if (!held(Array.from({ length: 13 }, (_, j) => view.getFloat64(offset + 8 * j))))
      return refuse("records", "Malformed held state.");
    offsets.set(id, offset);
    ownership.push(Object.freeze({ body: id, bone: "root", time: 0, kind: "authored" }));
    offset += recordLength;
  }
  if (offset !== endOffset) return refuse("format", "Unexpected bytes after the segment records.");
  function check(t: number): void {
    if (!(t >= 0 && t <= end)) throw new RangeError("Time outside physical playback.");
  }
  const playback: IAutoMoviePhysicalPlayback = {
    identity, end, rate, ownership: Object.freeze(ownership),
    impulses: Object.freeze([]), supportWrenches: Object.freeze([]),
    recovery: Object.freeze({}), contacts: Object.freeze([]),
    ownershipAt(body, bone, time) {
      check(time);
      if (bone !== "root" || !offsets.has(body)) throw new RangeError("Unknown physical segment.");
      return "authored";
    },
    at(time): IAutoMoviePhysicalFrame {
      check(time);
      const bodies: IAutoMoviePhysicalFrame["bodies"] = {};
      for (const [id, start] of offsets) {
        const read = (i: number): number => view.getFloat64(start + i * 8);
        const vector = (i: number) => ({ x: read(i), y: read(i + 1), z: read(i + 2) });
        const root: State = { position: vector(0), rotation: { ...vector(3), w: read(6) },
          velocity: vector(7), angularVelocity: vector(10) };
        Object.defineProperty(bodies, id, { value: { root }, enumerable: true, writable: true, configurable: true });
      }
      return { time, bodies };
    },
  };
  return { success: true, value: playback };
}
