import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import type { AutoMovieMotionHumanCarrying } from "../../templates/interaction/carrying/AutoMovieMotionHumanCarrying";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { carryingTurn } from "./carryingTurn";

const PARAMS: AutoMovieMotionHumanCarrying.ITurn = {
  prop: "crate",
  leftSite: "leftHandle",
  rightSite: "rightHandle",
  facing: { type: "yaw", yaw: 90 },
  seconds: 1.2,
};

/** The carried crate before the performer, declaring neither handle. */
const CRATE: IAutoMovieMotionHumanProp = {
  subject: "crate",
  frame: {
    position: { x: 0, y: 0.95, z: 0.35 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  points: {},
  affordances: [],
};

describe("carryingTurn", () => {
  test("refuses a seated entry and a non-positive turn duration", async () => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");

    const seated: ReturnType<typeof readMotionFinding> = readMotionFinding(carryingTurn(
      motionActionContext<AutoMovieMotionHumanCarrying.ITurn>(body, PARAMS, {
        base: { kind: "seated" },
      }),
    ));
    assert.equal(seated.kind, "base");

    const instant: ReturnType<typeof readMotionFinding> = readMotionFinding(carryingTurn(
      motionActionContext<AutoMovieMotionHumanCarrying.ITurn>(body, { ...PARAMS, seconds: 0 }),
    ));
    assert.deepEqual([instant.kind, instant.axis], ["parameter", "seconds"]);
  });

  test("withholds the grips when the stepping turn refuses a stance on a prop", async () => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const result: ReturnType<typeof carryingTurn> = carryingTurn(
      motionActionContext<AutoMovieMotionHumanCarrying.ITurn>(body, PARAMS, {
        props: [CRATE],
        supports: [
          { part: "leftFoot", kind: "plant", support: { kind: "prop", subject: "riser" } },
          { part: "rightFoot", kind: "plant", support: { kind: "prop", subject: "riser" } },
        ],
      }),
    );
    const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(result);
    assert.equal(result.value, null);
    assert.deepEqual([finding.kind, finding.axis, finding.value], ["base", "base", "prop"]);
    // The crate declares neither handle, so a shared grip evaluated after the
    // refused support would add its `holders[0].site` affordance finding.
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error) => [error.kind, error.axis]),
      [["base", "base"]],
    );
  });

  test("keeps the entered stance without the grips when the turn outlasts its window", async () => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const result: ReturnType<typeof carryingTurn> = carryingTurn(
      motionActionContext<AutoMovieMotionHumanCarrying.ITurn>(
        body,
        { ...PARAMS, seconds: 0.01 },
        { props: [CRATE] },
      ),
    );
    assert.ok(!result.success);
    // The stepping turn's window finding alone: the grips are never built, so
    // the crate's missing handles add no affordance finding.
    assert.deepEqual(
      result.errors.map((error) => [error.kind, error.axis]),
      [["parameter", "end"]],
    );
    // The refused turn still shows the entry held still over the act's
    // 0.01 s, on the two planted feet it entered on, and no carried crate.
    const shown: typeof result.value = result.value;
    assert.ok(shown !== null);
    assert.ok(nclose(shown.end, 0.01, 1e-12), `${shown.end} s`);
    assert.deepEqual(
      shown.contacts.map(({ part, kind, start, end }) => [part, kind, start, end]),
      [
        ["leftFoot", "plant", 0, 1],
        ["rightFoot", "plant", 0, 1],
      ],
    );
    assert.deepEqual(
      shown.tracks.filter((track) => track.type === "prop"),
      [],
    );
  });
});
