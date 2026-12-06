import type { IAutoMoviePhysicalShapePairContact } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { exteriorResidual } from "./exteriorResidual";

describe("exteriorResidual", () => {
  test("reports a pair's separation with its bone, subject and part", () => {
    // The residual reads only the contact's distance.
    const contact = { distance: -0.012 } as IAutoMoviePhysicalShapePairContact;
    assert.deepEqual(
      exteriorResidual({
        key: "leftHand:cup",
        segment: 3,
        bone: "leftHand",
        subject: "cup",
        part: "handle",
        contact,
        held: true,
      }),
      { separation: -0.012, bone: "leftHand", subject: "cup", part: "handle" },
    );
  });
});
