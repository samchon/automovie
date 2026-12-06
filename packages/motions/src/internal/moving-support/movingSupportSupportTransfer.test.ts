import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { movingSupportSupportTransfer } from "./movingSupportSupportTransfer";

describe("movingSupportSupportTransfer", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const ferry: IAutoMovieMotionHumanProp = {
    subject: "ferry",
    frame: { position: { x: 0, y: 0, z: 0.35 }, rotation: identity },
    points: {},
    affordances: [
      {
        id: "deck",
        kind: "surface",
        width: 2,
        depth: 2,
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: identity,
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      },
    ],
  };

  function deckFoot(x: number) {
    return {
      type: "offset" as const,
      of: { type: "site" as const, entity: "ferry", site: "deck" },
      axes: "local" as const,
      transform: { position: { x, y: 0, z: 0 }, rotation: identity },
    };
  }

  test("boards a shared deck over approach + transfer + settle seconds and publishes ride cuts when hands are free", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(
      body,
      {
        lead: "right" as const,
        onto: { left: deckFoot(0.11), right: deckFoot(-0.11) },
        approach: 0.45,
        transfer: 0.5,
        settle: 0.35,
      },
      { props: [ferry] },
    );

    const prepared = movingSupportSupportTransfer(context);
    assert.ok(nclose(prepared.end, 1.3, 1e-12));
    assert.equal(prepared.family, "supportTransfer");
    assert.equal(prepared.decisive, "boarded");
    assert.ok("rideMovingSupport" in prepared.interrupts);
  });

  test("omits ride cuts when stepping onto world ground and refuses non-positive settle", async () => {
    const body = await humanFixtureBody("m-average");
    const deckSupports = [
      { part: "leftFoot" as const, kind: "plant" as const, support: { kind: "prop" as const, subject: "ferry", point: "deck" } },
      { part: "rightFoot" as const, kind: "plant" as const, support: { kind: "prop" as const, subject: "ferry", point: "deck" } },
    ];
    const disembark = movingSupportSupportTransfer(
      motionActionContext(
        body,
        {
          lead: "left" as const,
          onto: {
            left: {
              type: "world" as const,
              transform: { position: { x: 0.11, y: 0, z: 0.65 }, rotation: identity },
            },
            right: {
              type: "world" as const,
              transform: { position: { x: -0.11, y: 0, z: 0.65 }, rotation: identity },
            },
          },
          approach: 0.45,
          transfer: 0.5,
          settle: 0.3,
        },
        {
          at: { x: 0, y: 0, z: 0.35 },
          props: [ferry],
          supports: deckSupports,
        },
      ),
    );
    assert.deepEqual(disembark.interrupts, {});

    assert.throws(
      () =>
        movingSupportSupportTransfer(
          motionActionContext(
            body,
            {
              lead: "right" as const,
              onto: { left: deckFoot(0.11), right: deckFoot(-0.11) },
              approach: 0.45,
              transfer: 0.5,
              settle: 0,
            },
            { props: [ferry] },
          ),
        ),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "settle",
    );
  });
});
