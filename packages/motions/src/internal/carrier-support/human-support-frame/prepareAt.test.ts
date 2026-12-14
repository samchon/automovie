import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreMotionTrajectory } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSupportFrame,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { SupportFrameFixture } from "../../test/motions/SupportFrameFixture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";

import type { IAtContext } from "./IAtContext";
import { prepareAt } from "./prepareAt";

const { LEVEL, standingOn } = SupportFrameFixture;

describe("prepareAt", () => {
  test("reports a missing moving support once at the requested film second", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const read: ReturnType<typeof prepareAt> = prepareAt(context, { kind: "prop", subject: "cart" });
    const result: ReturnType<typeof read> = read(2);
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors.length, 1);
    const error: IAutoMovieMotionError = result.errors[0]!;
    assert.deepEqual(
      [error.kind, error.axis, error.value, error.location?.filmTime],
      ["affordance", "prop", "cart", 2],
    );
  });

  for (const retained of [false, true])
    test(`reports an adjacent deck sample with ${retained ? "a retained frame" : "no frame"}`, (): void => {
      const h: number = AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
      const finding: IAutoMovieMotionError = toHumanMotionError({
        kind: "affordance", axis: "deck", value: "cart",
        reason: "the deck cannot follow the cart",
        fix: "keep the deck attached",
      }, 1 + h, { x: 1 + h, y: 0, z: 0 });
      const context: IAtContext = {
        ...cart().context,
        prop: (): ReturnType<IAtContext["prop"]> => ({
          frame: (): never => { throw new Error("the prop origin cannot stand in for the deck"); },
          prepareSite: (): ReturnType<NonNullable<ReturnType<IAtContext["prop"]>["prepareSite"]>> =>
            (t: number): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, IAutoMovieRigidTransform | null> => {
              const value: IAutoMovieRigidTransform = { position: { x: t, y: 0, z: 0 }, rotation: LEVEL };
              return t === 1 + h
                ? { success: false, value: retained ? value : null, errors: [finding] }
                : { success: true, value, warnings: [{ ...finding, severity: "warning", location: { filmTime: t } }] };
            },
        }),
      };
      const read: ReturnType<typeof prepareAt> = prepareAt(context, { kind: "prop", subject: "cart", point: "deck" });
      const result: ReturnType<typeof read> = read(1);
      assert.equal(result.success, false);
      assert.deepEqual(result.errors, [finding]);
      assert.deepEqual(result.warnings?.map((warning: IAutoMovieMotionError): number | undefined =>
        warning.location?.filmTime), [1, 1 - h]);
      if (retained) {
        assert.ok(result.value);
        assert.ok(Math.abs(result.value.velocity.x - 1) < 1e-9);
      } else assert.equal(result.value, null);
    });

  /** A cart accelerating from rest along +X at 2 m/s², counting its frame reads. */
  function cart(): { context: IAtContext; reads: { prop: number; frame: number; site: number } } {
    const reads = { prop: 0, frame: 0, site: 0 };
    const at = (t: number): IAutoMovieRigidTransform => ({ position: { x: t * t, y: 0, z: 0 }, rotation: LEVEL });
    return {
      reads,
      context: {
        entry: { supports: [standingOn("cart")] },
        prop: () => {
          ++reads.prop;
          return {
            frame: (t: number) => {
              ++reads.frame;
              return at(t);
            },
            prepareSite: () => (t: number): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError> => {
              ++reads.site;
              return { success: true, value: at(t) };
            },
          };
        },
        performer: (subject: string): never => {
          throw new Error(`no performer ${subject}`);
        },
      },
    };
  }

  test("reads the ground as a still frame at the origin", () => {
    const frame: IAutoMovieMotionHumanSupportFrame.IFrame = requireMotionValue(
      prepareAt({ ...cart().context, entry: { supports: [] } })(1),
    );
    assert.deepEqual(
      [frame.support, frame.position, frame.velocity, frame.acceleration],
      [{ kind: "ground" }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
    );
  });

  test("differences a moving prop's origin into its velocity and acceleration", () => {
    const frame: IAutoMovieMotionHumanSupportFrame.IFrame = requireMotionValue(prepareAt(cart().context)(1.5));
    assert.deepEqual(frame.support, { kind: "prop", subject: "cart" });
    assert.equal(frame.position.x, 2.25);
    // Central differences are exact for a quadratic up to rounding.
    assert.ok(Math.abs(frame.velocity.x - 3) <= 1e-9);
    assert.ok(Math.abs(frame.acceleration.x - 2) <= 1e-6);
  });

  test("prepares the prop once and reads three frames per second", () => {
    const { context, reads } = cart();
    const read = prepareAt(context);
    assert.deepEqual(reads, { prop: 1, frame: 0, site: 0 });
    // Repeated, reversed and interleaved seconds.
    const seconds: number[] = [1, 0.25, 1, 0.5];
    for (const t of seconds) requireMotionValue(read(t));
    assert.deepEqual(reads, { prop: 1, frame: 3 * seconds.length, site: 0 });
  });

  test("reads a named point's displayed site instead of the prop's frame", () => {
    const { context, reads } = cart();
    const read = prepareAt(context, { kind: "prop", subject: "cart", point: "deck" });
    assert.equal(requireMotionValue(read(1)).position.x, 1);
    assert.deepEqual(reads, { prop: 1, frame: 0, site: 3 });
  });

  test("differences over one engine plan-time step on either side", () => {
    // A prop that jumps 1 m just after 1 s spreads the jump over the two
    // points one step either side of it.
    const h: number = AutoMovieCoreMotionTrajectory.integrateMotionTrajectoryStep();
    const frame: IAutoMovieMotionHumanSupportFrame.IFrame = requireMotionValue(prepareAt({
      ...cart().context,
      prop: () => ({ frame: (t: number) => ({ position: { x: t > 1 ? 1 : 0, y: 0, z: 0 }, rotation: LEVEL }) }),
    })(1));
    assert.equal(frame.velocity.x, 1 / (2 * h));
  });
});
