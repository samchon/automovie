import type { IAutoMovieInspectionPick } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { isCapturePick } from "./isCapturePick";

const PICK: IAutoMovieInspectionPick = {
  point: { u: 0.25, v: 0.5 },
  hits: [
    {
      path: "forest/slot/41/part/trunk",
      opaque: true,
      depth: 5,
      point: { x: 0, y: 1, z: -5 },
      surface: { path: "forest/slot/41/part/trunk", topology: `sha256:${"a".repeat(64)}`, corner: 0, barycentric: [1, 0, 0] },
      attributes: [
        { id: "instance", label: "instance", value: 41 },
        { id: "gap", label: "gap", value: 0.002, unit: "m", resolution: 0.0001 },
      ],
    },
  ],
  skipped: [],
  failures: [{ describer: "leaves", path: "forest/slot/41/part/trunk", message: "no map" }],
};

test("admits whatever attributes a hit carries and refuses a malformed one", (): void => {
  assert.ok(isCapturePick(PICK));
  assert.ok(isCapturePick({ ...PICK, failures: undefined }));
  const [hit] = PICK.hits;
  assert.equal(isCapturePick({ ...PICK, hits: [{
    ...hit, surface: { ...hit!.surface, topology: "sha256:trunk" },
  }] }), false);
  for (const attributes of [
    undefined,
    [{ id: "gap", label: "gap", value: null }],
    [{ id: "gap", value: 1 }],
    [{ id: "gap", label: "gap", value: 1, unit: 3 }],
  ])
    assert.equal(isCapturePick({ ...PICK, hits: [{ ...hit, attributes }] }), false);
  assert.equal(isCapturePick({ ...PICK, failures: [{ describer: "leaves" }] }), false);
});
