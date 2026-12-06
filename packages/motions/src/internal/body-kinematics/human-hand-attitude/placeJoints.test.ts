import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { placeJoints } from "./placeJoints";

test("places each bone's first record at its index and leaves other bones empty", () => {
  const first = { bone: "leftHand" as const, flexion: 1, abduction: null, twist: null };
  const later = { bone: "leftHand" as const, flexion: 2, abduction: null, twist: null };
  const neck = { bone: "neck" as const, flexion: null, abduction: null, twist: 3 };
  const placed = placeJoints({ skeleton: "s", root: null, joints: [first, neck, later] });
  assert.equal(placed[AutoMovieEngineBoneIndex.leftHand], first);
  assert.equal(placed[AutoMovieEngineBoneIndex.neck], neck);
  assert.equal(placed[AutoMovieEngineBoneIndex.head], undefined);
  assert.equal(placed.filter((j) => j !== undefined).length, 2);
});
