import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { captureRefusal } from "../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { duckPrepareBowed } from "./duckPrepareBowed";
import { duckPrepareDepth } from "./duckPrepareDepth";
import { prepareClearance } from "./prepareClearance";

const lintel = (height: number): IAutoMovieRigidTransform => ({
  position: { x: 0, y: height, z: 0 },
  rotation: { x: 1, y: 0, z: 0, w: 0 },
});

describe("duckPrepareDepth", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const margin: number = 0.05;
  const depth = duckPrepareDepth(body, { posture: standing, margin });
  const clearance = prepareClearance(body);
  const bowed = duckPrepareBowed(standing);
  const crown: number = 3 - clearance(standing)(lintel(3));
  const folded: number = 3 - clearance(bowed(1))(lintel(3));

  test("needs no duck under an edge that clears the standing head by the margin", () => {
    assert.deepEqual(depth(lintel(crown + margin)), { share: 0, drop: 0 });
    assert.deepEqual(depth(lintel(crown + 1)), { share: 0, drop: 0 });
  });

  test("bows only as far as the margin needs when the bow alone passes", () => {
    const edge: IAutoMovieRigidTransform = lintel((crown + folded) / 2 + margin);
    const duck = depth(edge);
    assert.equal(duck.drop, 0);
    assert.ok(0 < duck.share && duck.share < 1);
    // The bow keeps the margin, and a bow shallower by more than the crown's
    // contact tolerance would not.
    assert.ok(clearance(bowed(duck.share))(edge) >= margin);
    assert.ok(clearance(bowed(Math.max(0, duck.share - 0.05)))(edge) < margin);
  });

  test("drops the hips by what the full bow leaves the margin short", () => {
    const duck = depth(lintel(folded + margin - 0.1));
    assert.equal(duck.share, 1);
    assert.ok(nclose(duck.drop, 0.1, 1e-9));
  });

  test("refuses an edge below the deepest duck and admits it raised to the feasible height", () => {
    const refused = captureRefusal(AutoMovieMotionHumanRefusal, () => depth(lintel(0.3)));
    assert.equal(refused?.kind, "reach");
    assert.equal(refused?.axis, "edge");
    assert.equal(refused?.value, 0.3);
    const feasible = refused?.feasible;
    assert.ok(feasible !== undefined && feasible.kind === "range");
    const lowest: number = (feasible as { minimum: number }).minimum;
    assert.ok(lowest > 0.3);
    assert.equal(captureRefusal(AutoMovieMotionHumanRefusal, () => depth(lintel(lowest + 1e-9))), null);
  });
});
