import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A fixed rail catches the left palm on the incoming drift, brakes the body
 * about the rail and holds the palm through the end.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Uses the
 * public Base command and evaluator on an in-memory airborne body and rail.
 * @evidence contracts/development/testing.md#independent-expectations Reads
 * root position from a linear approach and an analytic circular brake, and
 * separates off-site, non-tangential, moving-rail and invalid-clock refusals.
 */
export async function test_motions_authoring_base_coast_rail(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {});
  const root = { x: 0, y: 2, z: 0 };
  const posture = { ...entry.entry.posture, root, limbs: {} };
  const display = motionActionContext.prepareDisplay(body);
  const surface = body.surfaces.regions.palmLeft;
  const palmOf = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    surface,
  );
  const palmIndex = AutoMovieEngineBoneIndex[surface.bone];
  const palm = palmOf(display(posture).bones[palmIndex]!);
  const radial = AutoMovieEngineVector3.subtract(root, palm);
  const angularRate = 0.5;
  const velocity = {
    x: 0,
    y: -angularRate * radial.z,
    z: angularRate * radial.y,
  };
  const arrival = 0.5;
  const length = 0.75;
  const stopped = arrival + length;
  const rail = AutoMovieEngineVector3.add(
    palm,
    AutoMovieEngineVector3.scale(velocity, arrival),
  );
  const caught: IAutoMovieMotionHumanBase.ICoastCatch<"arrival" | "rest"> = {
    holds: [
      {
        effector: { type: "hand", side: "left" },
        target: { type: "site", entity: "rail", site: "grip" },
      },
    ],
    start: "arrival",
    end: "rest",
  };
  const context = occurrence(velocity, rail);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "drift", length: arrival, fixed: true, event: false },
      { name: "arrival", length, fixed: true, event: false },
      { name: "rest", length: 0.25, fixed: true, event: false },
    ],
  });
  const base = AutoMovieMotionHumanBase.coast(context, {
    phases,
    catch: caught,
  });
  assert.equal(base.ends?.kind, "hanging");
  assert.deepEqual(base.events, [
    { name: "catch", time: arrival },
    { name: "stopped", time: stopped },
  ]);
  assert.deepEqual(base.contacts, [
    {
      part: "leftHand",
      region: "palmLeft",
      kind: "grip",
      start: arrival / phases.end,
      end: 1,
      support: { kind: "prop", subject: "rail", point: "grip" },
    },
  ]);

  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  for (const time of [1.4, arrival, 0.17, 0.89, stopped, 1.4]) {
    const current = read(time, [], undefined, context.entry.posture);
    if (time < arrival) {
      const expected = AutoMovieEngineVector3.add(
        root,
        AutoMovieEngineVector3.scale(velocity, time),
      );
      assert.ok(vclose(current.root, expected, 1e-8), "the approach is linear");
      continue;
    }
    const elapsed = Math.min(time - arrival, length);
    const angle = angularRate * elapsed * (1 - elapsed / (2 * length));
    const expected = {
      x: rail.x + radial.x,
      y: rail.y + radial.y * Math.cos(angle) - radial.z * Math.sin(angle),
      z: rail.z + radial.y * Math.sin(angle) + radial.z * Math.cos(angle),
    };
    assert.ok(
      vclose(current.root, expected, 1e-8),
      "the hinge brakes to its terminal pose",
    );
    assert.ok(
      vclose(palmOf(display(current).bones[palmIndex]!), rail, 1e-8),
      "the displayed palm stays on the rail",
    );
  }

  checkRefusal("parameter", "catch.end", () =>
    AutoMovieMotionHumanBase.coast(context, {
      phases,
      catch: { ...caught, end: "arrival" },
    }),
  );
  checkRefusal("affordance", "catch.holds", () =>
    AutoMovieMotionHumanBase.coast(occurrence(velocity, rail, true), {
      phases,
      catch: caught,
    }),
  );
  checkRefusal("reach", "catch.holds", () =>
    AutoMovieMotionHumanBase.coast(
      occurrence(velocity, { ...rail, y: rail.y + 0.03 }),
      {
        phases,
        catch: caught,
      },
    ),
  );
  checkRefusal("parameter", "catch.velocity", () =>
    AutoMovieMotionHumanBase.coast(
      occurrence(
        { ...velocity, x: 0.1 },
        { ...rail, x: rail.x + 0.1 * arrival },
      ),
      { phases, catch: caught },
    ),
  );

  function occurrence(
    linear: IAutoMovieVector3,
    position: IAutoMovieVector3,
    moves: boolean = false,
  ): IAutoMovieMotionHumanActionContext {
    const frame = { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    return motionActionContext(
      body,
      {},
      {
        posture,
        base: { kind: "airborne" },
        supports: [],
        velocity: linear,
        props: [
          {
            subject: "rail",
            frame,
            fixed: !moves,
            ...(moves ? { motion: () => frame } : {}),
            points: {
              grip: {
                point: { x: 0, y: 0, z: 0 },
                normal: { x: 0, y: 1, z: 0 },
              },
            },
          },
        ],
      },
    );
  }
}

function checkRefusal(
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
  run: () => unknown,
): void {
  const error = captureRefusal(AutoMovieMotionHumanRefusal, run);
  assert.equal(error?.kind, kind);
  assert.equal(error?.axis, axis);
}
