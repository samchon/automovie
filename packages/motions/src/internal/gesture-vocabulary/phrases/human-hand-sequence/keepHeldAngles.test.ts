import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { captureRefusal } from "../../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import type { Angles } from "./Angles";
import type { IBoundContact } from "./IBoundContact";
import { keepHeldAngles } from "./keepHeldAngles";

const contact: IBoundContact = {
  axis: "keys[1].digits[0]",
  digit: { name: "index", goal: "leftIndex", bones: ["leftIndexProximal", "leftIndexIntermediate", "leftIndexDistal"] },
  authored: { type: "contact", digit: "indexTip", target: { type: "root" } },
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  outward: { x: 0, y: 1, z: 0 },
};

function keyed(proximal: number, ring: number = 0): Angles {
  const angles: Angles = [];
  angles[AutoMovieEngineBoneIndex.leftIndexProximal] = { x: proximal, y: 0, z: 0 };
  angles[AutoMovieEngineBoneIndex.leftRingProximal] = { x: ring, y: 0, z: 0 };
  return angles;
}

describe("keepHeldAngles", () => {
  test("accepts a hold whose digit keeps its angles, whatever other digits do", () => {
    keepHeldAngles([contact], keyed(40, 0), keyed(40, 60));
    // An absent angle reads as rest on either side.
    keepHeldAngles([contact], [], keyed(0));
    keepHeldAngles([], keyed(0), keyed(90));
  });

  test("refuses a held digit that moves before releasing, on the contact's axis", () => {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      keepHeldAngles([contact], keyed(40), keyed(41)),
    );
    assert.equal(refusal?.kind, "reach");
    assert.equal(refusal?.axis, "keys[1].digits[0]");
    assert.equal(refusal?.value, "indexTip");
  });
});
