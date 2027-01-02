import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISourceRange } from "./ISourceRange";
import { centralRange } from "./centralRange";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";
import { layerCover } from "./layerCover";
import { pictureIdentity } from "./pictureIdentity";
import { transitionWeights } from "./transitionWeights";
import { speakerDirection } from "../spatial-sound/speakerDirection";

/** A shot of four seconds with two events of its own clock. */
const shot: ISourceRange = { start: exactSeconds(3), end: exactSeconds(7), events: [
  { id: "knock", second: exactSeconds(1) }, { id: "open", second: exactSeconds(2.5) },
] };

test("a trim takes what it selects of the shot, and says when that is not all it asked", (): void => {
  for (const [trim, start, end, whole] of [
    [null, 0, 4, true],
    [{ type: "seconds", start: 1, duration: 2 }, 1, 3, true],
    [{ type: "events", start: "knock", end: "open" }, 1, 2.5, true],
    [{ type: "seconds", start: 3, duration: 2 }, 3, 4, false],
    [{ type: "seconds", start: -1, duration: 2 }, 0, 1, false],
    [{ type: "seconds", start: 5, duration: 1 }, 0, 4, false],
    [{ type: "seconds", start: 1, duration: 0 }, 0, 4, false],
    [{ type: "events", start: "open", end: "knock" }, 0, 4, false],
    [{ type: "events", start: "knock", end: "close" }, 1, 4, false],
    [{ type: "events", start: "ring", end: "open" }, 0, 2.5, false],
  ] as const) {
    const { offset, limit, reason } = centralRange(trim as Parameters<typeof centralRange>[0], shot);
    assert.deepEqual([displayTime(offset), displayTime(limit), reason === null], [start, end, whole], JSON.stringify(trim));
  }
});

test("edit-clock lookups bound reads logarithmically/linearly and preserve exact duplicates, ties, windows and directions", (): void => {
  // 1. centralRange scans events once (N reads instead of 2N) and flags duplicate event IDs.
  for (const n of [16, 32]) {
    let reads: number = 0;
    const raw = Array.from({ length: n }, (_, i) => ({
      id: `ev-${i}`,
      second: exactSeconds((i + 1) * 0.25),
    }));
    const tracked = new Proxy(raw, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const res = centralRange(
      { type: "events", start: "ev-2", end: `ev-${n - 2}` },
      { start: exactSeconds(0), end: exactSeconds(n), events: tracked },
    );
    assert.equal(reads, n);
    assert.equal(res.reason, null);
    assert.equal(displayTime(res.offset), 0.75);
    assert.equal(displayTime(res.limit), (n - 1) * 0.25);
  }
  // Duplicate start/end event ID retains the first occurrence and reports a reason.
  const dup = centralRange(
    { type: "events", start: "a", end: "b" },
    {
      start: exactSeconds(0),
      end: exactSeconds(5),
      events: [
        { id: "a", second: exactSeconds(1) },
        { id: "a", second: exactSeconds(2) },
        { id: "b", second: exactSeconds(4) },
      ],
    },
  );
  assert.equal(displayTime(dup.offset), 1);
  assert.equal(displayTime(dup.limit), 4);
  assert.ok(dup.reason !== null);

  // Duplicate end ID and start===end retain first occurrence and report a reason.
  const dupEnd = centralRange(
    { type: "events", start: "a", end: "b" },
    {
      start: exactSeconds(0),
      end: exactSeconds(5),
      events: [
        { id: "a", second: exactSeconds(1) },
        { id: "b", second: exactSeconds(3) },
        { id: "b", second: exactSeconds(4) },
      ],
    },
  );
  assert.equal(displayTime(dupEnd.offset), 1);
  assert.equal(displayTime(dupEnd.limit), 3);
  assert.ok(dupEnd.reason !== null);

  // 2. layerCover and transitionWeights locate shuffled/late keys in O(log K) reads and match endpoints.
  for (const k of [32, 64]) {
    let lcReads: number = 0;
    const keys = Array.from({ length: k }, (_, i) => ({ at: i, weight: i / (k - 1) }));
    const pKeys = new Proxy(keys, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++lcReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    for (const t of [k - 2.5, 0.25, Math.floor(k / 2) + 0.5]) {
      lcReads = 0;
      const sample = layerCover({ start: exactSeconds(0), weights: pKeys }, exactSeconds(t));
      assert.ok(lcReads <= 2 * Math.ceil(Math.log2(k)) + 4, `lcReads=${lcReads} for k=${k} t=${t}`);
      assert.ok(Math.abs(sample.cover - t / (k - 1)) < 1e-12);
    }
    // Endpoints at before-start and at-end clamp identically.
    assert.equal(layerCover({ start: exactSeconds(0), weights: keys }, exactSeconds(-1)).cover, 0);
    assert.equal(layerCover({ start: exactSeconds(0), weights: keys }, exactSeconds(k + 5)).cover, 1);

    let twReads: number = 0;
    const curve = Array.from({ length: k }, (_, i) => ({
      at: i / (k - 1),
      outgoing: 1 - i / (k - 1),
      incoming: i / (k - 1),
    }));
    const pCurve = new Proxy(curve, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++twReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    for (const p of [0.95, 0.05, 0.5]) {
      twReads = 0;
      const [outW, inW] = transitionWeights({ kind: "crossDissolve", curve: pCurve }, p);
      assert.ok(twReads <= 2 * Math.ceil(Math.log2(k)) + 4, `twReads=${twReads} for k=${k} p=${p}`);
      assert.ok(Math.abs(outW - (1 - p)) < 1e-12 && Math.abs(inW - p) < 1e-12);
    }
    // Left limit at progress = 1 uses final key pair cleanly.
    assert.deepEqual(transitionWeights({ kind: "crossDissolve", curve }, 1), [0, 1]);
  }

  // 3. pictureIdentity separates area parts from weights when a window appears, preserves equal-weight cuts
  // on both left and right limits, handles gaps with overlays, and scales O(N) over N and 2N nonzero overlays.
  const baseSpan = {
    entry: { entryId: "base", play: { shotId: "s0", transition: null } },
    start: exactSeconds(0),
    end: exactSeconds(4),
    activeStart: exactSeconds(0),
    activeEnd: exactSeconds(4),
  } as unknown as Parameters<typeof pictureIdentity>[0][number];
  const halfWindow = { left: 0, top: 0, right: 0.5, bottom: 1 };
  const layers = [
    {
      entry: { entryId: "zero", play: { shotId: "s1", transition: null } },
      start: exactSeconds(0),
      end: exactSeconds(4),
      activeStart: exactSeconds(0),
      activeEnd: exactSeconds(4),
      weights: [{ at: 0, weight: 0 }],
    },
    {
      entry: { entryId: "win", play: { shotId: "s2", transition: null } },
      start: exactSeconds(0),
      end: exactSeconds(4),
      activeStart: exactSeconds(0),
      activeEnd: exactSeconds(4),
      weights: [{ at: 0, weight: 0.8, place: halfWindow }],
    },
    {
      entry: { entryId: "tie", play: { shotId: "s3", transition: null } },
      start: exactSeconds(0),
      end: exactSeconds(4),
      activeStart: exactSeconds(0),
      activeEnd: exactSeconds(4),
      weights: [{ at: 0, weight: 0.25 }],
    },
  ] as unknown as NonNullable<Parameters<typeof pictureIdentity>[3]>;
  const id = pictureIdentity([baseSpan], exactSeconds(1), false, layers);
  assert.deepEqual(id.weights, [0.75, 0, 0.8 * 0.75, 0.25]);
  assert.equal(id.shown, "base");
  assert.equal(id.windows[2]?.cover, 0.8);

  // Equal-weight 50/50 crossDissolve cut: right limit (left=false) shows incoming, left limit (left=true) shows outgoing.
  const outSpan = {
    entry: { entryId: "out", play: { shotId: "a", transition: { kind: "crossDissolve" } } },
    start: exactSeconds(0),
    end: exactSeconds(1),
    activeStart: exactSeconds(0),
    activeEnd: exactSeconds(1.5),
  } as unknown as Parameters<typeof pictureIdentity>[0][number];
  const inSpan = {
    entry: { entryId: "in", play: { shotId: "b", transition: null } },
    start: exactSeconds(1),
    end: exactSeconds(2),
    activeStart: exactSeconds(0.5),
    activeEnd: exactSeconds(2),
  } as unknown as Parameters<typeof pictureIdentity>[0][number];
  const rightCut = pictureIdentity([outSpan, inSpan], exactSeconds(1), false);
  const leftCut = pictureIdentity([outSpan, inSpan], exactSeconds(1), true);
  assert.deepEqual([rightCut.live, rightCut.shown], ["in", "in"]);
  assert.deepEqual([leftCut.live, leftCut.shown], ["out", "out"]);
  assert.deepEqual(rightCut.weights, [0.5, 0.5]);
  assert.deepEqual(leftCut.weights, [0.5, 0.5]);

  // Gap with a tiny overlay shows the overlay rather than null.
  const gapSpan = {
    entry: { entryId: "gap", play: null },
    start: exactSeconds(0),
    end: exactSeconds(4),
    activeStart: exactSeconds(0),
    activeEnd: exactSeconds(4),
  } as unknown as Parameters<typeof pictureIdentity>[0][number];
  for (const [span, id] of [[baseSpan, "base"], [gapSpan, null]] as const) {
    const right = pictureIdentity([span], exactSeconds(1), false);
    const left = pictureIdentity([span], exactSeconds(1), true);
    assert.deepEqual(right, { live: id, shown: id, weights: [1], windows: [null], transition: null });
    assert.deepEqual(left, right);
    assert.notEqual(left.weights, right.weights);
    assert.notEqual(left.windows, right.windows);
  }
  const overGap = pictureIdentity([gapSpan], exactSeconds(1), false, [
    {
      entry: { entryId: "pip", play: { shotId: "s", transition: null } },
      start: exactSeconds(0),
      end: exactSeconds(4),
      activeStart: exactSeconds(0),
      activeEnd: exactSeconds(4),
      weights: [{ at: 0, weight: 0.05, place: halfWindow }],
    } as unknown as NonNullable<Parameters<typeof pictureIdentity>[3]>[number],
  ]);
  assert.equal(overGap.live, null);
  assert.equal(overGap.shown, "pip");

  // N and 2N nonzero full-frame overlays match direct prefix multiplication within 1e-13 and read layers O(N).
  for (const n of [8, 16]) {
    let layerReads: number = 0;
    const rawLayers = Array.from({ length: n }, (_, i) => ({
      entry: { entryId: `L${i}`, play: { shotId: `s${i}`, transition: null } },
      start: exactSeconds(0),
      end: exactSeconds(4),
      activeStart: exactSeconds(0),
      activeEnd: exactSeconds(4),
      weights: [{ at: 0, weight: 0.1 + (i % 4) * 0.05 }],
    }));
    const trackedLayers = new Proxy(rawLayers, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++layerReads;
        return Reflect.get(target, prop, receiver);
      },
    }) as unknown as NonNullable<Parameters<typeof pictureIdentity>[3]>;
    const fast = pictureIdentity([baseSpan], exactSeconds(1), false, trackedLayers);
    assert.ok(layerReads <= 2 * n + 2, `layerReads=${layerReads} for n=${n}`);
    let expected: number[] = [1];
    for (let i: number = 0; i < n; ++i) {
      const c: number = 0.1 + (i % 4) * 0.05;
      expected = [...expected.map((w): number => w * (1 - c)), c];
    }
    let expectedHeaviest: number = 0;
    for (let i: number = 0; i < expected.length; ++i)
      if (expected[i]! > expected[expectedHeaviest]!) expectedHeaviest = i;
    const expectedShown: string =
      expectedHeaviest === 0 ? "base" : `L${expectedHeaviest - 1}`;
    assert.equal(fast.shown, expectedShown, `shown mismatch at n=${n}`);
    assert.equal(fast.weights.length, expected.length);
    for (let i: number = 0; i < expected.length; ++i)
      assert.ok(Math.abs(fast.weights[i]! - expected[i]!) < 1e-13, `n=${n}[${i}]`);
  }

  // Reversal-rounding witness (#8270): forward product gives base 0.48728465955701389 < L2,
  // whereas suffix product rounds base up to 0.48728465955701394 === L2. Discrete `shown` must stay L2.
  const makeFullFrameLayers = (
    ws: readonly number[],
  ): NonNullable<Parameters<typeof pictureIdentity>[3]> =>
    ws.map((w, i) => ({
      entry: { entryId: `L${i}`, play: { shotId: `s${i}`, transition: null } },
      start: exactSeconds(0),
      end: exactSeconds(4),
      activeStart: exactSeconds(0),
      activeEnd: exactSeconds(4),
      weights: [{ at: 0, weight: w }],
    })) as unknown as NonNullable<Parameters<typeof pictureIdentity>[3]>;
  const witnessW3: number = 0.48728465955701394;
  const witnessLayers = makeFullFrameLayers([0.01, 0.04, witnessW3]);
  for (const t of [0.5, 2.25, 0.5, 3.5]) {
    const res = pictureIdentity([baseSpan], exactSeconds(t), false, witnessLayers);
    assert.equal(res.shown, "L2", `witness shown at t=${t}`);
    assert.equal(res.live, "base");
  }
  // Neighboring weights: strictly below tie selects base, strictly above selects L2, exact forward tie keeps base.
  assert.equal(
    pictureIdentity([baseSpan], exactSeconds(1), false, makeFullFrameLayers([0.01, 0.04, witnessW3 - 1e-15])).shown,
    "base",
  );
  assert.equal(
    pictureIdentity([baseSpan], exactSeconds(1), false, makeFullFrameLayers([0.01, 0.04, witnessW3 + 1e-15])).shown,
    "L2",
  );
  // Exact forward tie: 1 * 0.5 * (1 - 1/3) = 1/3 === 1/3 -> strict comparison keeps base.
  assert.equal(
    pictureIdentity([baseSpan], exactSeconds(1), false, makeFullFrameLayers([0.5, 0.25, 0.375 / 1.375])).shown,
    "base",
  );

  // 4. speakerDirection matches unit spherical coordinates across elevations.
  for (const [azimuthDegrees, elevationDegrees] of [[30, 45], [-110, 0], [180, -30]] as const) {
    const d = speakerDirection({ label: "sp", azimuthDegrees, elevationDegrees });
    const az = (azimuthDegrees * Math.PI) / 180;
    const el = (elevationDegrees * Math.PI) / 180;
    assert.ok(Math.abs(d.x - (-Math.sin(az) * Math.cos(el))) < 1e-15);
    assert.ok(Math.abs(d.y - Math.sin(el)) < 1e-15);
    assert.ok(Math.abs(d.z - (-Math.cos(az) * Math.cos(el))) < 1e-15);
    assert.ok(Math.abs(Math.hypot(d.x, d.y, d.z) - 1) < 1e-15);
  }
});
