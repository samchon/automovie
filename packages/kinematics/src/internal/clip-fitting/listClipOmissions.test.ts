import type { IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listClipOmissions } from "./listClipOmissions";

test("the omission report measures the unassigned part of a cubic excursion", () => {
  const wave: IAutoMovieTrack = {
    channel: { kind: "node", node: "face", path: "weights" },
    interpolation: "cubicspline", times: [0, 4],
    values: [0, 0, 0, 0, 3, 4, -3, -4, 0, 0, 0, 0],
  };
  for (const components of [[0], [0, 1]]) {
    const channels = components.map((component) => ({
      node: "face", path: "weights" as const, component, to: String(component), factor: 1, offset: 0, error: 0,
    }));
    const omitted = listClipOmissions({
      clip: { tracks: [wave] },
      map: { carrier: "root", slides: [], contacts: [], channels },
    }, []);
    assert.deepEqual(omitted, components.length === 2 ? [] : [
      { node: "face", path: "weights", reason: "unmapped", most: 4 },
    ]);
  }
});
