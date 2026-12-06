import type { IQuadrupedBodyProfileProps } from "./IQuadrupedBodyProfileProps";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";

/** The lateral inset of a track built at a construction inset. */
function inset(track: AutoMovieArchetypeQuadrupedBody.ITrack): number {
  assert.ok("inset" in track, "a track at a construction inset");
  return track.inset;
}

/**
 * A 2 m reference whose girth π m is a 0.5 m circular barrel radius.
 */
function props(
  overrides: Partial<IQuadrupedBodyProfileProps> = {},
): IQuadrupedBodyProfileProps {
  return {
    measures: {
      withers: 2,
      girth: Math.PI,
      body: 2,
      neck: 1,
      neckRadius: 0.2,
      head: 0.6,
      headDiameter: 0.2,
      tail: 1,
    },
    fore: [0.5, 0.5, 0.25, 0.25],
    hind: [0.75, 0.5, 0.5, 0.25],
    construction: {
      withersRadius: 0.25,
      pelvisRun: 0.25,
      neckRootDrop: 0.125,
      neckPitch: 30,
      headPitch: 0,
      tailPitch: 90,
      tailRadius: 0.5,
      tailDock: 0.5,
      inset: 0.5,
      forePitch: [-20, 10, 0, 5],
      hindPitch: [30, -30, 0, 5],
      barRadii: [0.25, 0.125, 0.0625, 0.03125],
    },
    colors: { coat: "#000000", tail: "#ffffff" },
    ...overrides,
  };
}

describe("buildQuadrupedBodyProfile", (): void => {
  test("normalizes every length by the reference withers height", (): void => {
    const body = buildQuadrupedBodyProfile(props());
    assert.deepEqual(body.lengths, {
      fore: [0.25, 0.25, 0.125, 0.125],
      hind: [0.375, 0.25, 0.25, 0.125],
      // (body (1 - pelvisRun) - girth / 2π) / withers = (1.5 - 0.5) / 2.
      trunk: 0.5,
    });
    assert.equal(body.buttock, 1);
    assert.equal(body.back, 0.75);
    assert.equal(body.withers, 0.25);
    assert.deepEqual(body.neck, { root: 0.125, radius: 0.1 });
    assert.equal(body.head.radius, 0.05);
    assert.equal(body.head.mouth, 0);
    assert.equal(body.section, 1);
    assert.deepEqual(body.bones, {
      upperLimb: 0.25,
      lowerLimb: 0.125,
      cannon: 0.0625,
      pastern: 0.03125,
    });
  });

  test("projects the pitched neck, head control and tail by sine and cosine", (): void => {
    const body = buildQuadrupedBodyProfile(props());
    // A 1 m neck at 30° rises 0.5 m and reaches √3/2 m ahead, both over 2 m.
    assert.ok(Math.abs(body.head.poll.rise - (0.25 - 0.125)) < 1e-15);
    assert.ok(Math.abs(body.head.poll.ahead - Math.sqrt(3) / 4) < 1e-15);
    // The level head control is its length less its diameter, 0.4 m.
    assert.equal(body.head.nose.drop, 0);
    assert.ok(Math.abs(body.head.nose.ahead - 0.2) < 1e-15);
    // A tail hung straight down drops its whole 1 m and reaches nowhere back.
    assert.ok(Math.abs(body.tail.drop - 0.5) < 1e-15);
    assert.ok(Math.abs(body.tail.back) < 1e-16);
    assert.equal(body.tail.radius, 0.5);
    assert.equal(body.tail.dock, 0.5);
  });

  test("scales only the lateral inset by the instance height", (): void => {
    // inset = barrel / withers × construction inset × height.
    assert.equal(inset(buildQuadrupedBodyProfile(props()).track), 0.25);
    assert.equal(
      inset(buildQuadrupedBodyProfile(props({ withersHeight: 4 })).track),
      0.5,
    );
    assert.deepEqual(
      buildQuadrupedBodyProfile(props({ withersHeight: 4 })).lengths,
      buildQuadrupedBodyProfile(props()).lengths,
    );
  });

  test("returns fresh stance and color copies", (): void => {
    const source = props();
    const body = buildQuadrupedBodyProfile(source);
    assert.deepEqual(body.stance, {
      fore: [-20, 10, 0, 5],
      hind: [30, -30, 0, 5],
    });
    assert.notEqual(body.stance.fore, source.construction.forePitch);
    assert.deepEqual(body.colors, source.colors);
    assert.notEqual(body.colors, source.colors);
  });

  test("refuses nonpositive dimensions and impossible construction", (): void => {
    const base = props();
    for (const bad of [
      props({ withersHeight: 0 }),
      props({ fore: [0.5, -0.5, 0.25, 0.25] }),
      props({ measures: { ...base.measures, head: 0.2 } }),
      props({ construction: { ...base.construction, withersRadius: 1 } }),
      props({ construction: { ...base.construction, neckRootDrop: 0.75 } }),
      props({ construction: { ...base.construction, inset: 1 } }),
      props({ construction: { ...base.construction, tailDock: 1.5 } }),
      // A pelvis run of 0.9 leaves 0.2 m of body, shorter than the 0.5 m barrel.
      props({ construction: { ...base.construction, pelvisRun: 0.9 } }),
    ])
      assert.throws((): unknown => buildQuadrupedBodyProfile(bad), RangeError);
  });
});
