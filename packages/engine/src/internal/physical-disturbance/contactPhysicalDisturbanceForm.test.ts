import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactPhysicalDisturbanceForm } from "./contactPhysicalDisturbanceForm";

describe("contactPhysicalDisturbanceForm", () => {
  test("names a sole's contact by its bone and its world outline", () => {
    const foot: AutoMovieEnginePhysicalDisturbanceForm.Foot = {
      bone: "right-foot",
      side: "right",
      frame: { origin: { x: 0.5, z: 0 }, forward: { x: 1, z: 0 } },
      polygon: [
        { x: 0.1, y: 0 },
        { x: -0.1, y: 0 },
      ],
    };
    assert.deepEqual(contactPhysicalDisturbanceForm(foot), {
      bone: "right-foot",
      points: [
        { x: 0.6, z: 0 },
        { x: 0.4, z: 0 },
      ],
    });
  });
});
