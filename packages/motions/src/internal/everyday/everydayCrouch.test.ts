import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { everydayCrouch } from "./everydayCrouch";

describe("everydayCrouch", () => {
  test("lengthens by exactly the added hold, descent and ascent unchanged", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const depth of ["partial", "full"] as const) {
      const one = requireMotionValue(everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { depth })));
      const three = requireMotionValue(everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { depth, hold: 3 })));
      assert.ok(nclose(three.end - one.end, 2), `${depth}: ${three.end} - ${one.end}`);
    }
  });

  test("declares the balance window only when the option is given, on the same clock", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plain: IAutoMovieMotionHumanPrepared = requireMotionValue(
      everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { hold: 2 })),
    );
    const balanced: IAutoMovieMotionHumanPrepared = requireMotionValue(
      everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { hold: 2, balance: {} })),
    );
    assert.equal(plain.balanceWindow, undefined);
    assert.notEqual(balanced.balanceWindow, undefined);
    assert.ok(nclose(balanced.end, plain.end), `${balanced.end} vs ${plain.end}`);
    for (const prepared of [plain, balanced]) assert.equal(prepared.decisive, "lowest");
  });

  test("holds the lowest pose for exactly the hold between its events", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(
      everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { hold: 1.5 })),
    );
    function at(name: string): number {
      const event: IAutoMovieMotionEvent | undefined = prepared.events.find(
        (candidate: IAutoMovieMotionEvent): boolean => candidate.name === name,
      );
      assert.ok(event !== undefined, name);
      return event.time;
    }
    assert.ok(nclose(at("ascend") - at("lowest"), 1.5));
    assert.ok(nclose(prepared.end - at("ascend"), at("lowest") - at("descend")));
  });

  test("refuses a negative hold on its axis", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal = readMotionFinding(
      everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { hold: -0.5 })),
    );
    assert.equal(refusal.axis, "hold");
  });
});
