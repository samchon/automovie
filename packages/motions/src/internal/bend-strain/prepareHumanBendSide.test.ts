import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBendSearchCandidate } from "../bend-search/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../bend-search/IHumanBendSearchScore";
import { prepareHumanBendSide } from "./prepareHumanBendSide";

describe("prepareHumanBendSide", () => {
  // The swivel axis is +Z from the origin; the hint points to +Y across it.
  const shoulder: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const wrist: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const rank = prepareHumanBendSide(shoulder, wrist, { x: 0, y: 0.3, z: 0.5 });

  test("adds one minus the cosine to the hint plane onto the strain", () => {
    const above: IHumanBendSearchScore = rank(candidate({ x: 0, y: 0.2, z: 0.4 }));
    assert.equal(above.overshoot, 0.25);
    assert.ok(nclose(above.deviation, 0.5, 1e-12));
    // A half-degree swivel costs 1 - cos(0.5°) beyond the strain.
    const half: number = Math.PI / 360;
    const turned: IHumanBendSearchScore = rank(
      candidate({ x: 0.2 * Math.sin(half), y: 0.2 * Math.cos(half), z: 0.4 }),
    );
    assert.equal(turned.overshoot, 0.25);
    assert.ok(nclose(turned.deviation, 1.5 - Math.cos(half), 1e-12));
  });

  test("scores an elbow outside the side band as an overshoot", () => {
    // A quarter turn away: side 1 gives 1e9 · (1 + 1).
    const aside: IHumanBendSearchScore = rank(candidate({ x: 0.2, y: 0, z: 0.4 }));
    assert.ok(nclose(aside.overshoot, 2e9, 1e-3));
    assert.equal(aside.deviation, 0);
  });

  test("ranks by strain alone when the elbow or the hint lies on the axis", () => {
    const on: IHumanBendSearchScore = rank(candidate({ x: 0, y: 0, z: 0.4 }));
    assert.deepEqual([on.overshoot, on.deviation], [0.25, 0.5]);
    const axial = prepareHumanBendSide(shoulder, wrist, { x: 0, y: 0, z: 0.7 });
    assert.equal(axial(candidate({ x: 0.2, y: 0, z: 0.4 })).deviation, 0.5);
  });

  test("reads the fixed geometry once and only the elbow per candidate", () => {
    let reads: number = 0;
    const counted = (point: IAutoMovieVector3): IAutoMovieVector3 => ({
      get x(): number {
        ++reads;
        return point.x;
      },
      y: point.y,
      z: point.z,
    });
    const prepared = prepareHumanBendSide(
      counted(shoulder),
      counted(wrist),
      counted({ x: 0, y: 0.3, z: 0.5 }),
    );
    const fixed: number = reads;
    assert.ok(fixed > 0);
    for (const y of [0.2, -0.1, 0.2, 0.05]) prepared(candidate({ x: 0, y, z: 0.4 }));
    // Reading a candidate subtracts the captured shoulder once more per elbow.
    const perCandidate: number = (reads - fixed) / 4;
    assert.equal(perCandidate, 1);
  });
});

/** An elbow candidate with overshoot and floor 0.25 and strain 0.5. */
function candidate(elbow: IAutoMovieVector3): IHumanBendSearchCandidate {
  return {
    elbow,
    angles: { flexion: 0, abduction: 0, twist: 0 },
    forearm: { x: 0, y: 0, z: 0, w: 1 },
    overshoot: 0.25,
    floor: 0.25,
    positive: (): boolean => true,
    strain: 0.5,
  };
}
