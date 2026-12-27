import assert from "node:assert/strict";
import type { IAutoMovieExportError, IAutoMovieExportOutcome } from "@automovie/interface";
import { describe, it } from "vitest";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { measureDeliveryRetiming } from "./measureDeliveryRetiming";
import { verifyDeliveryObservations } from "./verifyDeliveryObservations";

const NTSC: number = 1001 / 24000;

interface IFixture {
  readonly track: IDeliveryTrack;
  readonly start: number;
  readonly ordered: number[];
  readonly times: Float32Array;
  readonly data: Float32Array;
  readonly outcomes: IAutoMovieExportOutcome[];
}

/**
 * A declared two-key channel encoded as FLOAT times and values, with direct
 * observations stored as interleaved source seconds and values.
 */
interface IChannelInput {
  path: "translation" | "weights" | "rotation";
  interpolation: "LINEAR" | "STEP" | "sampled";
  start: number;
  keys: readonly (readonly [number, readonly number[]])[];
  observations?: readonly (readonly [number, readonly number[]])[];
}

function fixture(props: IChannelInput): IFixture {
  const width: number = props.keys[0]![1].length;
  const rows: number[] = [];
  for (const [t, v] of props.observations ?? []) rows.push(t, ...v);
  const ordered: number[] = [];
  const keys: Map<number, number[]> = new Map();
  const data: number[] = [];
  for (const [time, value] of props.keys) {
    ordered.push(time);
    keys.set(time, [...value]);
    data.push(...value);
  }
  const track: IDeliveryTrack = {
    channel: { source: ["model", "m", "part", "p"], path: props.path, interpolation: props.interpolation, times: ordered },
    width,
    metric: props.path === "translation" ? "position-m" : props.path === "rotation" ? "angle-rad" : "weight",
    measure: props.path === "translation" ? "distance" : props.path === "rotation" ? "turn" : "component",
    keys,
    ...(props.observations ? { observations: Float64Array.from(rows), observed: rows.length } : {}),
  };
  return {
    track,
    start: props.start,
    ordered,
    times: Float32Array.from(ordered, (t: number): number => t - props.start),
    data: Float32Array.from(data),
    outcomes: [{
      source: ["model", "m", "part", "p", props.path], feature: "animation", status: "preserved",
      destination: { file: "scene.gltf", pointer: "/animations/0/samplers/0" },
      evidence: [{ type: "measured", metric: track.metric, maximum: 0, bound: null, witness: ["keys", String(props.keys.length)] }],
    }],
  };
}

function verify(
  f: IFixture, adaptive: number = -1, samples?: ReadonlyMap<number, number[][]>,
): IAutoMovieExportError | null {
  return verifyDeliveryObservations(f.track, f.start, f.ordered, f.times, f.data, f.outcomes, 0, samples, adaptive, null);
}

function measured(f: IFixture): { maximum: number; witness: readonly string[]; status: string } {
  const outcome: IAutoMovieExportOutcome = f.outcomes[0]!;
  const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
  assert.equal(evidence.type, "measured");
  if (evidence.type !== "measured") throw new Error("unreachable");
  return { maximum: evidence.maximum, witness: evidence.witness, status: outcome.status };
}

describe("verifyDeliveryObservations", (): void => {
  // One radian per second, reversing at frame 7. Keep the middle key
  // antipodal to its neighbors to distinguish signed and physical turns.
  function pose(time: number): number[] {
    const half: number = (7 * NTSC - Math.abs(time - 7 * NTSC)) / 2;
    return [0, Math.sin(half), 0, Math.cos(half)];
  }
  const turns: [number, number[]][] = [
    [0, pose(0)], [7 * NTSC, pose(7 * NTSC).map((n: number): number => -n)], [13 * NTSC, pose(13 * NTSC)],
  ];
  const observations: [number, number[]][] = [11, 3, 9, 1, 10, 4].map((frame: number): [number, number[]] =>
    [frame * NTSC, pose(frame * NTSC)]);

  it("keeps the declared turn separate from the rounded turn on interleaved reads", (): void => {
    const f: IFixture = fixture({ path: "rotation", interpolation: "LINEAR", start: 0, keys: turns, observations });
    assert.equal(verify(f), null);
    // A binary32 component and time each move by at most half an ulp here.
    const { maximum } = measured(f);
    assert.ok(maximum > 0 && maximum <= 4 * 2 ** -24);
  });

  it("reads packed endpoints once per observed arc and uses the evaluator for sampled retiming", (): void => {
    const f: IFixture = fixture({ path: "rotation", interpolation: "sampled", start: 0, keys: turns });
    let reads: number = 0;
    const data: Float32Array = new Proxy(f.data, {
      get(target: Float32Array, key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const samples: Map<number, number[][]> = new Map();
    for (const [time, q] of observations) samples.set(time, [q]);
    assert.equal(verify({ ...f, data }, 0, samples), null);
    assert.ok(reads <= 2 * 2 * 4);
    assert.ok(measured(f).maximum > 0 && measured(f).maximum <= 4 * 2 ** -24);
    for (const q of f.track.keys.values())
      Object.defineProperty(q, "0", { get(): never { return assert.fail("unused source chord"); } });
    assert.equal(measureDeliveryRetiming(f.track, 0, f.ordered, f.times, f.data, pose), null);
    assert.ok(f.track.residual !== undefined && f.track.residual > 0 && f.track.residual <= 4 * 2 ** -24);
  });

  describe("LINEAR with exact dyadic keys", (): void => {
    const keys: [number, number[]][] = [[10, [0, 0, 0]], [11, [2, -4, 1]]];

    it("accepts the exact affine value and leaves the outcome untouched", (): void => {
      const f: IFixture = fixture({ path: "translation", interpolation: "LINEAR", start: 10, keys,
        observations: [[10.25, [0.5, -1, 0.25]], [10.5, [1, -2, 0.5]]] });
      assert.equal(verify(f), null);
      assert.deepEqual(measured(f), { maximum: 0, witness: ["keys", "2"], status: "preserved" });
    });

    it("reports a residual below the contradiction screen without discounting it", (): void => {
      // 2^-46, about 1.4e-14, is below 64 eps times the largest component
      // key scale |0| + |-4| = 4, about 5.7e-14, yet it is a real residual.
      const error: number = 64 * Number.EPSILON;
      const f: IFixture = fixture({ path: "translation", interpolation: "LINEAR", start: 10, keys,
        observations: [[10.5, [1 + error, -2, 0.5]]] });
      assert.equal(verify(f), null);
      const { maximum, witness, status } = measured(f);
      assert.equal(maximum, error);
      assert.equal(status, "approximated");
      assert.ok(witness.includes("10.5"));
    });

    it("refuses a contradicting observation at its absolute time and keeps the residual", (): void => {
      const f: IFixture = fixture({ path: "translation", interpolation: "LINEAR", start: 10, keys,
        observations: [[10.25, [0.5, -1, 0.25]], [10.75, [1.5, -3 + 0.001, 0.75]], [10.5, [1, -2, 0.5 + 0.002]]] });
      const failure: IAutoMovieExportError | null = verify(f);
      assert.ok(failure);
      assert.equal(failure.kind, "binding");
      assert.equal(failure.value, 10.75, "first contradicted instant in observation order");
      const { maximum, witness } = measured(f);
      assert.ok(Math.abs(maximum - 0.002) <= 1e-15);
      assert.ok(witness.includes("10.5"));
    });
  });

  describe("LINEAR with NTSC keys and non-dyadic values", (): void => {
    // Frames 7 and 13 at 24000/1001 fps hold weights 0.1 and 0.7. Frame 9 is
    // one third of the way, where the declared affine law gives exactly 0.3.
    const t7: number = 7 * NTSC;
    const t9: number = 9 * NTSC;
    const keys: [number, number[]][] = [[t7, [0.1]], [13 * NTSC, [0.7]]];

    it.each([["the clip origin", 0], ["a local origin", t7]] as const)(
      "accepts the compatible value from %s and records FLOAT rounding as measured", (_label: string, start: number): void => {
        const f: IFixture = fixture({ path: "weights", interpolation: "LINEAR", start, keys, observations: [[t9, [0.3]]] });
        assert.equal(verify(f), null);
        const { maximum } = measured(f);
        // FLOAT keys and times move the replayed value by a few 2^-24 relative
        // units, which the measurement must keep rather than round to zero.
        assert.ok(maximum <= 1e-7, `maximum ${maximum}`);
        if (maximum > 0) assert.ok(measured(f).witness.includes(String(t9)));
      });

    it.each([1e-9, -1e-9, 1e-6])("refuses an observation off the affine law by %s", (offset: number): void => {
      const f: IFixture = fixture({ path: "weights", interpolation: "LINEAR", start: 0, keys, observations: [[t9, [0.3 + offset]]] });
      const failure: IAutoMovieExportError | null = verify(f);
      assert.ok(failure);
      assert.equal(failure.value, t9);
      const { maximum, witness } = measured(f);
      assert.ok(Math.abs(maximum - Math.abs(offset)) <= 1e-7, `maximum ${maximum}`);
      assert.ok(witness.includes(String(t9)));
    });
  });

  describe("STEP", (): void => {
    const keys: [number, number[]][] = [[0, [0.25]], [1, [0.75]]];

    it("accepts the held value", (): void => {
      const f: IFixture = fixture({ path: "weights", interpolation: "STEP", start: 0, keys, observations: [[0.5, [0.25]]] });
      assert.equal(verify(f), null);
      assert.equal(measured(f).maximum, 0);
    });

    it("refuses any change before the next key, however small", (): void => {
      const delta: number = 4096 * Number.EPSILON;
      const f: IFixture = fixture({ path: "weights", interpolation: "STEP", start: 0, keys, observations: [[0.5, [0.25 + delta]]] });
      const failure: IAutoMovieExportError | null = verify(f);
      assert.ok(failure);
      assert.equal(failure.value, 0.5);
      assert.equal(measured(f).maximum, delta);
    });
  });

  it("measures adaptive samples off the keys without refusing them", (): void => {
    const f: IFixture = fixture({ path: "weights", interpolation: "LINEAR", start: 0, keys: [[0, [0]], [1, [2]]] });
    // The key-time sample disagrees with its key but is not an observation.
    const samples: Map<number, number[][]> = new Map([[0.5, [[1.5]]], [1, [[9]]]]);
    assert.equal(verify(f, 0, samples), null);
    const { maximum, witness, status } = measured(f);
    assert.equal(maximum, 0.5);
    assert.equal(status, "baked");
    assert.ok(witness.includes("0.5"));
  });
});
