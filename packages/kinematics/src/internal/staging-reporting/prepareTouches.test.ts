import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openContext } from "../clearance-measuring/openContext";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { ITouch } from "./ITouch";
import { prepareTouches } from "./prepareTouches";

/** A cube with sides of 0.2 m and a site on its upper and its lower face. */
const cube = (id: string) => createBlockRig({
  id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1,
  sites: [["top", 0.1], ["under", -0.1]].map(([site, y]) => ({ id: site as string, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: y as number, z: 0 } } })),
});

/**
 * Ten seconds of a table, a cup that stands on it, a hand that comes to the cup and two others that meet
 * at the fifth second.
 *
 * @param aside Metres by which the hand stays beside the cup at the eighth second.
 */
function contextOf(aside: number): IMeasureContext {
  const { motion, schedule, staging } = playStated({
    end: 10, instants: { one: 1, three: 3, five: 5, eight: 8 },
    bodies: [
      { id: "table", rig: cube("table") }, { id: "cup", rig: cube("cup"), place: [0, 0.2, 0] },
      { id: "hand", rig: cube("hand"), place: [aside, 0.4, 0] }, { id: "stone", rig: cube("stone"), place: [5, 0, 0] }, { id: "rock", rig: cube("rock"), place: [5, 0.2, 0] },
    ],
    statements: [
      meetAt("stands", spanOf(atMoment("one"), atMoment("three")), onBody("table", "top"), onBody("cup", "under")),
      meetAt("lies", spanOf(atMoment("five")), onBody("stone", "top"), onBody("rock", "under")),
      {
        type: "goal", id: "comes", when: { type: "moment", at: atMoment("eight") },
        aim: { type: "frame", in: onBody("cup", "top"), frame: onBody("hand", "under") },
      },
    ],
  });
  return openContext({ staging, schedule, pieces: viewPieces(staging, motion) });
}

const timesOf = ({ by, core, interval }: ITouch) => [by, core.start, core.end, interval.start, interval.end];

describe("prepareTouches", (): void => {
  test("a world goal needs no pair but still limits another touch", (): void => {
    const world = goalOnPlace("above", atMoment("five"), onBody("cup"), { x: 0, y: 0.2, z: 0 });
    const read = (statements: playStated.IProps["statements"]) => {
      const { motion, schedule, staging } = playStated({
        end: 10, instants: { one: 1, three: 3, five: 5 },
        bodies: [{ id: "table", rig: cube("table") }, { id: "cup", rig: cube("cup"), place: [0, 0.2, 0] }],
        statements,
      });
      return openContext({ staging, schedule, pieces: viewPieces(staging, motion) });
    };
    let reads = 0;
    const alone = read([world]);
    const staging = {
      ...alone.staging,
      statements: alone.staging.statements.map((entry) => entry.statement.type !== "goal" ? entry : {
        ...entry,
        frames: new Proxy(entry.frames, {
          get(frames, key) {
            if (key === "1") ++reads;
            return Reflect.get(frames, key);
          },
        }),
      }),
    };
    const prepared = prepareTouches({ ...alone, staging });
    assert.deepEqual(prepared(alone), []);
    assert.deepEqual(prepared(alone), []);
    assert.equal(reads, 0);

    const table = onBody("table", "top");
    const cup = onBody("cup", "under");
    const standing = read([meetAt("stands", spanOf(atMoment("one"), atMoment("three")), table, cup), world]);
    assert.deepEqual(prepareTouches(standing)(standing).map(timesOf), [["relation", 1, 3, 0, 5]]);
    const goal = read([{ ...world, aim: { type: "frame", in: table, frame: cup } }]);
    assert.deepEqual(prepareTouches(goal)(goal).map(timesOf), [["goal", 5, 5, 0, 10]]);
  });

  test("a touch reaches to the next decision about either body, and none about others cuts it", (): void => {
    const near: IMeasureContext = contextOf(0);
    assert.deepEqual(prepareTouches(near)(near).map(timesOf), [
      // The cup is spoken of again at the eighth second, and what the stones do at the fifth says nothing of it.
      ["relation", 1, 3, 0, 8],
      ["relation", 5, 10, 0, 10],
      ["goal", 8, 8, 3, 10],
    ]);
  });

  test("a movement decides only which goals end in a touch, and all movements have the same touches", (): void => {
    const [near, far] = [contextOf(0), contextOf(0.5)];
    const touchesOf = prepareTouches(far);
    const [met, missed, again] = [touchesOf(near), touchesOf(far), touchesOf(near)];
    assert.deepEqual([met, missed].map((touches) => touches.map(({ by }) => by)), [["relation", "relation", "goal"], ["relation", "relation"]]);
    for (const [index, touch] of met.entries()) {
      assert.equal(again[index], touch);
      if (index < missed.length) assert.equal(missed[index], touch);
    }
    assert.deepEqual(met, prepareTouches(near)(near));
  });
});
