import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the glide over a deck's accelerating sites and a straight runner path.
 *
 * Scenarios:
 * 1. The deck translates as x = 0.2t² and rolls the body by atan(0.4/g).
 *    Both displayed ankles follow their separate deck sites.
 * 2. Two worn runner sites cover two metres on the authored route.
 * 3. A curved edge follows its path and banks toward the inside.
 * 4. A speed cap below the mean speed refuses.
 */
export async function test_motions_authoring_base_glide(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const opening = motionActionContext(body, {});
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const soles = {
    left: body.surfaces.sockets.soleLeft,
    right: body.surfaces.sockets.soleRight,
  };
  const bones = body.poseResolution.prepareBones([
    soles.left.bone,
    soles.right.bone,
  ]);
  const solePoints = {
    left: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      soles.left,
    ),
    right: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      soles.right,
    ),
  };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const feet = opening.entry.feet;
  const stance: Record<"left" | "right", IAutoMovieVector3> = {
    left: { ...feet.left.ankle, y: 0 },
    right: { ...feet.right.ankle, y: 0 },
  };
  function frame(t: number): IAutoMovieRigidTransform {
    return { position: { x: 0.2 * t * t, y: 0, z: 0 }, rotation };
  }
  const deck: IAutoMovieMotionHumanProp = {
    subject: "deck",
    frame: frame(0),
    motion: frame,
    points: Object.fromEntries(
      (["left", "right"] as const).map((side) => [
        side,
        { point: stance[side], normal: { x: 0, y: 1, z: 0 } },
      ]),
    ),
  };
  const context = motionActionContext(
    body,
    {},
    { props: [deck], posture: opening.entry.posture },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "glide", length: 2, fixed: true, event: false }],
  });
  const moving = prepare(context, {
    type: "deck",
    feet: {
      left: { type: "site", entity: "deck", site: "left" },
      right: { type: "site", entity: "deck", site: "right" },
    },
  });
  for (const t of [1.5, 0.3, 1.5]) {
    const posture = moving(t);
    assert.ok(
      nclose(posture.root.x - context.entry.posture.root.x, 0.2 * t * t, 1e-8),
    );
    assert.ok(
      nclose(
        posture.roll,
        -Math.atan(0.4 / AutoMovieEngineGravity.STANDARD) * 180 / Math.PI,
        1e-4,
      ),
    );
    const shown = bones.map(display(posture));
    for (const side of ["left", "right"] as const) {
      const sole = solePoints[side](
        shown[AutoMovieEngineBoneIndex[soles[side].bone]]!,
      );
      assert.ok(
        vclose(
          sole,
          { ...stance[side], x: stance[side].x + 0.2 * t * t },
          AutoMovieEngineFilmTolerance.SITE,
        ),
      );
    }
  }
  const worn = motionActionContext(
    body,
    {},
    {
      subject: "skater",
      posture: opening.entry.posture,
      props: (["left", "right"] as const).map(
        (side): IAutoMovieMotionHumanProp => ({
          subject: side,
          frame: frame(0),
          points: {},
          worn: { subject: "skater", bone: `${side}Foot`, offset: frame(0) },
          affordances: [
            {
              id: "blade",
              kind: "surface",
              extent: null,
              frame: AutoMovieEngineTransform.of(
                AutoMovieEngineQuaternion.rotateVector(
                  AutoMovieEngineQuaternion.inverse(feet[side].rotation),
                  { x: 0, y: -feet[side].ankle.y, z: 0 },
                ),
                rotation,
              ),
            },
          ],
        }),
      ),
    },
  );
  const centre: IAutoMovieVector3 = {
    x: (feet.left.ankle.x + feet.right.ankle.x) / 2,
    y: 0,
    z: (feet.left.ankle.z + feet.right.ankle.z) / 2,
  };
  const runner = {
    type: "runner",
    feet: {
      left: { type: "site", entity: "left", site: "blade" },
      right: { type: "site", entity: "right", site: "blade" },
    },
    path: [{ ...centre, z: centre.z + 2 }],
    speed: 1.1,
    start: "start",
    end: "end",
  } as const;
  assert.ok(
    nclose(
      prepare(worn, runner)(1).root.z - worn.entry.posture.root.z,
      1,
      AutoMovieEngineFilmTolerance.SITE,
    ),
  );
  const carved = prepare(worn, {
    ...runner,
    type: "edge",
    path: [
      { ...centre, z: centre.z + 1 },
      { ...centre, x: centre.x + 1, z: centre.z + 1 },
    ],
    speed: 1.5,
  })(1);
  assert.ok(nclose(carved.yaw, 45, 0.5));
  assert.ok(carved.roll < -20, "the edge banks into the +X turn");
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    prepare(worn, { ...runner, speed: 0.5 }),
  );
  assert.equal(refused?.kind, "parameter");
  assert.equal(refused?.axis, "on.speed");

  function prepare(
    context: typeof opening,
    on: IAutoMovieMotionHumanBase.IGlideOn<string>,
  ): (t: number) => IAutoMovieMotionHumanPosture {
    const prepared = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.glide<string>(context, {
        phases,
        on,
        crouch: 15,
      }),
      parts: [],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, prepared);
    return (t: number) => read(t, [], undefined, context.entry.posture);
  }
}
