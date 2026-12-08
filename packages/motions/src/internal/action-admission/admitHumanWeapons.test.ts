import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedWeapon } from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanWeapons } from "./admitHumanWeapons";

function weapon(id: string): IAutoMovieMotionHumanPreparedWeapon {
  return {
    id,
    bone: "rightHand",
    tip: { x: 0, y: 0, z: 0.1 },
    tail: { x: 0, y: 0, z: 0 },
    radius: 0.04,
    start: 0.1,
    end: 0.4,
    speed: 5,
  };
}

describe("admitHumanWeapons", () => {
  test("admits distinct weapon names within a part and across earlier parts", () => {
    assert.doesNotThrow(() =>
      admitHumanWeapons(
        "parts[1]",
        prepareHumanPart({ weapons: [weapon("elbow"), weapon("knee")] }),
        [prepareHumanPart({ weapons: [weapon("jab")] })],
      ),
    );
  });

  test("refuses a duplicate weapon name against an earlier part", () => {
    assert.throws(
      () =>
        admitHumanWeapons(
          "parts[0]",
          prepareHumanPart({ weapons: [weapon("kick"), weapon("jab")] }),
          [prepareHumanPart({ weapons: [weapon("jab")] })],
        ),
      {
        name: "HumanRefusal",
        kind: "parameter",
        axis: "parts[0].weapons[1].id",
        value: "jab",
      },
    );
  });

  test("refuses a duplicate weapon name within the same part", () => {
    assert.throws(
      () =>
        admitHumanWeapons(
          "base",
          prepareHumanPart({ weapons: [weapon("jab"), weapon("jab")] }),
          [],
        ),
      {
        name: "HumanRefusal",
        kind: "parameter",
        axis: "base.weapons[1].id",
        value: "jab",
      },
    );
  });
});
