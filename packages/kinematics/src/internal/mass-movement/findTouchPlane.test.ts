import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPreparedTouch } from "./IPreparedTouch";
import type { ISitePlace } from "./ISitePlace";
import { findTouchPlane } from "./findTouchPlane";

test("a moving point shares only the fixed surface across poses", () => {
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  const forms = new Set<unknown>();
  const points = new Set<unknown>();
  const at = (y: number) => ({ position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  const base: ISitePlace = {
    site: null, at: at(0),
    solid: { at: at(0), shape: { kind: "sphere", id: "top", material: "stone", radius: 1, transform: at(0) } },
  };
  for (const y of [1, 2, 3]) {
    const other = { site: null, solid: null, at: at(y) };
    const answer = findTouchPlane(base, other, 0.001, { select: (props, temporary) => {
      assert.equal(temporary?.size, 1);
      const result = select(props, temporary);
      forms.add(result.value.cores[0]![0]);
      points.add(result.value.cores[1]![0]);
      return result;
    } });
    assert.deepEqual(answer, findTouchPlane(base, other, 0.001));
  }
  assert.equal(forms.size, 1);
  assert.equal(points.size, 3);
});

test.each([8, 16])("%i poses reuse one ordered solid pair and rebind when either solid changes", (count) => {
  const select = AutoMoviePhysicsClearancePreparing.prepareSelections();
  let selections = 0;
  const prepared: IPreparedTouch = {
    select: (props, temporary) => {
      ++selections;
      assert.equal(temporary, undefined);
      return select(props);
    },
  };
  const at = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  const sphere = (radius: number) => ({
    kind: "sphere" as const, id: "ball", material: "stone", radius, transform: at(0),
  });
  const first = sphere(1);
  const next = sphere(0.5);
  const changed = sphere(0.25);
  const placed = (shape: ReturnType<typeof sphere>, x: number): ISitePlace =>
    ({ site: null, at: at(x), solid: { shape, at: at(x) } });
  const check = (a: ISitePlace, b: ISitePlace) => {
    const direct = findTouchPlane(a, b, 0.001);
    const found = findTouchPlane(a, b, 0.001, prepared);
    assert.deepEqual(found, direct);
    return found;
  };
  const original = check(placed(first, 0), placed(next, 2));
  const reader = prepared.pair!.read;
  for (let i = 0; i < count; ++i) {
    const x = (i % 2 ? -1 : 1) * (2 + i / count);
    const result = check(placed(first, 0), placed(next, x));
    assert.ok(typeof result !== "string");
    assert.equal(result.normal.x, Math.sign(x));
    assert.equal(result.above.x, x - Math.sign(x) / 2);
    assert.equal(prepared.pair!.read, reader);
  }
  assert.equal(selections, 1);
  check(placed(first, 0), placed(changed, 2));
  check(placed(next, 0), placed(changed, 2));
  check(placed(changed, 2), placed(next, 0));
  assert.deepEqual(check(placed(first, 0), placed(next, 2)), original);
  assert.equal(selections, 5);
});
