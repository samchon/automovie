import { assert, describe, it } from "../../../../../test/src/support/unit";
import { humanArmWristShellRadius } from "./humanArmWristShellRadius";

describe("arm wrist shell radius", () => {
  it("subtracts the distal twist bound from a locked hinge span", () => {
    const radius = humanArmWristShellRadius(
      { x: 0.1, y: 0, z: 0.4 },
      { x: 0.2, y: 0, z: 0 },
      {
        flexion: { x: 0, y: 1, z: 0 },
        twist: { x: 0, y: 0, z: 1 },
      },
      { min: 0, max: 0 },
    );
    assert.ok(Math.abs(radius - 0.1) < 1e-12);
  });

  it("includes a folded minimum between the admitted hinge stops", () => {
    const offset = { x: 0.3, y: 0, z: 0 };
    const radius = humanArmWristShellRadius(
      offset,
      offset,
      {
        flexion: { x: 0, y: 1, z: 0 },
        twist: { x: 1, y: 0, z: 0 },
      },
      { min: 125, max: 220 },
    );
    assert.equal(radius, 0);
  });
});
