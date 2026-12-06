import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createOxArchetype } from "./createOxArchetype";

describe("createOxArchetype", (): void => {
  test("lays symmetric horns and ears and exposes head, horns and hind roping targets", (): void => {
    const ox = createOxArchetype({ mass: 450 });
    const ids: Set<string> = new Set(ox.parts.map((part): string => part.id));
    for (const expected of ["leftHorn", "rightHorn", "leftEar", "rightEar"])
      assert.ok(ids.has(expected), expected);

    const head = ox.affordance("head");
    const horns = ox.affordance("horns");
    const hind = ox.affordance("hind");
    assert.equal(head.kind, "surface");
    assert.equal(horns.kind, "surface");
    assert.equal(hind.kind, "surface");
    // Horns target sits above the poll; hind target sits behind the head and lower than it.
    assert.ok(horns.frame.translation.y > head.frame.translation.y);
    assert.ok(hind.frame.translation.z < head.frame.translation.z);
    assert.ok(hind.frame.translation.y < head.frame.translation.y);
    assert.ok(AutoMovieEngineVector3.distance(horns.frame.translation, hind.frame.translation) > 0.5);
  });
});
