import assert from "node:assert/strict";
import { requireMotionValue } from "../internal/test/motions/requireMotionValue";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanHandling,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { HeldToolPlan } from "../internal/test/motions/handling/HeldToolPlan";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { testAffordance } from "../internal/test/motions/testAffordance";
import { isHumanMotionAbort } from "../internal/human-refusal-diagnostics/humanMotionAbort";

describe("AutoMovieMotionHumanHandling.bring", () => {
  const { IDENTITY, ZERO, heldEntry, prepareToolPoint } = HeldToolPlan;

  /**
   * Bring a held pen's nib to its ready point above the paper and hold it.
   *
   * Scenarios:
   *
   * 1. A pen held in the right hand, its nib 12 mm above a page, is brought
   *    to a point 5 cm across and 2 cm above the page's origin. The nib is
   *    at its entry point at the start and on the page point at `brought`,
   *    and stays there through the 0.3 s hold to the end. The hand keeps the
   *    pen from start to end, and the bring is decisive at `brought`.
   * 2. The same bring to a point 10 cm across arrives later: the aimed
   *    movement's time grows with its distance (Fitts's law).
   * 3. No named hand, a negative width and a negative hold each refuse on
   *    their own axis.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the nib's entry, its arrival and hold, the kept grip, the distance-timed arrival and the refusals.
   * @evidence contracts/development/testing.md#behavioral-verification The public template is prepared and the displayed nib is read by action second.
   * @evidence contracts/development/testing.md#independent-expectations The page points are literal offsets of the page frame, and Fitts's law only orders the two arrivals.
   */
  test("brings the held nib to its page point and holds it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const { posture, wrist } = heldEntry(body);
    const tip: IAutoMovieVector3 = { x: 0.025, y: -0.01, z: 0.01 };
    const pen: IAutoMovieMotionHumanProp = {
      subject: "pen",
      frame: { position: wrist.position, rotation: IDENTITY },
      points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } },
    };
    const nib: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(pen.frame)(tip);
    const paper: IAutoMovieMotionHumanProp = {
      subject: "paper",
      frame: { position: { ...nib, y: nib.y - 0.012 }, rotation: IDENTITY },
      points: {},
      affordances: [testAffordance("page", "surface", ZERO)],
    };
    const page = { type: "site", entity: paper.subject, site: "page" } as const;
    const params = (x: number, hold: number = 0.3): AutoMovieMotionHumanHandling.IBring => ({
      hands: {
        right: {
          prop: pen.subject,
          site: "nib",
          target: {
            type: "offset",
            of: page,
            transform: { position: { x, y: 0.02, z: 0 }, rotation: IDENTITY },
          },
        },
      },
      hold,
    });
    const prepare = (
      bring: AutoMovieMotionHumanHandling.IBring,
    ): {
      context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHandling.IBring>;
      motion: IAutoMovieMotionHumanPrepared;
    } => {
      const context = motionActionContext(body, bring, {
        posture,
        props: [pen, paper],
        holds: { right: pen.subject },
      });
      return { context, motion: requireMotionValue(AutoMovieMotionHumanHandling.bring(context)) };
    };
    const brought = (motion: IAutoMovieMotionHumanPrepared): number =>
      motion.events.find((event) => event.name === "brought")!.time;

    const near = prepare(params(0.05));
    const at: number = brought(near.motion);
    assert.equal(near.motion.decisive, "brought");
    assert.ok(at > 0 && nclose(near.motion.end - at, 0.3, 1e-9), `brought at ${at} s of ${near.motion.end} s`);
    const nibAt = prepareToolPoint(near.context, near.motion, wrist, nib);
    const pagePoint = AutoMovieEngineRigidTransform.preparePoint(paper.frame);
    assert.ok(vclose(nibAt(0), nib, AutoMovieEngineFilmTolerance.REFINEMENT), "the nib starts where the entry holds it");
    for (const t of [at, near.motion.end])
      assert.ok(
        vclose(nibAt(t), pagePoint({ x: 0.05, y: 0.02, z: 0 }), AutoMovieEngineFilmTolerance.REFINEMENT),
        `the nib is on its page point at ${t} s: ${JSON.stringify(nibAt(t))}`,
      );
    assert.deepEqual(near.motion.holds.map(({ prop, side }) => [prop, side]), [[pen.subject, "right"]]);
    assert.ok(
      near.motion.contacts.some(
        (contact) =>
          contact.part === "rightHand" &&
          contact.kind === "grip" &&
          contact.support.kind === "prop" &&
          contact.support.subject === pen.subject &&
          nclose(contact.start, 0, 1e-9) &&
          nclose(contact.end, 1, 1e-9),
      ),
      "the hand keeps the pen from start to end",
    );

    assert.ok(brought(prepare(params(0.1)).motion) > at, "a longer bring arrives later");

    for (const [bring, axis] of [
      [{ hands: {} }, "hands"],
      [{ ...params(0.05), width: -0.01 }, "width"],
      [params(0.05, -1), "hold"],
    ] as const)
      assert.equal(
        captureRefusal(isHumanMotionAbort, () => prepare(bring))?.axis,
        axis,
      );
  });
});
