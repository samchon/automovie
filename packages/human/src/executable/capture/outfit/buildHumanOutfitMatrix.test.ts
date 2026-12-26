import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import { HUMAN_CAPTURE_SURVEYS } from "../HUMAN_CAPTURE_SURVEYS";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { buildHumanOutfitMatrix } from "./buildHumanOutfitMatrix";

test("withholds the outfit survey when the wearer cannot supply the cut", () => {
  const figure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
  const shots = listHumanCaptureShots(HUMAN_CAPTURE_SURVEYS.outfit.list({
    prepared: figure.prepared,
    pose: prepareHumanCapturePoses(figure.prepared, figure.touch),
  }));
  try {
    assert.throws(() => buildHumanOutfitMatrix(
      figure, shots, { sex: "female", stature: 1650 }, "shirt", HUMAN_TEST_PEOPLE.averageWoman.params.head.circumference,
    ), /wearer|girths/u);
    assert.equal(figure.root.visible, false);
  } finally {
    figure.dispose();
  }
});
