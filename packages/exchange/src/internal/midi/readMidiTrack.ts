import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../fault/ImportFault";
import { takePart } from "../fault/takePart";
import type { IMidiChunk } from "./IMidiChunk";
import type { IMidiTrack } from "./IMidiTrack";

/**
 * Read the events of one `MTrk` chunk with their absolute ticks.
 *
 * An event is found by the length of the one before it. The first that cannot be read
 * therefore ends the track, and what stands before it is kept. A tempo or time signature
 * of no meaning is left out alone.
 *
 * @param track Zero-based number of the track.
 */
export function readMidiTrack(
  bytes: Uint8Array,
  chunk: IMidiChunk,
  track: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IMidiTrack {
  const path: string = `track[${track}]`;
  const result: IMidiTrack = {
    tempos: [],
    meters: [],
    keys: [],
    unsupported: [],
  };
  let at: number = chunk.start;
  let tick: number = 0;
  let status: number | null = null;
  if (chunk.missing > 0)
    findings.push({
      path,
      reason: `The track states ${chunk.missing} more bytes than the file has. It was read to the end of the file.`,
    });
  takePart(
    findings,
    (): void => {
      let open: boolean = true;
      while (open && at < chunk.end) open = readEvent();
    },
    undefined,
    "The track was read up to there.",
  );
  return result;

  /** Reads one event. False at the end of the track. */
  function readEvent(): boolean {
    const begin: number = at;
    const time: number = tick + variable("a delta time");
    need(1, "the event after a delta time");
    let first: number = bytes[at]!;
    if (first >= 0x80) ++at;
    else if (status === null)
      throw new ImportFault(
        path,
        `The event at byte ${begin} uses running status, and no status byte stands before it.`,
      );
    else first = status;
    tick = time;
    if (first === 0xff) {
      status = null;
      need(1, "a meta event");
      const type: number = bytes[at++]!;
      const length: number = variable("the length of a meta event");
      need(length, "a meta event");
      const start: number = at;
      at += length;
      if (type === 0x2f) return false;
      if (type === 0x51) addTempo(bytes.subarray(start, at));
      else if (type === 0x58) addMeter(bytes.subarray(start, at));
      return true;
    }
    if (first === 0xf0 || first === 0xf7) {
      status = null;
      const length: number = variable("the length of a system exclusive event");
      need(length, "a system exclusive event");
      at += length;
      return true;
    }
    if (first >= 0xf0)
      throw new ImportFault(
        path,
        `The event at byte ${begin} is the system message 0x${first.toString(16)}, which a MIDI file does not carry.`,
      );
    status = first;
    const kind: number = first & 0xf0;
    const size: number = kind === 0xc0 || kind === 0xd0 ? 1 : 2;
    need(size, "a channel message");
    const pitch: number = bytes[at]!;
    const velocity: number = size === 2 ? bytes[at + 1]! : 0;
    if (pitch > 0x7f || velocity > 0x7f)
      throw new ImportFault(
        path,
        `The channel message at byte ${begin} has a data byte above 0x7f.`,
      );
    at += size;
    if (kind === 0x80 || kind === 0x90) {
      const on: boolean = kind === 0x90 && velocity !== 0;
      result.keys.push({
        tick,
        on,
        channel: first & 0x0f,
        pitch,
        velocity: on ? velocity : 0,
      });
    }
    return true;
  }

  function addTempo(data: Uint8Array): void {
    const micros: number =
      data.length === 3 ? data[0]! * 65536 + data[1]! * 256 + data[2]! : 0;
    if (micros === 0)
      findings.push({
        path,
        reason: `The tempo at tick ${tick} ${data.length === 3 ? "is 0" : `has ${data.length} bytes and not 3`}. It was ignored.`,
      });
    else result.tempos.push({ tick, secondsPerQuarter: micros / 1_000_000 });
  }

  function addMeter(data: Uint8Array): void {
    if (data.length !== 4)
      findings.push({
        path,
        reason: `The time signature at tick ${tick} has ${data.length} bytes and not 4. It was ignored.`,
      });
    else if (data[0] === 0)
      result.unsupported.push({
        kind: "meter",
        track,
        tick,
        reason: "a time signature of no counts has no beats",
      });
    else
      result.meters.push({
        tick,
        numerator: data[0]!,
        denominator: AutoMovieGeometryMath.pow(2, data[1]!),
      });
  }

  function need(count: number, what: string): void {
    if (at + count > chunk.end)
      throw new ImportFault(
        path,
        `The track ends inside ${what} at byte ${at}.`,
      );
  }

  /** `getVariableLengthNumber`, bounded at the four bytes the specification allows. */
  function variable(what: string): number {
    let sum: number = 0;
    for (let i: number = 0; i < 4; ++i) {
      need(1, what);
      const byte: number = bytes[at++]!;
      sum = sum * 128 + (byte & 0x7f);
      if (!(byte & 0x80)) return sum;
    }
    throw new ImportFault(
      path,
      `The number of ${what} at byte ${at - 4} runs past four bytes.`,
    );
  }
}
