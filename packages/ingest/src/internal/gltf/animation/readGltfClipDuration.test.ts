import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readGltfClipDuration } from "./readGltfClipDuration";

test("reads the latest terminal time from uneven channel clocks in either order", () => {
  const tracks = [{ times: [0, 1] }, { times: [0.5, 2, 3] }, { times: [2] }];

  assert.equal(readGltfClipDuration(tracks), 3);
  assert.equal(readGltfClipDuration([tracks[2]!, tracks[0]!, tracks[1]!]), 3);
  assert.deepEqual(tracks.map(({ times }) => times), [[0, 1], [0.5, 2, 3], [2]]);
  assert.equal(readGltfClipDuration([]), 0);
});
