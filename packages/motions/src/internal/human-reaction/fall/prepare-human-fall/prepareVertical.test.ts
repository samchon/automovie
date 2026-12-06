import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { IDescent } from "./IDescent";
import { prepareVertical } from "./prepareVertical";

const G: number = AutoMovieEngineGravity.STANDARD;

test("falls from rest as -ln(cosh(sqrt(g k) t)) / k and lands after the drop", () => {
  for (const k of [0.002, 0.004, 0.3])
    for (const drop of [0.5, 3, 40]) {
      const descent: IDescent = prepareVertical(
        { position: { x: 1, y: drop + 2, z: -1 }, velocity: { x: 0, y: 0, z: 0 } },
        k,
        drop,
      );
      const s: number = Math.sqrt(G * k);
      assert.ok(
        Math.abs(descent.end - Math.acosh(Math.exp(k * drop)) / s) < 1e-9 * descent.end,
        `end ${k} ${drop}`,
      );
      for (const t of [0, descent.end / 3, descent.end]) {
        const at = descent.at(t);
        assert.ok(Math.abs(at.position.y - (drop + 2 + -Math.log(Math.cosh(s * t)) / k)) < 1e-9, `y ${t}`);
        assert.ok(Math.abs(at.velocity.y + Math.sqrt(G / k) * Math.tanh(s * t)) < 1e-9, `v ${t}`);
        assert.equal(at.position.x, 1);
        assert.equal(at.position.z, -1);
      }
      assert.ok(Math.abs(descent.at(descent.end).position.y - 2) < 1e-9);
    }
});

test("rises to the drag apex of an upward launch, then falls past the exit", () => {
  const k: number = 0.01;
  const v0: number = 6;
  const terminal: number = Math.sqrt(G / k);
  const descent: IDescent = prepareVertical(
    { position: { x: 0, y: 10, z: 0 }, velocity: { x: 0, y: v0, z: 0 } },
    k,
    10,
  );
  const apex: number = Math.atan(v0 / terminal) / Math.sqrt(G * k);
  const rise: number = Math.log1p((v0 / terminal) ** 2) / (2 * k);
  assert.ok(Math.abs(descent.at(apex).position.y - (10 + rise)) < 1e-9);
  assert.ok(Math.abs(descent.at(apex).velocity.y) < 1e-9);
  assert.ok(rise < (v0 * v0) / (2 * G));
  assert.ok(Math.abs(descent.at(descent.end).position.y) < 1e-9);
});

test("obeys w' = -g - k w |w| along the whole flight", () => {
  const k: number = 0.05;
  for (const vy of [4, 0, -2, -20]) {
    const descent: IDescent = prepareVertical(
      { position: { x: 0, y: 5, z: 0 }, velocity: { x: 0, y: vy, z: 0 } },
      k,
      5,
    );
    assert.ok(Math.abs(descent.at(0).velocity.y - vy) < 1e-12, `entry ${vy}`);
    const h: number = 1e-5;
    for (let i: number = 1; i < 10; ++i) {
      const t: number = (descent.end * i) / 10;
      const w: number = descent.at(t).velocity.y;
      const rate: number = (descent.at(t + h).velocity.y - descent.at(t - h).velocity.y) / (2 * h);
      assert.ok(Math.abs(rate - (-G - k * w * Math.abs(w))) < 1e-4, `${vy} ${t}`);
      const slope: number = (descent.at(t + h).position.y - descent.at(t - h).position.y) / (2 * h);
      assert.ok(Math.abs(slope - w) < 1e-6, `slope ${vy} ${t}`);
    }
  }
});
