import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionSlot } from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanClaims } from "./admitHumanClaims";

test("admits one slot claimed by two parts at times that only touch", () => {
  assert.doesNotThrow(() =>
    admitHumanClaims(
      [
        prepareHumanPart({}),
        prepareHumanPart({ claims: [claim("cup", "handle", 0, 1)] }),
        prepareHumanPart({
          claims: [claim("cup", "handle", 1, 2), claim("chair", "seat", 0, 2)],
        }),
      ],
      region,
    ),
  );
});

test("refuses a slot two parts claim at overlapping times as an affordance", () => {
  assert.throws(
    () =>
      admitHumanClaims(
        [
          prepareHumanPart({}),
          prepareHumanPart({ claims: [claim("cup", "handle", 0, 1)] }),
          prepareHumanPart({
            claims: [claim("chair", "seat", 0, 2), claim("cup", "handle", 0.5, 1.5)],
          }),
        ],
        region,
      ),
    {
      name: "HumanRefusal",
      kind: "affordance",
      axis: "parts[1].claims[1]",
      value: "cup.handle",
    },
  );
});

test("admits both hands gripping one body region, and refuses both on a prop's site", () => {
  const both = (entity: string, site: string): void =>
    admitHumanClaims(
      [
        prepareHumanPart({}),
        prepareHumanPart({ claims: [claim(entity, site, 0, 2, "leftHand")] }),
        prepareHumanPart({ claims: [claim(entity, site, 0, 2)] }),
      ],
      region,
    );
  assert.doesNotThrow(() => both("b", "nape"));
  assert.throws(() => both("cup", "handle"), {
    name: "HumanRefusal",
    kind: "affordance",
    value: "cup.handle",
  });
});

/** Whether a site is a body region: the nape is, a handle is not. */
function region(site: string): boolean {
  return site === "nape";
}

/** A hand of the performer gripping an entity's site over a window. */
function claim(
  entity: string,
  site: string,
  start: number,
  end: number,
  effector: string = "rightHand",
): IAutoMovieMotionSlot.IClaim {
  return {
    entity,
    site,
    role: "grip",
    holder: { entity: "a", effector },
    start,
    end,
  };
}
