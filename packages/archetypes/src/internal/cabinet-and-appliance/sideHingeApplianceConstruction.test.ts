import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { sideHingeApplianceConstruction } from "./sideHingeApplianceConstruction";

describe("sideHingeApplianceConstruction", (): void => {
  test("turns a door about +Y from a hinge on its -X side, its leaf along +X", (): void => {
    const at: IAutoMovieVector3 = { x: -0.3, y: 0.9, z: 0.35 };
    const hinge = sideHingeApplianceConstruction(at, 1);
    near(hinge.translation, at);
    near(AutoMovieArchetypeFrame.axis(hinge, "y"), { x: 0, y: 1, z: 0 });
    near(AutoMovieArchetypeFrame.axis(hinge, "x"), { x: -1, y: 0, z: 0 });
  });

  test("mirrors the axes for a hinge on the +X side, so both doors open outward", (): void => {
    const hinge = sideHingeApplianceConstruction({ x: 0.3, y: 0.9, z: 0.35 }, -1);
    near(AutoMovieArchetypeFrame.axis(hinge, "y"), { x: 0, y: -1, z: 0 });
    near(AutoMovieArchetypeFrame.axis(hinge, "x"), { x: 1, y: 0, z: 0 });
    // Both frames keep the hinge axis' third direction on the front, +Z.
    near(AutoMovieArchetypeFrame.axis(hinge, "z"), AutoMovieArchetypeFrame.axis(sideHingeApplianceConstruction({ x: 0, y: 0, z: 0 }, 1), "z"));
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
