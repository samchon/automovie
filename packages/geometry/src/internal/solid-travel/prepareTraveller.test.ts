import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareTraveller } from "./prepareTraveller";

test("pace and place agree at stops, between stops and on a new pass in either direction", () => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const place = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation });
  for (const n of [32, 64]) {
    const stops = Array.from({ length: n }, (_, i) => ({ time: i, place: place(i * i) }));
    const track = prepareTraveller({
      id: "wheel", stops,
      solids: [{ id: "rim", kind: "sphere", radius: 1, material: "wood", transform: place(0) }],
    }, [], (error) => { throw error; });
    assert.ok(track);
    const times = stops.flatMap(({ time }) => [time, time + 0.5]);
    for (const t of [-2, ...times, ...[...times].reverse(), -1, n, 1, n - 2]) {
      const i = Math.max(0, Math.min(n - 1, Math.floor(t)));
      const speed = t < 0 || i === n - 1 ? 0 : 2 * i + 1;
      assert.deepEqual(track.place(t), place(i * i + speed * (t - i)));
      assert.deepEqual(track.pace(t), {
        until: t < 0 ? 0 : i === n - 1 ? Infinity : i + 1,
        velocity: { x: speed, y: 0, z: 0 }, turn: 0,
      });
    }
  }
});
