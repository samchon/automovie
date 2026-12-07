import type { IAutoMovieMotionHumanLook, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { everydayLook } from "./everydayLook";

describe("everydayLook", () => {
  test("plans an overlayable orienting turn that opens stand, walk and look cuts across the full span", async () => {
    const body = await humanFixtureBody("m-average");
    const prepared: IAutoMovieMotionHumanPrepared = everydayLook(
      motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, {
        target: { kind: "point", frame: "world", at: { x: 1.5, y: 1.6, z: 1.5 } },
        duration: 1.2,
      }),
    );

    assert.ok(Math.abs(prepared.end - 1.2) <= 1e-9);
    assert.equal(prepared.overlay, true);
    assert.ok(prepared.interrupts?.stand !== undefined);
    assert.ok(prepared.interrupts?.walk !== undefined);
    assert.ok(prepared.interrupts?.look !== undefined);
    assert.ok(prepared.contacts.some((c) => c.part === "leftFoot" && c.kind === "plant"));
    assert.ok(prepared.contacts.some((c) => c.part === "rightFoot" && c.kind === "plant"));
  });
});
