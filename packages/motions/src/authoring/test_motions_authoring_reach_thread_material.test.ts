import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePlanarGeometry,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMoviePlanarPoint,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * An independently held opening moves across the sleeve passage's own clock.
 *
 * Scenarios:
 * 1. A wearer enters at a nonzero film offset and the displayed hand crosses
 *    a held material rim deformed by its moving edge at the off-grid cue.
 * 2. The rim keeps its grip vertex on the holder's displayed hand.
 * 3. A physical rim too narrow for the hand refuses before playback.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the posed passage and its refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Composes Reach through Performance and compares the displayed hand with the simulated hole at the film cue.
 * @evidence contracts/development/testing.md#independent-expectations Uses the fixture's known plane, physical triangles and fixed hand attachment rather than the planner's opening measurement.
 */
export async function test_motions_authoring_reach_thread_material(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const wearer: IAutoMovieMotionHumanPerformer = {
    subject: "wearer",
    body,
    at: origin,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const rest: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "sleeve",
      performers: [wearer],
      props: [],
      composition: { type: "sequence", parts: [] },
    },
  );
  const restBones: IAutoMovieResolvedBones = rest.bones(wearer.subject)(0);
  const shoulder: IAutoMovieVector3 = restBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
  const centre: IAutoMovieVector3 = {
    x: shoulder.x + 0.07,
    y: shoulder.y - 0.24,
    z: shoulder.z + 0.29,
  };
  const offset: number = 0.45;
  const crossing: number = offset + 0.53 + 0.21;
  const end: number = offset + 0.53 + 0.21 + 0.24;

  function fixture(width: number, height: number): IMaterialFixture {
    const positions: IAutoMovieVector3[] = [1, 1.55].flatMap(
      (scale: number): IAutoMovieVector3[] => [
        {
          x: centre.x - scale * width,
          y: centre.y - scale * height,
          z: centre.z,
        },
        {
          x: centre.x + scale * width,
          y: centre.y - scale * height,
          z: centre.z,
        },
        {
          x: centre.x + scale * width,
          y: centre.y + scale * height,
          z: centre.z,
        },
        {
          x: centre.x - scale * width,
          y: centre.y + scale * height,
          z: centre.z,
        },
      ],
    );
    const point: IAutoMovieVector3 = positions[1]!;
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      grip(restBones, body, "right"),
    );
    const holder: IAutoMovieMotionHumanPerformer = {
      ...wearer,
      at,
      subject: "holder",
    };
    const corner: IAutoMovieVector3 = positions[3]!;
    const guide: IAutoMovieMotionHumanProp = {
      subject: "seam-guide",
      frame: { position: corner, rotation: { ...origin, w: 1 } },
      points: {},
      motion: (t: number): IAutoMovieRigidTransform => ({
        position: {
          ...corner,
          y: corner.y - height * 0.85 * Math.min(1, t / end),
        },
        rotation: { ...origin, w: 1 },
      }),
    };
    const anchors: IAutoMovieSoftAnchor[] = positions.map((_, particle: number): IAutoMovieSoftAnchor => {
      if (particle === 1) return {
        id: "holding-hand", particle, position: null,
        binding: { kind: "actor-bone", actor: holder.subject, bone: "rightHand", offset: body.surfaces.sockets.gripRight.point },
      };
      if (particle === 3) return {
        id: "moving-seam", particle, position: null,
        binding: { kind: "node", node: guide.subject, offset: origin },
      };
      return { id: `staging-${particle}`, particle, position: null };
    });
    const prop: IAutoMovieMotionHumanProp = {
      subject: "sleeve",
      frame: { position: origin, rotation: { ...origin, w: 1 } },
      points: {},
      soft: {
        type: "indexed-cloth",
        version: 1,
        id: "sleeve-ring",
        units: "meter",
        rest: positions.flatMap(({ x, y, z }): number[] => [x, y, z]),
        mass: positions.map((): number => 0.015),
        indices: [
          0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0,
        ],
        rims: { sleeve: 1 },
        anchors,
        states: [],
        colliders: [],
        wind: null,
        selfCollision: false,
        solver: {
          fixedStepDuration: 0.04,
          gravity: { x: 0, y: -2, z: 0 },
          drag: 0.06,
          iterations: 4,
          stretchCompliance: 0.006,
          referenceSpeed: 0.025,
          maxSteps: 64,
        },
      },
    };
    return { prop, holder, guide };
  }

  function place(
    { prop, holder, guide }: IMaterialFixture,
    source?: AutoMovieMotionHumanPerformance,
  ): AutoMovieMotionHumanPerformance {
    const rim = source?.softRim(prop.subject, "sleeve");
    const wait = (context: IAutoMovieMotionHumanActionContext, length: number): IAutoMovieMotionHumanPrepared => {
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "wait", length, fixed: true, event: false }],
      });
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: AutoMovieMotionHumanBase.entered(context, { phases }),
        parts: [],
      });
    };
    return new AutoMovieMotionHumanPerformance({
      seed: "sleeve", performers: [wearer, holder], props: [prop, guide],
      composition: AutoMovieEngineComposition.parallel(
        AutoMovieMotionHumanChain.subject(holder.subject).play({
          name: "keep", params: {},
          template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => wait(context, end),
        }).node,
        AutoMovieMotionHumanChain.subject(wearer.subject).play({
          name: "before", params: {},
          template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => wait(context, offset),
        }).play({
          name: "pass", params: {},
          template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
            const phases = AutoMovieMotionHumanPhases.sequence(context, {
              phases: [
                { name: "approach", length: 0.53, fixed: true, event: false },
                { name: "ready", length: 0.21, fixed: true, event: false },
                { name: "opening", length: 0.24, fixed: true, event: false },
                { name: "clear", length: 0.05, fixed: true, event: false },
              ],
            });
            return AutoMovieMotionHumanAuthoring.prepare(context, {
              phases, base: AutoMovieMotionHumanBase.entered(context, { phases }),
              parts: rim === undefined ? [] : [AutoMovieMotionHumanReach.thread(context, {
                phases, times: { opening: "opening", clear: "clear" },
                limb: "leftArm", garment: prop.subject, opening: "sleeve",
                material: { ready: "ready", end: source!.end, read: rim },
              })],
            });
          },
        }).node,
      ),
    });
  }

  const garment: IMaterialFixture = fixture(0.14, 0.10);
  const staged = place(garment);
  const source = staged.softRim(garment.prop.subject, "sleeve");
  const played: AutoMovieMotionHumanPerformance = place(garment, staged);
  const rim = played.softRim(garment.prop.subject, "sleeve");
  const show = played.bones(wearer.subject);
  const land: IAutoMovieVector3 = grip(show(crossing), body, "left");
  const points: IAutoMovieVector3[] = rim(crossing);
  const initial: IAutoMovieVector3[] = rim(0);
  const centroid: IAutoMoviePlanarPoint = AutoMovieEnginePlanarGeometry.outlineCentroid(
    points,
  );
  const early: IAutoMoviePlanarPoint = AutoMovieEnginePlanarGeometry.outlineCentroid(
    rim(crossing - offset),
  );
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  const findings: string[] = [];
  const change: number = Math.max(
    ...points.map((point, index) => AutoMovieEngineVector3.distance(point, initial[index]!)),
  );
  if (change < 0.04) findings.push(`material vertex travel was only ${change} m`);
  const separation: number = Math.hypot(
    centroid.x - early.x,
    centroid.y - early.y,
  );
  if (separation <= tolerance) findings.push(`action and film clocks separate the rim by only ${separation} m`);
  const miss: number = AutoMovieEngineVector3.distance(land, {
    ...centroid,
    z: centre.z,
  });
  if (miss > tolerance) findings.push(`posed grip missed the material centre by ${miss} m`);
  const before: number = grip(show(offset + 0.53), body, "left").z - centre.z;
  const after: number = grip(show(end), body, "left").z - centre.z;
  if (before >= -0.05 || after <= 0.05) findings.push(`posed grip spans ${before} to ${after} m from the plane`);
  const holding = played.bones(garment.holder.subject);
  for (const time of [end, crossing, offset + 0.53]) {
    const boundary: IAutoMovieVector3[] = rim(time);
    const placed: readonly IAutoMovieVector3[] = source(time);
    if (!vclose(boundary[0]!, grip(holding(time), body, "right"), tolerance))
      findings.push(`holding hand lost material contact at ${time} s`);
    const bones: IAutoMovieResolvedBones = show(time);
    const wrist: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
    const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition;
    const finger: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.leftMiddleDistal]!.worldPosition;
    for (const [i, first] of boundary.entries()) {
      if (!vclose(first, placed[i]!, tolerance)) findings.push(`material vertex ${i} changed at ${time} s`);
      const last: IAutoMovieVector3 = boundary[(i + 1) % boundary.length]!;
      const give: number = AutoMovieEngineFilmTolerance.RIGID;
      const forearm: number = AutoMovieEngineMath.segmentSegmentDistance(
        elbow,
        wrist,
        first,
        last,
      );
      const hand: number = AutoMovieEngineMath.segmentSegmentDistance(
        wrist,
        finger,
        first,
        last,
      );
      if (forearm < body.measure.forearmRadius - give) findings.push(`forearm clearance ${forearm} m at ${time} s`);
      if (hand < body.measure.handBreadth / 2 - give) findings.push(`hand clearance ${hand} m at ${time} s`);
    }
  }
  assert.deepEqual(findings, []);

  const narrow: IMaterialFixture = fixture(0.025, 0.018);
  const tight = place(narrow);
  assert.throws(() => place(narrow, tight), (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "affordance" &&
    error.axis === "opening" && typeof error.value === "number");
}

/** Read the displayed grip socket independently of the Reach target. */
function grip(bones: IAutoMovieResolvedBones, body: IAutoMovieMotionHumanBody, side: "left" | "right"): IAutoMovieVector3 {
  const hand = bones[side === "left"
    ? AutoMovieEngineBoneIndex.leftHand
    : AutoMovieEngineBoneIndex.rightHand]!;
  const point: IAutoMovieVector3 = body.surfaces.sockets[side === "left"
    ? "gripLeft"
    : "gripRight"].point;
  return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(hand))(
    point,
  );
}

interface IMaterialFixture {
  prop: IAutoMovieMotionHumanProp;
  holder: IAutoMovieMotionHumanPerformer;
  guide: IAutoMovieMotionHumanProp;
}
