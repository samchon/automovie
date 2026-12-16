import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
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
    assert.ok(nclose(balanced.end, plain.end, 0), `${balanced.end} vs ${plain.end}`);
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

  test("fits the balance with its notice once after the stance and before the heels, declaring at assembly", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const log: string[] = [];
    const params: IAutoMovieMotionHumanCrouch.IParams = {
      get balance(): IAutoMovieMotionHumanBalance {
        log.push("balance");
        return { weight: 2 };
      },
      get heels(): IAutoMovieMotionHumanCrouch.IParams["heels"] {
        log.push("heels");
        return undefined;
      },
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams> = {
      ...motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, params),
      notice: (finding: IAutoMovieMotionError): void => {
        log.push(`notice:${finding.axis}`);
      },
    };
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(everydayCrouch(context));
    assert.deepEqual(log, ["balance", "notice:balance.weight", "heels", "balance"]);
    assert.equal(prepared.balanceWindow, null);
  });

  test("reads no balance or heels and notices nothing when the stance refuses", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const log: string[] = [];
    const params: IAutoMovieMotionHumanCrouch.IParams = {
      get balance(): IAutoMovieMotionHumanBalance {
        log.push("balance");
        return { weight: 2 };
      },
      get heels(): IAutoMovieMotionHumanCrouch.IParams["heels"] {
        log.push("heels");
        return undefined;
      },
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams> = {
      ...motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, params, { base: { kind: "seated" } }),
      notice: (finding: IAutoMovieMotionError): void => {
        log.push(`notice:${finding.axis}`);
      },
    };
    const result: ReturnType<typeof everydayCrouch> = everydayCrouch(context);
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.deepEqual(log, []);
  });

  test("refuses a negative hold on its axis", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal = readMotionFinding(
      everydayCrouch(motionActionContext<IAutoMovieMotionHumanCrouch.IParams>(body, { hold: -0.5 })),
    );
    assert.equal(refusal.axis, "hold");
  });
});
