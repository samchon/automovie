import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClipLink } from "./IClipLink";
import type { IClipSpot } from "./IClipSpot";
import { listTouchLinks } from "./listTouchLinks";
import { placeClipSpot } from "./placeClipSpot";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareTouchMotion } from "./prepareTouchMotion";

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

  test("a support on the body is read with all that carries it", (): void => {
    assert.deepEqual(used(1, 3), [true, true, false, true]);
  });
});
