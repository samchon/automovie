import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanMountRider, IAutoMovieMotionTarget } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IContext } from "./prepare-read-prop-grip/IContext";
import { prepareReadPropGrip } from "./prepareReadPropGrip";

/** A quarter turn about world up. */
const QUARTER = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);

/** A bar with a 0.04 m handle named `grip` and a plain point named `tip`, counting every read. */
function bar(): {
  context: IContext;
  reads: { prop: number; prepareAim: number; aim: number; frame: number };
  targets: IAutoMovieMotionTarget[];
} {
  const reads = { prop: 0, prepareAim: 0, aim: 0, frame: 0 };
  const targets: IAutoMovieMotionTarget[] = [];
  return {
    reads,
    targets,
    context: {
      prop: () => {
        ++reads.prop;
        return {
          prop: {
            points: {
              grip: { point: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
              tip: { point: { x: 1, y: 1, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
            },
            affordances: [
              {
                id: "grip",
                kind: "handle",
                frame: {
                  translation: { x: 0, y: 1, z: 0 },
                  rotation: QUARTER,
                  scale: { x: 1, y: 1, z: 1 },
                },
                extent: null,
                aperture: 0.04,
              },
            ],
          },
          frame: () => {
            ++reads.frame;
            return { rotation: QUARTER };
          },
        };
      },
      prepareAim: (target: IAutoMovieMotionTarget) => {
        ++reads.prepareAim;
        targets.push(target);
        return (t: number) => {
          ++reads.aim;
          return { point: { x: t, y: 1, z: 0 }, normal: { x: 0, y: 1, z: 0 } };
        };
      },
    },
  };
}

/** Whether two vectors agree within a quarter turn's rounding. */
function near(
  actual: { x: number; y: number; z: number },
  expected: { x: number; y: number; z: number },
): boolean {
  return Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12;
}

describe("prepareReadPropGrip", () => {
  test("reads a handle's aimed point, half its aperture and its axis turned by prop and handle", () => {
    const { context, targets } = bar();
    const grip: IAutoMovieMotionHumanMountRider.IHoldGrip = prepareReadPropGrip(
      context,
      "bar",
      "grip",
      "bar",
    )(2);
    assert.deepEqual(targets, [{ kind: "prop", subject: "bar", point: "grip" }]);
    assert.deepEqual(grip.point, { x: 2, y: 1, z: 0 });
    assert.deepEqual(grip.normal, { x: 0, y: 1, z: 0 });
    assert.equal(grip.radius, 0.02);
    // Two quarter turns about up carry the handle's +X to -X.
    assert.ok(near(grip.axis!, { x: -1, y: 0, z: 0 }));
  });

  test("reads a plain point with no radius and no wrapped axis", () => {
    const { context, reads } = bar();
    const tip = prepareReadPropGrip(context, "bar", "tip", "bar")(0);
    assert.equal(tip.radius, 0);
    assert.ok(!("axis" in tip));
    assert.deepEqual(tip.normal, { x: 0, y: 1, z: 0 });
    assert.equal(reads.frame, 0);
  });

  test("prepares the prop and its aim once and reads one aim and frame per second", () => {
    const { context, reads } = bar();
    const read = prepareReadPropGrip(context, "bar", "grip", "bar");
    assert.deepEqual(reads, { prop: 1, prepareAim: 1, aim: 0, frame: 0 });
    // Repeated, reversed and interleaved seconds.
    const seconds: number[] = [2, 0, 2, 1.5, 0, 3];
    const grips = seconds.map(read);
    assert.deepEqual(reads, { prop: 1, prepareAim: 1, aim: seconds.length, frame: seconds.length });
    assert.deepEqual(
      grips.map((grip) => grip.point.x),
      seconds,
    );
  });

  test("refuses an undeclared point on the naming axis before preparing an aim", () => {
    const { context, reads } = bar();
    assert.throws(
      () => prepareReadPropGrip(context, "bar", "knob", "bar"),
      (error: unknown): boolean => {
        assert.ok(error instanceof AutoMovieMotionHumanRefusal);
        assert.equal(error.kind, "affordance");
        assert.equal(error.axis, "bar");
        assert.equal(error.value, "knob");
        assert.deepEqual(error.feasible, { kind: "alternatives", values: ["grip", "tip"] });
        assert.equal(error.reason, "bar has no point named knob");
        return true;
      },
    );
    assert.equal(reads.prepareAim, 0);
  });
});
