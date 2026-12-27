import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFace } from "../profile-loft/face/IHumanFace";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";
import { registerHumanSkinFace } from "./registerHumanSkinFace";

test("the lining follows lip height from the midline to both corners in millimetres", () => {
  const landmarks: IHumanFace["landmarks"] = {
    nasion: [0, 170, 90], pronasale: [0, 130, 110], subnasale: [0, 120, 97],
    labraleSuperius: [0, 108, 99], stomion: [0, 100, 95], labraleInferius: [0, 91, 97],
    sublabiale: [0, 82, 91], pogonion: [0, 67, 92], menton: [0, 57, 84],
    cervical: [0, 60, 42], endocanthion: [17, 164, 80], exocanthion: [47, 166, 74],
    cheilion: [25, 96, 84], tragion: [70, 155, -18], gonion: [50, 80, 2], vertex: [0, 280, 2],
  };
  const lips = {
    height: landmarks.stomion[1],
    middle(s: number): number {
      return this.height - 4 * s * s;
    },
    contact(): never {
      throw new Error("The depth of contact is not its height");
    },
  };
  const { mouth } = registerHumanSkinFace(
    {
      landmarks,
      right: { endocanthion: [-17, 164, 80], exocanthion: [-47, 166, 74] },
      vermilion: {
        upper: [[-25, 96, 84], landmarks.labraleSuperius, landmarks.cheilion],
        lower: [[-25, 96, 84], landmarks.labraleInferius, landmarks.cheilion],
      },
      mouth: lips,
    },
    { jaw: [0, 145, 0], leftEye: [32, 165, 72], rightEye: [-32, 165, 72] },
    "female",
    1e-4,
  );
  assert.deepEqual(mouth.contact, [100, 99.9375, 99.75, 99.4375, 99, 98.4375, 97.75, 96.9375, 96]);
  const bind = prepareHumanMouthLiningBinding(mouth);
  assert.equal(bind([200, 98, 0]).share, 1);
  for (const z of [-25, 25]) {
    assert.equal(bind([200, 98, z]).share, 0);
    assert.equal(bind([200, 95, z]).share, 1);
  }
});
