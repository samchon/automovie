import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";

describe("outlinePhysicalDisturbanceForm", () => {
  test("places a sole's outline in the world through its frame", () => {
    // Forward along +z: the sole's x runs along +z and its y along +x.
    const foot: AutoMovieEnginePhysicalDisturbanceForm.Foot = {
      bone: "left",
      side: "left",
      frame: { origin: { x: 1, z: 2 }, forward: { x: 0, z: 1 } },
      polygon: [
        { x: 0.1, y: 0 },
        { x: 0, y: 0.05 },
      ],
    };
    assert.deepEqual(outlinePhysicalDisturbanceForm(foot), [
      { x: 1, z: 2.1 },
      { x: 1.05, z: 2 },
    ]);
  });

  test("outlines no points for an empty sole", () => {
    assert.deepEqual(
      outlinePhysicalDisturbanceForm({
        bone: "left",
        side: "left",
        frame: { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } },
        polygon: [],
      }),
      [],
    );
  });
});
