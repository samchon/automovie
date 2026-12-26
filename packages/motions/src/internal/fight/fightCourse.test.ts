import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../statement/LEVEL";
import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { sum } from "../statement/sum";
import { STAGE_START } from "../test/staging/STAGE_START";
import { limbsOf } from "../whole-body/limbsOf";
import { BLOWS } from "./BLOWS";
import { fightCourse } from "./fightCourse";

const GROUND = onPart("ground", "top");
const STANCE: fightCourse.IStance = { still: 0.2, loads: 0.25, passes: 0.1, guard: 0.15, length: 0.4, passLift: 0.06, hipsDrop: 0.05 };
const SWING: Omit<fightCourse.IStruck, "drives" | "faces"> = {
  winds: 0.3, push: 0.1, sinks: 0.12, lowers: 0.08, settles: 0.4,
  hopTimes: { hops: 0.1, swapped: 0.15 }, kickTimes: { bears: 0.3, draws: 0.25, lands: 0.35, stands: 0.2, drawLift: 0.3 },
};
type IBlow = Partial<fightCourse.IStruck> & Pick<fightCourse.IStruck, "drives" | "faces">;

/** Builds a fighting course from the left lead stance. */
function courseFor(blow: IBlow | null) {
  return fightCourse({ body: "a", stood: STAGE_START, ground: GROUND, lead: "left", stance: STANCE, blow: blow === null ? null : { ...SWING, ...blow } });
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

  test("each beat of a blow turns from the heading of the beat before to its own, both unwrapped", (): void => {
    const headings = (blow: IBlow) => courseFor(blow).beats.flatMap(({ name, turns }) => {
      if (turns === null) return [];
      assert.ok(typeof turns.count === "object", name);
      return [[name, turns.from, turns.count.from, turns.count.to]];
    });
    assert.deepEqual(headings({ drives: 0.15, faces: [180, -240] }), [
      ["winds", "guard", 0, 180], ["drives", "winds", 180, -240], ["settles", "drives", -240, 0],
    ]);
    const half = sum({ value: -150, factor: 0.5 });
    assert.deepEqual(headings({ drives: 0.15, faces: [-150, -540], draws: -320, kicks: "right" }), [
      ["bears", "guard", 0, half], ["winds", "bears", half, -150], ["drives", "winds", -150, -540], ["draws", "drives", -540, -320],
    ]);
  });

  test("the hips are as low as the stance and the blow state in each beat", (): void => {
    const { leg } = limbsOf("a");
    const depths = (blow: IBlow) => courseFor(blow).beats.flatMap(({ name, root }) => root?.place?.y === undefined ? [] : [[name, root.place.y]]);
    const [guarded, sunk, low] = [STANCE.hipsDrop, SWING.sinks, SWING.lowers].map((value) => leg(sum({ value, factor: -1 })));
    assert.deepEqual(depths({ drives: 0.15, faces: [-5, -14] }), [["guard", guarded], ["winds", sunk], ["drives", low], ["settles", guarded]]);
    assert.deepEqual(depths({ drives: 0.15, faces: [-15, -65], kicks: "right", switches: true }), [
      ["guard", guarded], ["hops", low], ["swapped", low], ["bears", sunk], ["winds", sunk], ["drives", sunk], ["lands", guarded],
    ]);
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
      assert.deepEqual(draws.root.in.by.rotation, { ...LEVEL, turns: [{ axis: "y", degrees: blow.draws }] });
    }
  });
});
