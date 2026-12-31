import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { restateAim } from "../target-solving/restateAim";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { pushOfStrike } from "./pushOfStrike";
import { strikesAt } from "./strikesAt";
import { turnStrikes } from "./turnStrikes";

/** The block shall be 4 m along X a second after the blow. */
const LANDS: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 4, y: 0, z: 0 });

/** The staging of the blow before and after its end was turned. */
function strike(isStated: boolean, work: (props: {
  readonly timed: ITimed;
  readonly turned: ITimed;
  readonly statement: number;
  readonly normal: IAutoMovieVector3 | null;
}) => void): void {
  playBlow({ law: { type: "solid", rebound: 0 }, leaves: isStated ? [4, 0, 0] : [0, 0, 0], more: isStated ? [LANDS] : [] }, (timed, pieces) => {
    const { statement } = strikesAt(timed).get(1)![0]!;
    const turned: ReturnType<typeof turnStrikes> = turnStrikes(timed, { pieces }, [statement]);
    assert.ok(turned.success);
    work({ timed, turned: turned.value, statement, normal: pushOfStrike(timed, { pieces }, statement).value?.normal ?? null });
  });
}

describe("A strike that shall send its target somewhere", (): void => {
  test.each([16, 32])("%i impact queries read no more declarations until an input changes", (count) => {
    playBlow({ law: { type: "solid" }, leaves: [4, 0, 0], more: [LANDS] }, (timed) => {
      let reads = 0;
      const staging = {
        ...timed.staging,
        statements: timed.staging.statements.map((row) => ({
          ...row,
          get statement() {
            ++reads;
            return row.statement;
          },
        })),
      };
      const original = { ...timed, staging };
      const first = strikesAt(original);
      const hit = first.get(1)![0]!;
      assert.ok(hit.b.frame);
      assert.ok(reads > 0);
      reads = 0;
      for (let i = 0; i < count; ++i) assert.deepEqual(strikesAt(original), first);
      assert.equal(reads, 0);
      const world = restateAim(original, hit.statement, ({ aim }) => ({
        aim, in: { type: "fixed", body: -1, link: -1, site: -1, transform: TRIAL_ORIGIN },
      }));
      assert.equal(strikesAt(world).get(1)![0]!.b.frame, null);
      assert.deepEqual(strikesAt(original), first);
    });
  });

  test("a world target takes the normal of the surfaces and leaves the end free", (): void => {
    playBlow({ law: { type: "solid" }, leaves: [4, 0, 0], more: [LANDS] }, (timed, pieces) => {
      const { statement } = strikesAt(timed).get(1)![0]!;
      const world = restateAim(timed, statement, ({ aim }) => ({
        aim, in: { type: "fixed", body: -1, link: -1, site: -1, transform: TRIAL_ORIGIN },
      }));
      assert.equal(strikesAt(world).get(1)![0]!.b.frame, null);
      const answer = turnStrikes(world, { pieces }, [statement]);
      assert.ok(answer.success);
      assert.ok(answer.value.struck?.has(statement));
      assert.equal(answer.value.staging, world.staging);
    });
  });

  test("its end points along the push and may turn about it", (): void => {
    strike(true, ({ turned, statement, normal }) => {
      const { statement: goal, frames: [around] } = turned.staging.statements[statement]!;
      assert.ok(goal.type === "goal" && goal.aim.type === "frame" && around!.type === "fixed");
      // The block stands along the axes of the world.
      const up: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(around!.transform.rotation, { x: 0, y: 1, z: 0 });
      for (const axis of ["x", "y", "z"] as const) near(up[axis], normal![axis], 1e-12, `the push along ${axis}`);
      assert.deepEqual(goal.aim.hold, {
        x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 },
        turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "held", value: 0 },
      });
      assert.equal(goal.aim.velocity, undefined);
    });
  });

  test("a later step does not turn it again", (): void => {
    strike(true, ({ turned, statement }) => {
      const again: ReturnType<typeof turnStrikes> = turnStrikes(turned, { pieces: [] }, [statement]);
      assert.equal(again.value, turned);
    });
  });

  test("one whose target may leave as it does stays as it is stated", (): void => {
    strike(false, ({ timed, turned }) => assert.equal(turned, timed));
  });
});
