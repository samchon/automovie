import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { carryRootPosition } from "./carryRootPosition";

test("reads an offset hold's position in the root frame", () => {
  assert.deepEqual(
    carryRootPosition({
      side: "left",
      surface: "palm",
      target: {
        type: "offset",
        of: { type: "root" },
        transform: { position: { x: 0.2, y: 1, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }),
    { x: 0.2, y: 1, z: 0.3 },
  );
});

test("places a body-place hold at the root origin", () => {
  assert.deepEqual(
    carryRootPosition({
      side: "right",
      surface: "grip",
      target: { type: "place", name: "hang", side: "right" },
    }),
    { x: 0, y: 0, z: 0 },
  );
});
