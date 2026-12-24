import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalSegmentState as State,
} from "@automovie/interface";

export function playbackOf<Row extends { body: string; bone: string; held: boolean }>(
  identity: string,
  end: number,
  rate: number,
  history: Pick<IAutoMoviePhysicalPlayback, "contacts" | "ownership" | "impulses">,
  records: readonly Row[],
  state: (record: Row, index: number) => State,
): IAutoMoviePhysicalPlayback {
  function check(t: number): void {
    if (!(t >= 0 &&
      t <= end))
      throw new RangeError("Time outside physical playback.");
  }
  const playback: IAutoMoviePhysicalPlayback = {
    identity, end, rate, ...history, supportWrenches: Object.freeze([]),
    recovery: Object.freeze({}),
    ownershipAt(body, bone, time) {
      check(time);
      for (let i = history.ownership.length - 1; i >= 0; i--) {
        const event = history.ownership[i]!;
        if (event.body === body && event.bone === bone && event.time <= time)
          return event.kind;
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
      let chord = false;
      if (!key) {
        const stepStart = index / rate;
        const stepEnd = (index + 1) / rate;
        for (let i = 0; i < history.contacts.length; ++i) {
          const c = history.contacts[i]!;
          if (c.end > stepStart && c.start < stepEnd) {
            chord = true;
            break;
          }
        }
        if (!chord) {
          for (let i = 0; i < history.impulses.length; ++i) {
            if (history.impulses[i]!.time === stepStart) {
              chord = true;
              break;
            }
          }
        }
      }
      for (let i = 0; i < records.length; ++i) {
        const record = records[i]!;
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
