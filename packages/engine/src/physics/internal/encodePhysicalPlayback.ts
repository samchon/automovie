import type {
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicsCache,
} from "@automovie/interface";

import { AutoMovieEnginePhysicsCache } from "../AutoMovieEnginePhysicsCache";

/*
 * Pack a complete cache once on a build machine; checkpoints remain with the
 * producer.
 *
 * Records are segment-major. A frame whose record repeats the previous
 * frame's bit for bit, as a settled body's held pose does, is not stored: the
 * header's `held` runs name it, and the reader reads the run's first record.
 */
export async function encodePhysicalPlayback(
  cache: IAutoMoviePhysicsCache,
  maximumBytes: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const frames: number = Math.round(cache.duration * cache.rate) + 1;
  if (frames < 2 || cache.frames.length !== frames)
    throw new Error("Cannot export incomplete physical performance");
  const segments: [string, string][] = Object.entries(
    cache.frames[0]!.bodies,
  ).flatMap(
    ([body, bones]: [string, Record<string, IAutoMoviePhysicalSegmentState>]): [
      string,
      string,
    ][] =>
      Object.keys(bones).map((bone: string): [string, string] => [body, bone]),
  );
  if (!segments.length)
    throw new Error("Physical playback needs at least one segment");
  const records: readonly ((frame: number) => number[])[] = segments.map(
    ([body, bone]: [string, string]) =>
      (frame: number): number[] => {
        const state: IAutoMoviePhysicalSegmentState | undefined =
          cache.frames[frame]!.bodies[body]?.[bone];
        if (!state)
          throw new Error(`Incomplete physical frame: ${body}/${bone}`);
        return values(state);
      },
  );
  // Whether the frame's record is stored: the first, or one that differs
  // from the frame before.
  const keeps: readonly ((frame: number) => boolean)[] = records.map(
    (record) =>
      (frame: number): boolean =>
        frame === 0 || !same(record(frame), record(frame - 1)),
  );
  const held: IAutoMoviePhysicalPlayback.IHeld[] = [];
  let stored: number = 0;
  for (let segment: number = 0; segment < segments.length; segment++)
    for (let frame: number = 0; frame < frames; frame++) {
      if (keeps[segment]!(frame)) {
        stored++;
        continue;
      }
      const last: IAutoMoviePhysicalPlayback.IHeld | undefined = held.at(-1);
      if (last?.segment === segment && last.to === frame - 1) last.to = frame;
      else held.push({ segment, from: frame - 1, to: frame });
    }
  const header: IAutoMoviePhysicalPlayback.IHeader = {
    format: 2,
    protocol: AutoMovieEnginePhysicsCache.protocol,
    identity: cache.identity,
    duration: cache.duration,
    rate: cache.rate,
    segments,
    contacts: cache.contacts,
    recovery: cache.recovery,
    ownership: cache.ownership,
    supportWrenches: cache.supportWrenches,
    impulses: cache.impulses,
    held,
  };
  const metadata: Uint8Array = new TextEncoder().encode(JSON.stringify(header));
  const offset: number = Math.ceil((8 + metadata.length) / 8) * 8;
  const length: number = offset + stored * (13 * 8) + 32;
  if (maximumBytes <= 0 || length > maximumBytes)
    throw new Error("Physical playback export byte budget exceeded");
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(length);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint32(0, 0x414d5031, true);
  view.setUint32(4, metadata.length, true);
  bytes.set(metadata, 8);
  let cursor: number = offset;
  for (let segment: number = 0; segment < segments.length; segment++)
    for (let frame: number = 0; frame < frames; frame++) {
      if (!keeps[segment]!(frame)) continue;
      for (const value of records[segment]!(frame)) {
        view.setFloat64(cursor, value, true);
        cursor += 8;
      }
    }
  bytes.set(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        bytes.subarray(0, bytes.length - 32),
      ),
    ),
    bytes.length - 32,
  );
  return bytes;
}

/*
 * A record's 13 Float64 fields in stored order.
 */
function values(state: IAutoMoviePhysicalSegmentState): number[] {
  return [
    state.position.x,
    state.position.y,
    state.position.z,
    state.rotation.x,
    state.rotation.y,
    state.rotation.z,
    state.rotation.w,
    state.velocity.x,
    state.velocity.y,
    state.velocity.z,
    state.angularVelocity.x,
    state.angularVelocity.y,
    state.angularVelocity.z,
  ];
}

/*
 * Whether two records carry the same bits; a signed zero differs from zero,
 * so a held record decodes to the bits it was given.
 */
function same(a: readonly number[], b: readonly number[]): boolean {
  return a.every((value: number, index: number): boolean =>
    Object.is(value, b[index]),
  );
}
