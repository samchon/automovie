import type { IAutoMovieMotionHumanProp, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanObjectPropKind } from "./readHumanObjectPropKind";

/** The identity placement. */
const AT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A prop at the origin with the given facts. */
function prop(facts: Partial<IAutoMovieMotionHumanProp>): IAutoMovieMotionHumanProp {
  return { subject: "p", frame: AT, points: {}, ...facts };
}

describe("readHumanObjectPropKind", () => {
  test("calls a declared fixed prop a fixture, even a sphere", () => {
    assert.equal(
      readHumanObjectPropKind(
        prop({
          fixed: true,
          shapes: [{ kind: "sphere", id: "s", material: "rubber", transform: AT, radius: 0.1 }],
        }),
      ),
      "fixture",
    );
  });

  test("calls a prop of one sphere a ball", () => {
    assert.equal(
      readHumanObjectPropKind(
        prop({ shapes: [{ kind: "sphere", id: "s", material: "rubber", transform: AT, radius: 0.1 }] }),
      ),
      "ball",
    );
  });

  test("calls every other prop portable", () => {
    assert.equal(readHumanObjectPropKind(prop({})), "portable");
    assert.equal(
      readHumanObjectPropKind(
        prop({
          shapes: [
            { kind: "sphere", id: "a", material: "rubber", transform: AT, radius: 0.1 },
            { kind: "sphere", id: "b", material: "rubber", transform: AT, radius: 0.1 },
          ],
        }),
      ),
      "portable",
    );
    assert.equal(
      readHumanObjectPropKind(
        prop({
          shapes: [
            { kind: "box", id: "b", material: "wood", transform: AT, halfExtents: { x: 0.1, y: 0.1, z: 0.1 } },
          ],
        }),
      ),
      "portable",
    );
  });
});
