import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelchair } from "./AutoMovieArchetypeWheelchair";

test("the push grips follow the seat drop and the recline of the back", () => {
  const chair = {
    seatHeight: 0.5, seatDepth: 0.4, height: 1, gripDiameter: 0.04, gripLength: 0.12,
    seatWidth: 0.42, frameTube: 0.02,
  };
  readPart(AutoMovieArchetypeWheelchair.part({ ...chair, seatTilt: 0, backAngle: 0 }), (part) =>
    part.stands("leftGrip", [0.2, 0.98, -0.06]));
  // A 1 in 10 fall leaves 0.52 m of rise to the handles. The canes recede 1 in 5.
  readPart(AutoMovieArchetypeWheelchair.part({
    ...chair, seatTilt: Math.atan(0.1) * 180 / Math.PI, backAngle: Math.atan(0.2) * 180 / Math.PI,
  }), (part) => {
    part.stands("leftGrip", [0.2, 0.98, -0.164]);
    part.stands("rightGrip", [-0.2, 0.98, -0.164]);
  });
});

test("stands a self-propelled wheelchair on its rear wheels and casters with handrims", (): void =>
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
    // Both rear wheels spin endlessly and independent casters swivel and roll.
    chair.port("base", {
      leftSpin: 180,
      rightSpin: -90,
      leftCasterSwivel: 45,
      leftCasterSpin: 90,
      rightCasterSwivel: -30,
      rightCasterSpin: 45,
    });
  }));

test("omits handrims on a transport wheelchair and locks rear wheels without losing spin", (): void => {
  readPart(AutoMovieArchetypeWheelchair.part({ kind: "transport" }), (transport) => {
    assert.ok(Math.abs(transport.weigh().mass - 12.2) <= 1e-9);
    assert.ok(!transport.sites().includes("leftRimGrip"));
    assert.ok(!transport.sites().includes("rightRimGrip"));
  });
  readPart(AutoMovieArchetypeWheelchair.part({ kind: "selfPropelled", wheelLocks: true }), (locked) => {
    assert.ok(locked.sites().includes("leftWheelLockGrip"));
    assert.ok(locked.sites().includes("rightWheelLockGrip"));
    // Free below half travel; locked once engaged.
    locked.port("base", { leftWheelLock: 10, leftSpin: 25 });
    locked.locks({ leftWheelLock: 30 }, { leftWheelLock: 30, leftSpin: 15 });
    // Locking left wheel leaves right wheel free to roll.
    locked.port("base", { leftWheelLock: 30, rightSpin: 45 });
  });
});

test("slides removable armrests out of their sockets and refuses impossible footplate clearance", (): void => {
  readPart(AutoMovieArchetypeWheelchair.part({ removableArmrests: true }), (chair) => {
    const rest = chair.port("leftArm").at;
    const lifted = chair.port("leftArm", { leftArmRelease: 0.08 }).at;
    assert.ok(Math.abs(lifted[1] - rest[1] - 0.08) <= 1e-6);
    chair.refuses({ leftArmRelease: -0.01 });
  });
  readPart(AutoMovieArchetypeWheelchair.part({ swingAwayFootplates: true }), (chair) => {
    const leftRest = chair.port("leftFootplate").at;
    const rightRest = chair.port("rightFootplate").at;
    const leftOut = chair.port("leftFootplate", { footplateHingeLeft: 90 }).at;
    const rightOut = chair.port("rightFootplate", { footplateHingeRight: 90 }).at;
    assert.ok(leftOut[0] > leftRest[0] + 0.1, "left footplate swings outward toward +X");
    assert.ok(rightOut[0] < rightRest[0] - 0.1, "right footplate swings outward toward -X");
    chair.refuses({ footplateHingeLeft: -1 }, { footplateHingeRight: 91 });
  });
  refusePart(AutoMovieArchetypeWheelchair.part({ footDrop: 1.5 }), /clear of the ground|positive/i);
});

test("preserves physical mass, extent and contacts across low and high detail on a wheelchair", (): void => {
  const part = AutoMovieArchetypeWheelchair.part({
    drawings: {
      "body-seat": { type: "bevel", width: 0.41, height: 0.03, depth: 0.42, inset: 0.008 },
    },
  });
  const read = (detail: "low" | "high") => {
    let result: unknown;
    readPart(AutoMovieArchetypePart.use(part, { detail }), (chair) => {
      result = [chair.weigh(), chair.port("seat"), chair.port("leftGrip"), chair.sites()];
    });
    return result;
  };
  assert.deepEqual(read("high"), read("low"));
});
