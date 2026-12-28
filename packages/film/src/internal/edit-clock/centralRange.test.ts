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

  // 2. layerCover and transitionWeights locate late keys in O(log K) reads and match endpoints.
  for (const k of [32, 64]) {
    let lcReads: number = 0;
    const keys = Array.from({ length: k }, (_, i) => ({ at: i, weight: i / (k - 1) }));
    const pKeys = new Proxy(keys, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++lcReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const late = layerCover({ start: exactSeconds(0), weights: pKeys }, exactSeconds(k - 2.5));
    assert.ok(lcReads <= 2 * Math.ceil(Math.log2(k)) + 4, `lcReads=${lcReads} for k=${k}`);
    assert.ok(Math.abs(late.cover - (k - 2.5) / (k - 1)) < 1e-12);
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
    const [outW, inW] = transitionWeights({ kind: "crossDissolve", curve: pCurve }, 0.95);
    assert.ok(twReads <= 2 * Math.ceil(Math.log2(k)) + 4, `twReads=${twReads} for k=${k}`);
    assert.ok(Math.abs(outW - 0.05) < 1e-12 && Math.abs(inW - 0.95) < 1e-12);
    // Left limit at progress = 1 uses final key pair cleanly.
    assert.deepEqual(transitionWeights({ kind: "crossDissolve", curve }, 1), [0, 1]);
  }

  // 3. pictureIdentity separates area parts from weights when a window appears and keeps tied layers exact.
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