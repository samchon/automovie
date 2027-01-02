import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeWheelchair } from "./AutoMovieArchetypeWheelchair";

test("wheelchair stands on its rear wheels and casters with optional handrims", () => {
  readPart(AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled" }), (chair) => {
    const sites = chair.sites();
    for (const id of [
      "leftArm",
      "leftFootplate",
      "leftGrip",
      "leftRimGrip",
      "rightArm",
      "rightFootplate",
      "rightGrip",
      "rightRimGrip",
      "seat",
    ])
      assert.ok(sites.includes(id), `missing site ${id}`);
    assert.ok(Math.abs(chair.weigh().mass - 14.6) <= 1e-9);
    chair.port("base", {
      leftSpin: 180,
      rightSpin: -90,
      leftCasterSwivel: 45,
      leftCasterSpin: 90,
      rightCasterSwivel: -30,
      rightCasterSpin: 45,
    });
  });
  readPart(AutoMovieArchetypeWheelchair.part({ kind: "transport" }), (transport) => {
    assert.ok(Math.abs(transport.weigh().mass - 12.2) <= 1e-9);
    assert.ok(!transport.sites().includes("leftRimGrip"));
  });
});

test("wheelchair locks rear wheels and moves removable armrests while refusing impossible clearance", () => {
  readPart(AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", wheelLocks: true }), (locked) => {
    locked.port("base", { leftWheelLock: 10, leftSpin: 25 });
    locked.locks({ leftWheelLock: 22.5 }, { leftWheelLock: 22.5, leftSpin: 15 });
  });
  readPart(AutoMovieArchetypeWheelchair.part({ removableArmrests: true }), (chair) => {
    const rest = chair.port("leftArm").at;
    const lifted = chair.port("leftArm", { leftArmRelease: 0.08 }).at;
    assert.ok(Math.abs(lifted[1] - rest[1] - 0.08) <= 1e-6);
    chair.refuses({ leftArmRelease: -0.01 });
  });
  refusePart(AutoMovieArchetypeWheelchair.part({ footDrop: 1.5 }), /clear of the ground|positive/i);
});
