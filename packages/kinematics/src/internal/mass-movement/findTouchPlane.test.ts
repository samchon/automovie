import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import assert from "node:assert/strict";
import { test } from "vitest";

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
    const answer = findTouchPlane(base, other, 0.001, (props, temporary) => {
      assert.equal(temporary?.size, 1);
      const result = select(props, temporary);
      forms.add(result.value.cores[0]![0]);
      points.add(result.value.cores[1]![0]);
      return result;
    });
    assert.deepEqual(answer, findTouchPlane(base, other, 0.001));
  }
  assert.equal(forms.size, 1);
  assert.equal(points.size, 3);
});
