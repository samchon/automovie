import type {
  IAutoMovieContactReceipt as Contact,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMovieVector3,
  IAutoMoviePhysicalPlayback as Playback,
} from "@automovie/interface";

export function readHistory(
  bytes: Uint8Array,
  segments: readonly Playback.ISegment[],
  end: number,
): Pick<Playback, "contacts" | "ownership" | "impulses"> | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let offset = 0;
  function count(): number {
    const n = view.getUint32(offset);
    offset += 4;
    if (n > bytes.length - offset) throw new RangeError("Truncated history.");
    return n;
  }
  function number(): number {
    const n = view.getFloat64(offset);
    offset += 8;
    if (!Number.isFinite(n)) throw new RangeError("Nonfinite history.");
    return n;
  }
  function text(): string {
    const size = count();
    if (!size) throw new RangeError("Empty history id.");
    offset += size;
    return decoder.decode(bytes.subarray(offset - size, offset));
  }
  function vector(): IAutoMovieVector3 {
    return Object.freeze({ x: number(), y: number(), z: number() });
  }
  function side(): Contact.IA {
    return Object.freeze({
      body: text(),
      bone: text(),
      shape: text(),
      material: text(),
    });
  }
  function applied(): Contact.ISampleAppliedImpulse {
    const a = number();
    const b = number();
    if (a < 0 || b < 0) throw new RangeError("Negative transfer.");
    return Object.freeze({ a, b });
  }
  const ownership: IAutoMoviePhysicalOwnershipEvent[] = [];
  const impulses: IAutoMoviePhysicalImpulseEvent[] = [];
  const contacts: Contact[] = [];
  const segKey = (body: string, bone: string): string => `${body.length}:${body}:${bone}`;
  const ids = new Set(segments.map((row) => segKey(row.body, row.bone)));
  const entered: Set<string> = new Set();
  const bodies = new Set(segments.map((row) => row.body));
  const episodes: Set<string> = new Set();
  try {
    for (let n = count(); n > 0; --n) {
      const body = text();
      const bone = text();
      const kind = text();
      const time = number();
      const key = segKey(body, bone);
      if (!ids.has(key) || (kind !== "dynamic" &&
        kind !== "authored" &&
        kind !== "return") ||
          time < (ownership[ownership.length -
            1]?.time ??
            0) || time > end) return null;
      if (time === 0) entered.add(key);
      ownership.push(Object.freeze({ body, bone, kind, time }));
    }
    if (entered.size !== ids.size) return null;
    for (let n = count(); n > 0; --n) {
      const body = text();
      const time = number();
      if (!bodies.has(body) || time < 0 || time >= end) return null;
      impulses.push(Object.freeze({ body, time }));
    }
    for (let n = count(); n > 0; --n) {
      const id = text();
      const a = side();
      const b = side();
      if (episodes.has(id) || ![a, b].every((s) => s.body === "floor" ||
          ids.has(segKey(s.body, s.bone)))) return null;
      episodes.add(id);
      const samples: Contact.ISample[] = [];
      let total = 0;
      let least = Infinity;
      let peak = 0;
      for (let m = count(); m > 0; --m) {
        const start = number();
        const stop = number();
        const point = vector();
        const normal = vector();
        const separation = number();
        const compression = number();
        const impulse = number();
        if (!(start >= 0 &&
          start < stop &&
          stop <= end &&
          impulse >= 0 &&
          compression >= 0) ||
            (samples.length &&
              samples[samples.length -
              1]!.end !== start)) return null;
        const sample: Contact.ISample = {
          start,
          end: stop,
          point,
          normal,
          separation,
          compression,
          impulse,
        };
        const transferred = count();
        if (transferred > 1) return null;
        if (transferred) sample.appliedImpulse = applied();
        const compliant = count();
        if (compliant > 1) return null;
        if (compliant) sample.compliant = Object.freeze({ point: vector(), normal: vector(),
          separation: number(), appliedImpulse: applied() });
        total += impulse;
        least = Math.min(least, separation);
        peak = Math.max(peak, compression);
        samples.push(Object.freeze(sample));
      }
      const first = samples[0];
      if (!first || !Number.isFinite(total)) return null;
      Object.freeze(samples);
      contacts.push(
        Object.freeze({
          id,
          a,
          b,
          start: first.start,
          end: samples[samples.length - 1]!.end,
          point: first.point,
          normal: first.normal,
          separation: least,
          compression: peak,
          samples,
          impulse: total,
          source: "solver",
        }),
      );
    }
  } catch {
    return null;
  }
  if (offset !== bytes.length) return null;
  return {
    contacts: Object.freeze(contacts),
    ownership: Object.freeze(ownership),
    impulses: Object.freeze(impulses),
  };
}
