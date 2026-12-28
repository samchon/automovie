import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClipLink } from "./IClipLink";
import type { IClipSpot } from "./IClipSpot";
import { listTouchLinks } from "./listTouchLinks";
import { placeClipSpot } from "./placeClipSpot";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareTouchMotion } from "./prepareTouchMotion";
import { visitTouchPlans } from "./visitTouchPlans";

describe("The links of a recording that a touch needs", (): void => {
  const STILL = { x: 0, y: 0, z: 0, w: 1 };
  // A root with a leg of two links and an arm of one.
  const links: readonly IClipLink[] = [-1, 0, 1, 0].map((parent, index) => ({
    id: `${index}`,
    parent,
    used: true,
    rest: { translation: { x: 0, y: 0, z: 0 }, rotation: STILL, scale: { x: 1, y: 1, z: 1 } },
    compare: STILL,
    translation: null,
    rotation: null,
    scale: null,
  }));
  const on = (link: number): IClipSpot => ({ link, at: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } });
  const used = (point: number, support: number): readonly boolean[] => {
    const plan = listTouchLinks(links, { point: on(point), support: on(support) });
    assert.equal(plan.support < 0, support < 0);
    return links.map((link) => plan.links.some((other) => link.id === other.id && other.used));
  };

  test("those that carry the point are read, and the others keep their numbers unread", (): void => {
    assert.deepEqual(used(2, -1), [true, true, true, false]);
  });

  test("probe setup visits only point and support ancestors at N and 2N", (): void => {
    for (const count of [32, 64]) {
      const source: IClipLink[] = [
        {
          ...links[0]!,
          rest: { ...links[0]!.rest, scale: { x: -2, y: 1, z: 3 } },
          rotation: { channel: { kind: "node", node: "0", path: "rotation" },
            times: [0, 1], values: [0, 0, 0, 1, 0, 1, 0, 0], interpolation: "linear" },
        },
        ...Array.from({ length: count }, (_, i) => ({ ...links[1]!, id: `unused-${i}` })),
        { ...links[1]!, rest: { ...links[1]!.rest, translation: { x: 1, y: 0, z: 2 } } },
        { ...links[2]!, parent: count + 1 },
        { ...links[3]!, rest: { ...links[3]!.rest, translation: { x: -1, y: 0, z: 1 } } },
      ];
      let reads: number = 0;
      const watched = new Proxy(source, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const plan = listTouchLinks(watched, { point: on(count + 2), support: on(count + 3) });
      assert.ok(reads <= 4, `${reads} source visits`);
      assert.equal(plan.links.length, 4);
      assert.deepEqual([plan.point, plan.support], [2, 3]);
      assert.deepEqual(plan.links.map(({ parent }) => parent), [-1, 0, 1, 0]);
      const touch = { point: on(count + 2), support: on(count + 3) };
      const visits: number[] = [0, 0, 0, 0];
      const packed = new Proxy(plan.links, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) visits[Number(key)]!++;
          return Reflect.get(target, key, receiver);
        },
      });
      const clip = { id: "clip", duration: 1, loop: "none" as const, name: null, tracks: [] };
      const read = prepareClipFrames(clip, packed, []);
      const full = prepareClipFrames(clip, source, []);
      const [piece] = prepareTouchMotion({ ...plan, links: packed }, touch, 1);
      const setup: number = reads;
      visits.fill(0);
      for (const at of [1, 0, 0.125, 0.75, 0.375]) {
        const frame = read(at, false);
        const baseline = full(at, false);
        assert.deepEqual(placeClipSpot(frame, on(plan.point)), placeClipSpot(baseline, touch.point));
        assert.deepEqual(placeClipSpot(frame, on(plan.support)), placeClipSpot(baseline, touch.support));
        assert.equal(frame.places.byteLength + frame.turns.byteLength + frame.mirrors.byteLength, 8 * 8 * 4);
        assert.ok(visits.every((n) => n <= 1));
        visits.fill(0);
        assert.deepEqual(piece!.read(at, at), [[0, 0], [0, 0], [0, 0], [0, 0]]);
        assert.deepEqual(visits, [0, 0, 0, 0]);
      }
      assert.equal(reads, setup);
    }
  });

  test.each([16, 32])("one partition reads the clock once for %i different site offsets", (count) => {
    let visits = 0;
    const times = new Proxy(Array.from({ length: count + 1 }, (_, i) => i), {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
        return Reflect.get(target, key, receiver);
      },
    });
    const moving: IClipLink = {
      ...links[0]!, translation: { channel: { kind: "node", node: "0", path: "translation" },
        times, interpolation: "linear", values: times.flatMap((t) => [0, t, 0]) },
    };
    const plan = listTouchLinks([moving], { point: on(0), support: on(-1) });
    visits = 0;
    for (let i = 0; i < count; ++i) {
      const point = { link: 0, at: { ...on(0).at, position: { x: 0, y: i, z: 0 } } };
      const pieces = [...prepareTouchMotion(plan, { point, support: on(-1) }, count)];
      assert.equal(pieces.length, count);
      assert.deepEqual(pieces[i]!.read(i, i)![0], [2 * i, 2 * i]);
    }
    // One pass to partition, then two native endpoints per prepared segment.
    assert.ok(visits > 0 && visits <= 3 * times.length, String(visits));
    assert.equal(plan.curves!.get(moving.translation!)!.size, count);
  });

  test("a repeated pair reads each source channel once for different site offsets", () => {
    for (const count of [16, 32]) {
      let reads = 0;
      const values = new Proxy([0, 0, 0, 1, 0, 1, 0, 0], {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const moving: IClipLink = {
        ...links[3]!, rotation: { channel: { kind: "node", node: "3", path: "rotation" },
          times: [0, 1], interpolation: "linear", values },
      };
      const plan = listTouchLinks([...links.slice(0, 3), moving], { point: on(2), support: on(3) });
      for (let i = 1; i <= count; ++i) {
        const point = { link: 2, at: { ...on(2).at, position: { x: i, y: 0, z: 0 } } };
        const [piece] = prepareTouchMotion(plan, { point, support: on(3) }, 1);
        const v = piece!.read(0, 0)![3];
        assert.ok(v[0] <= i * Math.PI && i * Math.PI <= v[1]);
      }
      assert.equal(reads, values.length);
    }
  });

  test("one live plan at a time for chain prefixes and repeated pairs", () => {
    for (const count of [16, 32]) {
      const chain = Array.from({ length: count }, (_, i) => ({ ...links[0]!, id: String(i), parent: i - 1 }));
      let reads = 0;
      const watched = new Proxy(chain, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const entry = { when: { type: "found" as const, distance: 0, speed: 1, least: 0, gap: 0 } };
      const prefix = chain.map((_, i) => ({ point: on(i), support: on(-1), entry }));
      const order: number[] = [];
      let visits = 0;
      visitTouchPlans(watched, [...prefix, prefix[0]!], (plan, contact) => {
        const index = contact % count;
        if (contact !== count) visits += index + 1;
        // A future prefix may not be packed yet. Unique paths retain no channel table.
        assert.equal(reads, visits);
        assert.equal(plan.links.length, index + 1);
        assert.equal(plan.curves !== undefined, index === 0);
        order.push(contact);
      });
      assert.deepEqual(order, [0, count, ...prefix.slice(1).map((_, i) => i + 1)]);
    }
  });

  test("a relative probe visits each packed local once with animated scale, mirror and independent turn", () => {
    for (const count of [16, 32]) {
      const source: IClipLink[] = [{
        ...links[0]!, scale: { channel: { kind: "node", node: "0", path: "scale" },
          times: [0, 1], interpolation: "linear", values: [-2, 1, 3, -3, 2, 3] },
      }, ...Array.from({ length: count }, (_, i) => ({ ...links[1]!, id: `other-${i}` })), {
        ...links[1]!, translation: { channel: { kind: "node", node: "1", path: "translation" },
          times: [0, 1], interpolation: "linear", values: [1, 0, 0, 2, 2, 0] },
      }, {
        ...links[3]!, parent: -1, rotation: { channel: { kind: "node", node: "3", path: "rotation" },
          times: [0, 1], interpolation: "linear", values: [0, 0, 0, 1, 0, 0, Math.SQRT1_2, Math.SQRT1_2] },
      }];
      const touch = {
        point: { link: count + 1, at: { position: { x: 0.5, y: 0.25, z: 0.25 }, rotation: STILL } },
        support: { link: count + 2, at: { position: { x: 0.25, y: -0.125, z: 0 }, rotation: STILL } },
      };
      const plan = listTouchLinks(source, touch);
      // Count access to the three animated channels themselves, independently
      // of how the probe traverses its local rows.
      const [first] = prepareTouchMotion(plan, touch, 1);
      assert.ok(first && plan.curves);
      assert.equal(plan.curves.size, 3);
      const reads: number[] = [];
      for (const segments of plan.curves.values()) {
        const slot = reads.push(0) - 1;
        const curve = segments.get(0)!;
        segments.set(0, new Proxy(curve, {
          get(target, key, receiver) {
            if (key === "read") ++reads[slot]!;
            return Reflect.get(target, key, receiver);
          },
        }));
      }
      const [piece] = prepareTouchMotion(plan, touch, 1);
      for (const t of [0.75, 0, 0.5, 1]) {
        reads.fill(0);
        const bounds = piece!.read(t, t)!;
        assert.deepEqual(reads, [1, 1, 1]);
        assert.deepEqual(bounds, first.read(t, t));
        const omega = Math.PI / 2;
        const c = AutoMovieGeometryMath.cos(omega * t);
        const s = AutoMovieGeometryMath.sin(omega * t);
        const x = -(2 + t) * (1 + t) - 0.5;
        const y = 2 * t * (1 + t) + 0.25;
        const vx = -3 - 2 * t + omega * y;
        const vy = 2 + 4 * t - omega * x;
        const expected = [c * y - s * x + 0.125, c * vx + s * vy, c * vy - s * vx, 0];
        expected.forEach((value, i) => {
          const [lo, hi] = bounds[i]!;
          assert.ok(lo <= value && value <= hi, `${t} axis ${i}: ${lo} <= ${value} <= ${hi}`);
        });
      }
    }
  });

  test("a support on the body is read with all that carries it", (): void => {
    assert.deepEqual(used(1, 3), [true, true, false, true]);
  });
});
