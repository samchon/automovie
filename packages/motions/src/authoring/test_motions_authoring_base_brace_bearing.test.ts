import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBalance,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanHandFrame,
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
 * Verify loaded palm bearings on independently named wall surfaces over a brace.
 *
 * Scenarios:
 * 1. Both soles keep the lowered stagger while both palms hold their own wall
 *    pads from set through the hold, with each palm bearing its distal arm mass.
 * 2. A point-only pad or a fixture without a stationary interval refuses.
 */
export async function test_motions_authoring_base_brace_bearing(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {});
  const set: number = 0.8;
  const phases = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      { name: "approach", length: set, fixed: true, event: false },
      { name: "hold", length: 0.7, fixed: true, event: false },
    ],
  });
  const base = AutoMovieMotionHumanBase.brace(entry, { phases, time: "hold" });
  const bare = AutoMovieMotionHumanAuthoring.prepare(entry, {
    phases,
    base,
    parts: [],
  });
  const braced = AutoMovieMotionHumanEvaluator.prepareRead(body, bare)(
    set,
    [],
    undefined,
    entry.entry.posture,
  );
  const display = AutoMovieMotionHumanPosture.prepareDisplay(
    body,
    entry.entry.pose,
  );
  const bracedBones = body.poseResolution.resolveMap(display(braced));
  const sternum = body.surfaces.regions.sternum;
  const chest: IAutoMovieVector3 = AutoMovieEngineKinematics
    .prepareResolveAutoMovieHumanoidSurfacePoint(sternum)(
      bracedBones[AutoMovieEngineBoneIndex[sternum.bone]]!,
    );

  // The wall stands 25 mm ahead of the brace's raised palms at the set key.
  const depth: number =
    chest.z + 0.55 * (body.measure.upperArm + body.measure.forearm) + 0.025;
  const normal: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const padSize: number = 0.16;
  const pads = sides.map((side) => ({
    side,
    id: `${side}Pad`,
    point: {
      x: chest.x + (side === "left" ? 1 : -1) * body.measure.shoulderHalfWidth,
      y: chest.y,
      z: depth,
    },
  }));
  const wall: IAutoMovieMotionHumanProp = {
    subject: "wall",
    fixed: true,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: Object.fromEntries(pads.map(({ id, point }) => [id, { point, normal }])),
    affordances: pads.map(({ id, point }) => ({
      id,
      kind: "surface",
      extent: null,
      width: padSize,
      depth: padSize,
      // +X points up along the wall and +Y points out toward the performer.
      frame: AutoMovieEngineTransform.of(point, { x: -0.5, y: -0.5, z: 0.5, w: 0.5 }),
    })),
  };
  const targets: NonNullable<IAutoMovieMotionHumanBase.IBrace["palms"]> = {
    left: { prop: wall.subject, site: "leftPad" },
    right: { prop: wall.subject, site: "rightPad" },
  };
  const context: IAutoMovieMotionHumanActionContext = onStage(wall, true);
  const supported = AutoMovieMotionHumanBase.brace(context, {
    phases,
    time: "hold",
    palms: targets,
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: supported,
    parts: [],
  });
  assert.ok(
    nclose(motion.events.find(({ name }) => name === "set")!.time, set),
  );
  const plants = motion.contacts.filter(({ kind }) => kind === "plant");
  for (const side of sides)
    assert.ok(plants.some(({ part, support, start, end }) =>
      part === `${side}Foot` && support.kind === "ground" &&
      start <= set / motion.end && end === 1,
    ));
  const bearings = motion.contacts.filter(({ kind }) => kind === "bear");
  assert.equal(bearings.length, pads.length);
  for (const { side, id } of pads) {
    const window = bearings.find(({ part }) => part === `${side}Hand`);
    assert.ok(window);
    assert.deepEqual(window.support, {
      kind: "prop",
      subject: wall.subject,
      point: id,
      carries: false,
    });
    assert.ok(nclose(window.start * motion.end, set));
    assert.equal(window.end, 1);
    assert.ok(window.material);
    assert.equal(window.material.bone, `${side}Hand`);
    assert.ok(window.material.clearance >= -AutoMovieEngineFilmTolerance.RIGID);
    assert.ok(window.material.clearance <= AutoMovieEngineFilmTolerance.SITE);
    assert.ok(Math.abs(window.material.point.x) <= padSize / 2);
    assert.ok(Math.abs(window.material.point.z) <= padSize / 2);
    const mass = body.massModel.segments
      .filter(({ bone }) => bone === `${side}LowerArm` || bone === `${side}Hand`)
      .reduce((sum, segment) => sum + segment.mass, 0);
    assert.ok(nclose(window.load ?? -1, mass / body.massModel.mass, 1e-12));
  }

  const inputs = motion.inputs.map(({ target, delay }) => ({
    sample: AutoMovieMotionHumanFrame.prepareSample(context, { target }),
    delay: delay ?? 0,
  }));
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const support = AutoMovieMotionHumanBalance.prepareSupport(context);
  const centre = AutoMovieMotionHumanBalance.prepareCentre(context);
  const hull = AutoMovieEngineMath.prepareConvexHull2D();
  const soles = [body.surfaces.sockets.soleLeft, body.surfaces.sockets.soleRight]
    .map((site) => ({
      index: AutoMovieEngineBoneIndex[site.bone],
      point: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(site),
    }));
  const palms = pads.map(({ side, point }) => ({
    side,
    point,
    read: AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      side,
      "palm",
      "flat",
    ),
  }));
  const opposed: number = -Math.cos(
    (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
  );
  for (const t of [set, (set + motion.end) / 2, motion.end - 1e-6]) {
    const posture: IAutoMovieMotionHumanPosture = read(
      t,
      inputs.map(({ sample, delay }) => sample(t - delay)),
      undefined,
      context.entry.posture,
    );
    assert.ok(
      posture.root.y < context.entry.posture.root.y,
      `pelvis lowers at ${t} s`,
    );
    assert.ok(AutoMovieEngineMath.preparePointInHull(
      hull(support({ posture }).points),
    )(centre({ posture }).centre));
    const pose: IAutoMoviePose = display(posture);
    const bones = body.poseResolution.resolveMap(pose);
    for (const { index, point } of soles) {
      assert.ok(
        vclose(
          point(bones[index]!),
          point(bracedBones[index]!),
          AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
    }
    for (const palm of palms) {
      const shown: IAutoMovieMotionHumanHand.IFrame = palm.read(pose);
      const gap: number = Math.hypot(
        shown.point.x - palm.point.x,
        shown.point.y - palm.point.y,
      );
      assert.ok(
        gap <= AutoMovieEngineFilmTolerance.SITE,
        `${palm.side} palm bears on its pad at ${t} s (gap ${gap} m)`,
      );
      assert.ok(AutoMovieEngineVector3.dot(shown.normal, normal) <= opposed);
      assert.ok(Math.abs(shown.point.x - palm.point.x) <= padSize / 2);
      assert.ok(Math.abs(shown.point.y - palm.point.y) <= padSize / 2);
      assert.ok(
        shown.point.z - palm.point.z <= AutoMovieEngineFilmTolerance.RIGID,
      );
    }
  }

  const pointOnly: IAutoMovieMotionHumanProp = {
    ...wall,
    affordances: wall.affordances!.map((pad) =>
      pad.id === targets.left.site
        ? { id: pad.id, kind: "surface", extent: null, frame: pad.frame }
        : pad,
    ),
  };
  for (const refused of [onStage(pointOnly, true), onStage(wall, false)]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanBase.brace(refused, {
        phases,
        time: "hold",
        palms: targets,
      }),
    );
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "palms.left");
  }

  function onStage(
    fixture: IAutoMovieMotionHumanProp,
    stationary: boolean,
  ): IAutoMovieMotionHumanActionContext {
    const placed: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture: entry.entry.posture,
        pose: entry.entry.pose,
        props: [fixture],
      },
    );
    return {
      ...placed,
      prop: (subject) => ({
        ...placed.prop(subject),
        restsThrough: (end) => stationary && end <= set + 0.7,
      }),
    };
  }
}
