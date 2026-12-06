import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { ICap } from "./ICap";
import { directions } from "./directions";

const dot = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => a.x * b.x + a.y * b.y + a.z * b.z;

test("puts a unit direction on each cap's rim nearest the aim", () => {
  const cap = { normal: { x: 0, y: 1, z: 0 }, limit: 0.5 } as ICap;
  const [rim, ...rest] = directions({ x: 1, y: 0, z: 0 }, [cap]);
  assert.equal(rest.length, 0);
  assert.ok(nclose(Math.hypot(rim!.x, rim!.y, rim!.z), 1, 1e-12));
  assert.ok(nclose(dot(rim!, cap.normal), 0.5, 1e-12));
  assert.ok(rim!.x > 0 && Math.abs(rim!.z) < 1e-12);
});

test("adds the two unit directions on both rims where two caps' rims cross", () => {
  const a = { normal: { x: 0, y: 1, z: 0 }, limit: 0 } as ICap;
  const b = { normal: { x: 1, y: 0, z: 0 }, limit: 0 } as ICap;
  const out = directions({ x: 0, y: 0, z: 1 }, [a, b]);
  const crossings = out.filter((d) => nclose(dot(d, a.normal), 0, 1e-12) && nclose(dot(d, b.normal), 0, 1e-12));
  assert.equal(crossings.length >= 2, true);
  for (const d of out) assert.ok(nclose(Math.hypot(d.x, d.y, d.z), 1, 1e-12));
});

test("skips parallel caps' crossings and a rim the aim points along the normal of", () => {
  const cap = { normal: { x: 0, y: 1, z: 0 }, limit: 0.5 } as ICap;
  assert.deepEqual(directions({ x: 0, y: 1, z: 0 }, [cap, cap]), []);
});
