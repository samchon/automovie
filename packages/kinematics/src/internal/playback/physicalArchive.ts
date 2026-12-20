import { AutoMovieGeometryViolationCollector, AutoMovieGeometryPicture, AutoMovieGeometryVector3 as V, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSegmentState as State,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMoviePhysicsHistory } from "@automovie/physics";

import { readHistory } from "./readHistory";
import { writeHistory } from "./writeHistory";
import { playbackError } from "./playbackError";

// Segment-major world states followed by a bounded native event stream.
const protocol: string = "automovie/3/rigid/1";
const encoder: TextEncoder = new TextEncoder();
const signature: Uint8Array = encoder.encode(protocol);
const digestLength: number = "sha256:".length + 64;
const headerLength: number = signature.length + digestLength + 8 + 8 + 4;
const recordLength: number = 13 * Float64Array.BYTES_PER_ELEMENT;

function components(state: State): number[] {
  const { position: p, rotation: q, velocity: v, angularVelocity: w } = state;
  return [p.x, p.y, p.z, q.x, q.y, q.z, q.w, v.x, v.y, v.z, w.x, w.y, w.z];
}

function valid(values: readonly number[], collector: AutoMovieGeometryViolationCollector): boolean {
  if (values.length !== 13 || !values.every(Number.isFinite)) return false;
  collector.unitQuaternion("rotation", { x: values[3]!, y: values[4]!, z: values[5]!, w: values[6]! },
    "segment rotation");
  return !collector.items.length;
}

export function encodePhysicalArchive(
  prefix: IAutoMoviePhysicalSimulation.IPrefix,
  identity: string,
  maximumBytes: number,
  history?: IAutoMoviePhysicsHistory,
): IAutoMovieResult<Motion.IArchive, IAutoMoviePhysicalPlaybackError, null> {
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
  for (const [body, bones] of Object.entries(frames[0]!.bodies)) for (const [bone, state] of Object.entries(bones)) {
    const name = encoder.encode(body);
    const link = encoder.encode(bone);
    const first = components(state);
    let held = true;
    for (const frame of frames) {
      const item = frame.bodies[body]?.[bone];
      const row = item ? components(item) : [];
      if (!valid(row, collector)) return { success: false, value: null, errors: [
        playbackError("records", "Missing or invalid segment pose.", body),
      ] };
      if (held && row.some((value, i) => !Object.is(value, first[i]))) held = false;
    }
    records.push({ name, link, body, bone, held });
    length += 9 + name.length + link.length + recordLength * (held ? 1 : frames.length);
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
    for (const frame of frames) {
      for (const value of components(frame.bodies[body]![bone]!)) {
        view.setFloat64(offset, value);
        offset += 8;
      }
      if (held) break;
    }
  }
  offset += writeHistory(evidence, bytes.subarray(offset));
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
  for (let i = 0; i < count; i++) {
    const body = name();
    const bone = name();
    const key = JSON.stringify([body, bone]);
    if (!body || !bone || keys.has(key)) return refuse("metadata", "Missing or duplicate segment.");
    keys.add(key);
    const flag = bytes[offset++];
    if (flag !== 0 && flag !== 1) return refuse("format", "Invalid run encoding.");
    const held = flag === 1;
    const rows = held ? 1 : end * rate + 1;
    if (rows > (endOffset - offset) / recordLength) return refuse("records", "Truncated segment.");
    records.push({ body, bone, held, start: offset });
    for (let j = 0; j < rows; j++) {
      if (!valid(Array.from({ length: 13 }, (_, axis) => view.getFloat64(offset + 8 * axis)), collector))
        return refuse("records", "Invalid segment state.");
      offset += recordLength;
    }
  }
  const history = readHistory(bytes.subarray(offset, endOffset), records, end);
  if (!history) return refuse("metadata", "Invalid causal history.");
  function state(start: number): State {
    const read = (i: number): number => view.getFloat64(start + i * 8);
    const vector = (i: number) => ({ x: read(i), y: read(i + 1), z: read(i + 2) });
    return { position: vector(0), rotation: { ...vector(3), w: read(6) },
      velocity: vector(7), angularVelocity: vector(10) };
  }
  return { success: true, value: playbackOf(identity, end, rate, history, records,
    (record, index) => state(record.start + index * recordLength)) };
}

/** Bind the solver's immutable history without serializing a second copy. */
export function preparePhysicalPlayback(
  history: IAutoMoviePhysicsHistory,
  identity: string,
): IAutoMoviePhysicalPlayback {
  const { frames, rate, end, contacts, ownership, impulses } = history;
  const records = Object.entries(frames[0]!.bodies).flatMap(([body, bones]) =>
    Object.entries(bones).map(([bone, first]) => {
      const initial = components(first);
      const held = frames.every((frame) => components(frame.bodies[body]![bone]!)
        .every((value, index) => Object.is(value, initial[index])));
      return { body, bone, held };
    }));
  function freeze(value: unknown): void {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      for (const field of Object.values(value)) freeze(field);
      Object.freeze(value);
    }
  }
  const events = structuredClone({ contacts, ownership, impulses });
  freeze(events);
  return playbackOf(identity, end, rate, events, records,
    ({ body, bone }, index) => structuredClone(frames[index]!.bodies[body]![bone]!));
}

function playbackOf<Row extends { body: string; bone: string; held: boolean }>(
  identity: string,
  end: number,
  rate: number,
  history: Pick<IAutoMoviePhysicalPlayback, "contacts" | "ownership" | "impulses">,
  records: readonly Row[],
  state: (record: Row, index: number) => State,
): IAutoMoviePhysicalPlayback {
  function check(t: number): void {
    if (!(t >= 0 && t <= end)) throw new RangeError("Time outside physical playback.");
  }
  const playback: IAutoMoviePhysicalPlayback = {
    identity, end, rate, ...history, supportWrenches: Object.freeze([]),
    recovery: Object.freeze({}),
    ownershipAt(body, bone, time) {
      check(time);
      for (let i = history.ownership.length - 1; i >= 0; i--) {
        const event = history.ownership[i]!;
        if (event.body === body && event.bone === bone && event.time <= time) return event.kind;
      }
      throw new RangeError("No preceding authority event.");
    },
    at(time): IAutoMoviePhysicalFrame {
      check(time);
      const bodies: IAutoMoviePhysicalFrame["bodies"] = {};
      const nearest = Math.round(time * rate);
      const key = nearest / rate === time || time === end;
      const index = key ? nearest : Math.floor(time * rate);
      const t = time * rate - index;
      const chord = history.contacts.some((c) => c.end > index / rate && c.start < (index + 1) / rate) ||
        history.impulses.some((event) => event.time === index / rate);
      for (const record of records) {
        const { body, bone, held } = record;
        const a = state(record, held ? 0 : index);
        if (!key && !held) {
          const b = state(record, index + 1);
          // three.js 7817146 GLTFLoader.js:2181-2261, velocity tangents are in seconds.
          const u = chord ? t : t * t * (3 - 2 * t);
          const p = V.prepareLerp(a.position, b.position)(u);
          a.position = chord ? p : V.addScaled(V.addScaled(p, a.velocity, t * (1 - t) ** 2 / rate),
            b.velocity, -t * t * (1 - t) / rate);
          a.velocity = V.prepareLerp(a.velocity, b.velocity)(t);
          a.angularVelocity = V.prepareLerp(a.angularVelocity, b.angularVelocity)(t);
          a.rotation = Q.prepareSlerp(a.rotation, b.rotation)(u);
        }
        if (!Object.hasOwn(bodies, body))
          Object.defineProperty(bodies, body, { value: {}, enumerable: true, writable: true, configurable: true });
        Object.defineProperty(bodies[body]!, bone, { value: a, enumerable: true, writable: true, configurable: true });
      }
      return { time, bodies };
    },
  };
  return playback;
}
