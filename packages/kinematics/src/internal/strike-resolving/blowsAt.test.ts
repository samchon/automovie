import type { IAutoMovieStagingMeetingLaw, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { activeAt } from "../frame-moving/activeAt";
import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import { blowsAt } from "./blowsAt";

/** The bodies that part again behind their impact at a second. The hand is brought to the block at 1. */
const blows = (second: number, law: IAutoMovieStagingMeetingLaw, more: readonly IAutoMovieStagingStatement[] = []): ReturnType<typeof blowsAt> =>
  playBlow({ law, more }, (timed, pieces) => blowsAt(timed, Array.from(activeAt(timed.staging, timed.schedule.seconds, second)), second, pieces, { bodies: [] }));

describe("The impacts that no relation brings about", (): void => {
  test("only a solved contact splits the rate of a goal in the world", (): void => {
    // Each cube extends 0.1 m from its centre. The old curve and the solved goal disagree.
    for (const [short, distance] of [[0.2, 0.4], [0.4, 0.2]] as const) {
      const goal = goalOnPlace("world", atMoment("hit"), onBody("hand"), { x: 0, y: -distance, z: 0 });
      playBlow({ short, more: [goal], law: { type: "solid" } }, (timed, pieces) => {
        const active = timed.staging.statements.flatMap(({ address }, i) => address.path.at(-1) === "world" ? [i] : []);
        const pose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second: 1, side: "left",
        }));
        const hand = pose.bodies[0]!;
        const root = { ...hand.root, position: { x: 0, y: -distance, z: 0 } };
        const hits = blowsAt(timed, active, 1, pieces, { bodies: [{ ...hand, root }] });
        assert.deepEqual(hits, distance === 0.2 ? [[0, 1]] : []);
      });
    }
  });

  test("are those of a law that lets two bodies touch, at their second alone", (): void => {
    assert.deepEqual(blows(1, { type: "solid" }), [[0, 1]]);
    assert.deepEqual(blows(1.5, { type: "solid" }), []);
    assert.deepEqual(blows(1, { type: "pass" }), []);
  });

  test("are none where a relation takes the two bodies together", (): void => {
    assert.deepEqual(blows(1, { type: "solid" }, [
      meetAt("bears", spanOf(atMoment("hit"), atMoment("lands")), onBody("hand", "middle"), onBody("block", "middle"), {}),
    ]), []);
  });
});
