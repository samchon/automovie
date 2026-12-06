import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Play physical particle grips and named rims through the performance entry.
 *
 * Scenarios:
 * 1. A named material grip holds its chosen vertex even when another is closer.
 * 2. Both grips deliver hand load only while holding, and rim reads follow the
 *    same material cycle in either seek order with independent output records.
 * 3. An unknown rim, unavailable particle and out-of-contact particle refuse.
 * 4. An indexed cloth cannot claim the two endpoints of a lattice model cord.
 */
export async function test_motions_perform_indexed_soft_prop(): Promise<void> {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const dt: number = 0.125;
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body: await humanFixtureBody("m-average"),
    at: zero,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  function place(
    prop?: IAutoMovieMotionHumanProp,
    particle?: number,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "indexed-soft-prop",
      performers: [actor],
      props: prop === undefined ? [] : [prop],
      composition: AutoMovieMotionHumanChain.subject(actor.subject).play({
        name: "handle",
        params: {},
        template(context: IAutoMovieMotionHumanActionContext) {
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "wait", length: dt, fixed: true, event: false },
              { name: "close", length: 2 * dt, fixed: true, event: false },
              { name: "release", length: dt, fixed: true, event: false },
            ],
          });
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base: AutoMovieMotionHumanBase.entered(context, { phases }),
            parts:
              prop === undefined
                ? []
                : [
                    AutoMovieMotionHumanGrip.soft(context, {
                      phases,
                      prop: prop.subject,
                      side: "left",
                      time: "close",
                      end: "release",
                      ...(particle === undefined ? {} : { particle }),
                    }),
                  ],
          });
        },
      }).node,
    });
  }
  const hand = place().bones(actor.subject)(dt)[
    AutoMovieEngineBoneIndex.leftHand
  ]!;
  const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    hand.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(
      hand.worldRotation,
      actor.body.surfaces.sockets.gripLeft.point,
    ),
  );
  const cloth: IAutoMovieMotionHumanProp = {
    subject: "garment",
    frame: { position: zero, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    soft: {
      type: "indexed-cloth",
      version: 1,
      id: "material",
      units: "meter",
      rest: [
        socket.x - 0.001,
        socket.y,
        socket.z,
        socket.x + 0.003,
        socket.y,
        socket.z,
        socket.x,
        socket.y - 0.04,
        socket.z,
      ],
      mass: [0.01, 0.01, 0.01],
      indices: [0, 1, 2],
      rims: { waist: 1 },
      solver: {
        fixedStepDuration: dt,
        gravity: zero,
        drag: 0,
        iterations: 3,
        stretchCompliance: 0.001,
        referenceSpeed: 0.025,
        maxSteps: 4,
      },
      anchors: [],
      states: [],
      colliders: [],
      wind: null,
      selfCollision: false,
    },
  };
  const named: AutoMovieMotionHumanPerformance = place(cloth, 1);
  const nearest: AutoMovieMotionHumanPerformance = place(cloth);
  const read: (t: number) => number[] = named.soft(cloth.subject);
  const closest: (t: number) => number[] = nearest.soft(cloth.subject);
  assert.ok(vclose(vertex(read(dt), 1), socket, 1e-9));
  assert.ok(vclose(vertex(closest(dt), 0), socket, 1e-9));
  assert.ok(!vclose(vertex(closest(dt), 1), socket, 1e-4));

  const load: (t: number) => IAutoMovieVector3 =
    named.softLoad(cloth.subject, actor.subject, "left");
  assert.ok(AutoMovieEngineVector3.length(load(dt)) > 0);
  assert.ok(vclose(load(3 * dt), zero, 1e-12));
  const rim: (t: number) => IAutoMovieVector3[] = named.softRim(
    cloth.subject,
    "waist",
  );
  for (const time of [4 * dt, dt / 2, 2 * dt, 0, dt, 2 * dt]) {
    const points: IAutoMovieVector3[] = rim(time);
    const expected: number[] = read(time);
    assert.equal(points.length, 3);
    for (const [index, particle] of [1, 2, 0].entries())
      assert.ok(vclose(points[index]!, vertex(expected, particle), 1e-12));
  }
  rim(dt)[0]!.x += 1;
  assert.ok(vclose(rim(dt)[0]!, socket, 1e-9));

  assert.throws(
    () => named.softRim(cloth.subject, "cuff"),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "rim",
  );
  assert.throws(
    () => place(cloth, 99).soft(cloth.subject),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "particle",
  );
  assert.throws(
    () => place(cloth, 2).soft(cloth.subject),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === "particle",
  );
  assert.throws(
    () =>
      place({ ...cloth, softSpan: { owner: "frame", id: "span" } }).soft(
        cloth.subject,
      ),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "softSpan",
  );
}

/** Read one particle from the packed coordinates. */
function vertex(positions: number[], particle: number): IAutoMovieVector3 {
  const index: number = 3 * particle;
  return {
    x: positions[index]!,
    y: positions[index + 1]!,
    z: positions[index + 2]!,
  };
}
