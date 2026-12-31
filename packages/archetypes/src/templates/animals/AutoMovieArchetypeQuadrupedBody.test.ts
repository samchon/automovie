import assert from "node:assert/strict";
import { test } from "vitest";

import { HORSE_BODY } from "../../internal/templates/fauna/quadruped-anatomy/HORSE_BODY";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

test("a bare body's shoulder spacing and muzzle follow its own proportions", () => {
  const withersHeight = 1.6;
  for (const [shoulders, ahead] of [[0.1, 0.18], [0.12, 0.23]] as const) {
    const drop = 0.31;
    const body = {
      ...HORSE_BODY,
      track: { shoulders },
      head: { ...HORSE_BODY.head, nose: { drop, ahead } },
    };
    readPart(AutoMovieArchetypeQuadrupedBody.part({ body, withersHeight, girth: 1.9, massKg: 540 }), (animal) => {
      const left = animal.port("leftForeHumerus").at;
      const right = animal.port("rightForeHumerus").at;
      assert.ok(Math.abs(left[0] - shoulders * withersHeight) < 1e-9);
      animal.stands("rightForeHumerus", [-left[0], left[1], left[2]]);
      const [, y, z] = animal.port("head").at;
      const muzzle = animal.port("muzzle").at;
      const reach = withersHeight * (Math.hypot(drop, ahead) + 0.06);
      assertNear(Math.hypot(muzzle[1] - y, muzzle[2] - z), reach, "nose cap from poll");
      assert.ok(Math.abs((muzzle[2] - z) * drop - (y - muzzle[1]) * ahead) < 1e-9);
      assert.ok(muzzle[2] > z && muzzle[1] < y);
      assert.deepEqual(animal.port("rightForeHumerus", { head: -20 }).at, right);
      const moved = animal.port("muzzle", { head: -20 }).at;
      assert.notDeepEqual(moved, muzzle);
      assertNear(Math.hypot(moved[1] - y, moved[2] - z), reach, "reach after nod");
      assertNear(
        Math.hypot(moved[1] - muzzle[1], moved[2] - muzzle[2]),
        2 * reach * Math.sin(Math.PI / 18),
        "20 degree chord",
      );
    });
  }
});
