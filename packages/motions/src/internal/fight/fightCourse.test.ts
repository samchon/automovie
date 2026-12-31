import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { facing } from "../statement/facing";
import { onPart } from "../statement/onPart";
import { sum } from "../statement/sum";
import { STAGE_START } from "../test/staging/STAGE_START";
import { limbsOf } from "../whole-body/limbsOf";
import { fightCourse } from "./fightCourse";

const GROUND = onPart("ground", "top");
const STANCE: fightCourse.IStance = { still: 0.2, loads: 0.25, passes: 0.1, guard: 0.15, length: 0.4, passLift: 0.06, hipsDrop: 0.05 };
const SWING: Omit<fightCourse.IStruck, "drives" | "faces"> = {
  winds: 0.3, push: 0.1, sinks: 0.12, lowers: 0.08, settles: 0.4, kicks: null,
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

    const kick = courseFor({ drives: 0.18, faces: [-65, -85], kicks: { foot: "left", bears: -30, draws: null } });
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
    const kicks = { foot: "right", bears: -40, draws: -320 } as const;
    assert.deepEqual(headings({ drives: 0.15, faces: [-150, -540], kicks }), [
      ["bears", "guard", 0, -40], ["winds", "bears", -40, -150], ["drives", "winds", -150, -540], ["draws", "drives", -540, -320],
    ]);
    // Without a stated heading the hips are open while the foot is drawn back.
    assert.deepEqual(headings({ drives: 0.15, faces: [-150, -540], kicks: { ...kicks, draws: null } }).map(([name]) => name), ["bears", "winds", "drives"]);
  });

  test("the hips are as low as the stance and the blow state in each beat", (): void => {
    const { leg } = limbsOf("a");
    const depths = (blow: IBlow) => courseFor(blow).beats.flatMap(({ name, root }) => root?.place?.y === undefined ? [] : [[name, root.place.y]]);
    const [guarded, sunk, low] = [STANCE.hipsDrop, SWING.sinks, SWING.lowers].map((value) => leg(sum({ value, factor: -1 })));
    assert.deepEqual(depths({ drives: 0.15, faces: [-5, -14] }), [["guard", guarded], ["winds", sunk], ["drives", low], ["settles", guarded]]);
    assert.deepEqual(depths({ drives: 0.15, faces: [-15, -65], kicks: { foot: "right", bears: -7.5, draws: null }, switches: true }), [
      ["guard", guarded], ["hops", low], ["swapped", low], ["bears", sunk], ["winds", sunk], ["drives", sunk], ["lands", guarded],
    ]);
  });
});
