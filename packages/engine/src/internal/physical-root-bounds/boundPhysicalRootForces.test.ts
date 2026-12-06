import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { boundPhysicalRootForces } from "./boundPhysicalRootForces";

describe("boundPhysicalRootForces", () => {
  it("bounds a leaving limb by its bearing share, clamped to [0, 1]", () => {
    assert.deepEqual(
      boundPhysicalRootForces({
        force: 800,
        requested: [{ bone: "a", seat: { bearing: 0.25 } }, { bone: "b" }, { bone: "c", seat: { bearing: 2 } }, { bone: "d", seat: { bearing: -1 } }],
        stance: [],
      }),
      [{ bone: "a", force: 200 }, { bone: "b", force: 800 }, { bone: "c", force: 800 }, { bone: "d", force: 0 }],
    );
  });

  it("ramps an entering limb by the lesser of bearing and entry, and leaves a fully seated one unbounded", () => {
    assert.deepEqual(
      boundPhysicalRootForces({
        force: 100,
        requested: [],
        stance: [
          { bone: 1, requested: false, seat: { bearing: 0.5, entry: 0.75 } },
          { bone: 2, requested: false, seat: { bearing: 0.9, entry: 0.1 } },
          { bone: 3, requested: false },
          { bone: 4, requested: false, seat: { entry: 1 } },
          { bone: 5, requested: true, seat: { entry: 0 } },
        ],
      }),
      [{ bone: 1, force: 50 }, { bone: 2, force: 10 }],
    );
  });

  it("lists the leaving limbs before the entering ones", () => {
    const bounds = boundPhysicalRootForces({
      force: 10,
      requested: [{ bone: "left", seat: { bearing: 0.5 } }],
      stance: [{ bone: "right", requested: false, seat: { entry: 0 } }, { bone: "left", requested: true }],
    });
    assert.deepEqual(bounds, [{ bone: "left", force: 5 }, { bone: "right", force: 0 }]);
  });
});
