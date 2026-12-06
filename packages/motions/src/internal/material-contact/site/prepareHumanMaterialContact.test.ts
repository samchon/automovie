import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { prepareHumanMaterialContact } from "./prepareHumanMaterialContact";

describe("prepareHumanMaterialContact", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const bench: IAutoMovieMotionHumanProp = {
    subject: "bench",
    frame: { position: { x: 1, y: 0.45, z: -0.5 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "seat",
        kind: "surface",
        width: 1.2,
        depth: 0.4,
        frame: {
          translation: { x: 0, y: 0.05, z: 0 },
          rotation: identity,
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      },
    ],
  };

  test("composes world prop frames with a surface affordance's perimeter and returns undefined for unknown sites", () => {
    const reader = {
      prop: bench,
      frame: (t: number) => ({
        position: { x: 1 + t, y: 0.45, z: -0.5 },
        rotation: identity,
      }),
    };

    assert.equal(prepareHumanMaterialContact(reader, "missing")(0), undefined);

    const readSeat = prepareHumanMaterialContact(reader, "seat");
    const site = readSeat(0.5)!;
    assert.deepEqual(site.support, {
      kind: "prop",
      subject: "bench",
      point: "seat",
    });
    assert.equal(site.opening().outline.length, 4);
    assert.ok(vclose(site.opening().frame.position, { x: 1.5, y: 0.5, z: -0.5 }, 1e-12));
    assert.ok(vclose(site.at(2.0).frame.position, { x: 3.0, y: 0.5, z: -0.5 }, 1e-12));
  });
});
