import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEnsemble,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { half } from "./half";
import { prepareCrowdPlacement } from "./prepareCrowdPlacement";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

function member(
  body: IAutoMovieMotionHumanBody,
  index: number,
  subject: string,
  x: number,
  z: number,
): IAutoMovieMotionHumanEnsemble.IMember {
  return {
    index,
    subject,
    role: null,
    body,
    pool: 0,
    place: { at: { x, y: 0, z }, yaw: 0 },
    slot: null,
    detail: "full",
    attributes: {},
    proficiency: { type: "level", level: "trained" },
    prop: (name: string): string => `${subject}.${name}`,
  };
}

describe("prepareCrowdPlacement", () => {
  test("computes the group centroid and minimal enclosing disc radius across non-overlapping members", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const m0 = member(body, 0, "alice", 0, 0);
    const m1 = member(body, 1, "bob", 2, 0);
    const r: number = half(m0);

    const placed = prepareCrowdPlacement([m0, m1]);
    assert.ok(vclose(placed.at, { x: 1, y: 0, z: 0 }, 1e-12));
    // Each member is 1 m from the centroid, plus shoulder disc radius r.
    assert.ok(nclose(placed.radius, 1 + r, 1e-12));
  });

  test("refuses members whose opening marks overlap beyond refinement tolerance", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const m0 = member(body, 0, "alice", 0, 0);
    const m1 = member(body, 1, "bob", 0.1, 0);
    assert.throws(
      () => prepareCrowdPlacement([m0, m1]),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.performer === "bob" &&
        error.axis === "crowd" &&
        error.value === "alice",
    );
  });
});
