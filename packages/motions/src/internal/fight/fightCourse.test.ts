import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { turnedBy } from "../statement/turnedBy";
import { STAGE_START } from "../test/staging/STAGE_START";
import { BLOWS } from "./BLOWS";
import { fightCourse } from "./fightCourse";

const GROUND = onPart("ground", "top");

/** Builds a fighting course from the left lead stance. */
function courseFor(blow: fightCourse.IStruck | null) {
  return fightCourse({ body: "a", stood: STAGE_START, ground: GROUND, lead: "left", blow });
}

describe("Fighting course", (): void => {
  test("places centre of mass over the supporting foot on stance load and kick beats", (): void => {
    const guard = courseFor(null);
    const loads = guard.beats.find(({ name }) => name === "loads");
    assert.ok(loads !== undefined);
    assert.deepEqual(loads.named[0]?.frame, { type: "mass", bodies: ["a"] });
    assert.deepEqual(loads.named[0]?.in, facing(onPart("a", "rightSole")));
    assert.deepEqual(loads.named[0]?.place, { x: 0, z: 0 });

    const kick = courseFor({ drives: BLOWS.sideKick.drives, faces: BLOWS.sideKick.faces, draws: BLOWS.sideKick.draws, kicks: "left" });
    for (const beatName of ["bears", "winds", "drives", "draws"] as const) {
      const beat = kick.beats.find(({ name }) => name === beatName);
      assert.ok(beat !== undefined, `missing ${beatName}`);
      assert.deepEqual(beat.named[0]?.frame, { type: "mass", bodies: ["a"] });
    }
  });

  test("guards exact +/-180 degree deltas and preserves whole turns beyond half a circle", (): void => {
    for (const halfTurn of [180, -180] as const) {
      const course = courseFor({ drives: 0.15, faces: [halfTurn, halfTurn] });
      for (const beatName of ["winds", "drives", "settles"] as const) {
        const beat = course.beats.find(({ name }) => name === beatName);
        assert.ok(beat !== undefined, `missing ${beatName}`);
        assert.equal(beat.turns, null, `${beatName} should not add a whole turn at ${halfTurn}`);
      }
    }

    const negative = courseFor({ drives: 0.15, faces: [0, -240] });
    assert.equal(negative.beats.find(({ name }) => name === "drives")?.turns?.count, -1);
    assert.equal(negative.beats.find(({ name }) => name === "settles")?.turns?.count, 1);

    const exactOneAndHalf = courseFor({ drives: 0.15, faces: [0, 540] });
    assert.equal(exactOneAndHalf.beats.find(({ name }) => name === "drives")?.turns?.count, 1);

    const pastOneAndHalf = courseFor({ drives: 0.15, faces: [0, 541] });
    assert.equal(pastOneAndHalf.beats.find(({ name }) => name === "drives")?.turns?.count, 2);
  });

  test("uses explicit draw angles from BLOWS on kicking blows", (): void => {
    for (const [name, blow] of Object.entries(BLOWS)) {
      if ("kicks" in blow && blow.kicks) {
        assert.equal(typeof blow.draws, "number", `${name} must declare explicit draws`);
      }
    }

    for (const key of ["backKick", "spinningHookKick", "armada"] as const) {
      const blow = BLOWS[key];
      const course = courseFor({ drives: blow.drives, faces: blow.faces, draws: blow.draws, kicks: "right" });
      const draws = course.beats.find(({ name }) => name === "draws");
      assert.ok(draws?.root !== null && draws?.root !== undefined);
      assert.ok(draws.root.in.type === "offset");
      assert.deepEqual(draws.root.in.by.rotation, turnedBy("y", blow.draws));
    }
  });
});
