import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";
import { ofQuadrupedCarriage } from "../quadruped-placement/ofQuadrupedCarriage";
import { planQuadrupedRestArchetype } from "./planQuadrupedRestArchetype";
import { speciesQuadrupedArchetype } from "./speciesQuadrupedArchetype";

describe("planQuadrupedRestArchetype", (): void => {
  const dog = AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, cohort: "pet", tempo: 0 });
  const carriers = ofQuadrupedCarriage(dog, speciesQuadrupedArchetype(dog));
  const params: AutoMovieArchetypeQuadrupedRestPlan.IParams = {
    ...carriers,
    floorY: 0,
    loweringSeconds: 2,
    restingSeconds: 1,
    risingSeconds: 2,
    restPitch: 0,
    tailDirection: -90,
    windows: {
      body: { startShare: 0, endShare: 1 },
      fore: { startShare: 0, endShare: 1 },
      hind: { startShare: 0, endShare: 1 },
    },
    folded: {
      fore: { thirdDegrees: -120, fourthDegrees: -50 },
      hind: { thirdDegrees: -95, fourthDegrees: 80 },
    },
  };

  test("lowers, rests and rises over the stated seconds", (): void => {
    const clip = planQuadrupedRestArchetype(dog, params);
    assert.equal(clip.duration, 5);
    assert.deepEqual(clip.events, { bellyOn: 2, riseStart: 3, bellyOff: 3, standing: 5 });
  });

  test("times the belly's contact by the body's window", (): void => {
    const clip = planQuadrupedRestArchetype(dog, {
      ...params,
      windows: { ...params.windows, body: { startShare: 0.25, endShare: 0.75 } },
    });
    // The belly lands once the body's lowering passes its window's start: 2 × (1 − 0.25).
    assert.equal(clip.events.bellyOn, 1.5);
    assert.equal(clip.events.bellyOff, 3.5);
    // The limbs' full windows still finish at the clip's end.
    assert.equal(clip.events.standing, 5);
  });

  test("names each phase, rests on the belly and keeps every part on or above the floor", (): void => {
    const clip = planQuadrupedRestArchetype(dog, params);
    assert.equal(clip.sample(0.5).phase, "lowering");
    const rest = clip.sample(2.5);
    assert.equal(rest.phase, "resting");
    assert.equal(rest.kind, "sternal");
    assert.equal(rest.bellySupported, true);
    assert.equal(clip.sample(4).phase, "rising");
    assert.equal(clip.sample(5).phase, "standing");
    for (const t of [0, 1, 2.5, 4, 5]) {
      const sample = clip.sample(t);
      assert.ok(sample.floorClearance >= -1e-9, `t = ${t}`);
      for (const foot of sample.feet.values()) assert.ok(foot.y >= 0, `t = ${t}`);
    }
  });

  test("stands at the source's height at both ends and lowest while resting", (): void => {
    const clip = planQuadrupedRestArchetype(dog, params);
    const start: number = clip.sample(0).root.translation.y;
    const rest: number = clip.sample(2.5).root.translation.y;
    const end: number = clip.sample(5).root.translation.y;
    assert.ok(Math.abs(start - end) <= 1e-12);
    assert.ok(rest < start);
  });

  test("refuses times, pitches, tail directions and windows out of range", (): void => {
    assert.throws((): unknown => planQuadrupedRestArchetype(dog, { ...params, loweringSeconds: 0 }), RangeError);
    assert.throws((): unknown => planQuadrupedRestArchetype(dog, { ...params, risingSeconds: -1 }), RangeError);
    assert.throws((): unknown => planQuadrupedRestArchetype(dog, { ...params, restingSeconds: -1 }), RangeError);
    assert.throws((): unknown => planQuadrupedRestArchetype(dog, { ...params, restPitch: 90 }), RangeError);
    assert.throws((): unknown => planQuadrupedRestArchetype(dog, { ...params, tailDirection: 181 }), RangeError);
    assert.throws(
      (): unknown => planQuadrupedRestArchetype(dog, { ...params, windows: { ...params.windows, fore: { startShare: 0.6, endShare: 0.6 } } }),
      RangeError,
    );
    const clip = planQuadrupedRestArchetype(dog, params);
    assert.throws((): unknown => clip.sample(-0.1), RangeError);
    assert.throws((): unknown => clip.sample(5.1), RangeError);
  });
});
