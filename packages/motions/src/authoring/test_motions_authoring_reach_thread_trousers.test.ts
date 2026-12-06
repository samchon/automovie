import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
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
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * A seated foot passes the waistband and its own cuff on the held cloth.
 *
 * Scenarios:
 * 1. A deformed pair of shorts accepts one foot while the other foot and seat
 *    stay in place. The heel and toe cross the two material planes in order.
 * 2. The waistband vertex stays on the assistant's actual gripping hand.
 * 3. The same garment with a cuff narrower than the foot refuses passage.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both physical openings and the retained support.
 * @evidence contracts/development/testing.md#behavioral-verification Reads displayed garment and bones through Performance.
 * @evidence contracts/development/testing.md#independent-expectations Uses the sewn fixture's planes, surface loops and posed sockets without reading the fitted track.
 */
export async function test_motions_authoring_reach_thread_trousers(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const wearer: IAutoMovieMotionHumanPerformer = {
    subject: "wearer",
    body,
    at: ZERO,
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const sit = {
    name: "seat",
    params: {},
    template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
      const measured = AutoMovieMotionHumanBase.prepareSeating(context, {
        seat: {
          at: {
            x: 0,
            y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
            z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
          },
          yaw: 0,
          depth: 0.45,
        },
      });
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "sitting", length: measured.end, fixed: true, event: false },
        ],
      });
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: measured.part,
        parts: [],
      });
    },
  };
  const seatedFilm: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "held shorts",
      performers: [wearer],
      props: [],
      composition: AutoMovieMotionHumanChain.subject(wearer.subject).play(sit).node,
    },
  );
  const start: number = seatedFilm.end;
  const rest: IAutoMovieResolvedBones = seatedFilm.bones(wearer.subject)(start);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.mean([
    socket(rest, body, "heelLeft"),
    socket(rest, body, "toeLeft"),
  ]);
  const hip: IAutoMovieVector3 = rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition;
  const knee: IAutoMovieVector3 = rest[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition;
  const ankle: IAutoMovieVector3 = rest[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
  const vector: typeof AutoMovieEngineVector3 = AutoMovieEngineVector3;
  const thigh: number = vector.distance(hip, knee);
  const shank: number = vector.distance(knee, ankle);
  const length: number = thigh + shank;
  const rimHalf: number = 0.165;
  const footTop: number = Math.max(...body.colliders.segments
    .filter(({ bone }): boolean => bone === "leftFoot" || bone === "leftToes")
    .flatMap(({ bone, offset, rotation, shapes }): number[] => {
      const displayed = rest[AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone]]!;
      const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
        AutoMovieEngineRigidTransform.bone(displayed),
      )({ position: offset, rotation });
      return shapes.map((shape): number => AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(frame).max.y);
    }));
  const lift: number = Math.max(
    0.24,
    footTop + rimHalf - centre.y + AutoMovieEngineFilmTolerance.SITE,
  );
  // Keep the final ankle inside the measured reach. The material's upper
  // waist leaves room for the shin to rise above the cuff.
  const span: number = length * 0.89;
  const finalAnkle: IAutoMovieVector3 = {
    ...ankle,
    y: ankle.y + lift,
    z: hip.z + Math.sqrt(span ** 2 - (ankle.y + lift - hip.y) ** 2 - (ankle.x - hip.x) ** 2),
  };
  const axis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const cuffPlane: IAutoMovieVector3 = vector.addScaled(
    vector.add(finalAnkle, vector.subtract(centre, ankle)),
    axis,
    -body.measure.footLength * 0.56,
  );
  const waistPlane: IAutoMovieVector3 = vector.addScaled(
    cuffPlane,
    axis,
    -0.085,
  );
  const ready: number = 0.65;
  const opening: number = ready + 0.31;
  const crossing: number = opening + 0.34;
  const finish: number = crossing + 0.34;
  const end: number = start + finish + 0.09;
  const neutral: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance(
    {
      seed: "held shorts",
      performers: [wearer],
      props: [],
      composition: { type: "sequence", parts: [] },
    },
  );
  const restGrip: IAutoMovieVector3 = socket(
    neutral.bones(wearer.subject)(0),
    body,
    "gripRight",
  );

  function fixture(cuffHalf: number): ITrouserFixture {
    const x: number = centre.x + rimHalf;
    const point = (at: IAutoMovieVector3, width: number, height: number): IAutoMovieVector3 =>
      ({ ...vector.addScaled(at, up, height), x: width });
    const ring = (at: IAutoMovieVector3, upperRoom: number): IAutoMovieVector3[] => [
      point(at, x - 2 * rimHalf, -rimHalf),
      point(at, x, -rimHalf),
      point(at, x + 2 * rimHalf, -rimHalf),
      point(at, x + 2 * rimHalf, rimHalf + upperRoom),
      point(at, x, rimHalf + upperRoom),
      point(at, x - 2 * rimHalf, rimHalf + upperRoom),
    ];
    const split: IAutoMovieVector3 = vector.mean([waistPlane, cuffPlane]);
    const waistRoom: number = body.measure.thighRadius + (3 * body.measure.ankleHeight) / 4;
    // Keep the held upper waistband open through its fold. The fabric then
    // tapers to the original cuff as the shin comes down toward the foot.
    const positions: IAutoMovieVector3[] = [
      ...ring(waistPlane, waistRoom),
      ...ring(split, waistRoom),
    ];
    const legs: readonly [number, number][] = [
      [centre.x, cuffHalf],
      [centre.x + 2 * rimHalf + 0.035, rimHalf],
    ];
    // Carry the remaining headroom down the upper taper. Changing the cuff
    // symmetrically leaves the staged crossing and cuff plane fixed.
    const cuffHeight: number = rimHalf + body.measure.footBreadth / 3;
    for (const [centreX, half] of legs)
      positions.push(
        point(cuffPlane, centreX - half, -cuffHeight),
        point(cuffPlane, centreX + half, -cuffHeight),
        point(cuffPlane, centreX + half, cuffHeight),
        point(cuffPlane, centreX - half, cuffHeight),
      );
    const indices: number[] = [];
    function sew(first: readonly number[], next: readonly number[]): void {
      for (const [i, vertex] of first.entries()) {
        const after: number = (i + 1) % first.length;
        indices.push(
          vertex,
          first[after]!,
          next[after]!,
          vertex,
          next[after]!,
          next[i]!,
        );
      }
    }
    sew([0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]);
    sew([6, 7, 10, 11], [12, 13, 14, 15]);
    sew([7, 8, 9, 10], [16, 17, 18, 19]);
    const holding: IAutoMovieVector3 = positions[5]!;
    const holder: IAutoMovieMotionHumanPerformer = {
      ...wearer,
      subject: "helper",
      at: AutoMovieEngineVector3.subtract(holding, restGrip),
    };
    const seam: IAutoMovieVector3 = positions[15]!;
    const guide: IAutoMovieMotionHumanProp = {
      subject: "cuff-guide",
      frame: { position: seam, rotation: IDENTITY },
      points: {},
      motion: (t: number): IAutoMovieRigidTransform => ({
        position: vector.addScaled(
          seam,
          up,
          0.05 * Math.min(1, Math.max(0, (t - start) / (ready + 0.5))),
        ),
        rotation: IDENTITY,
      }),
    };
    const anchors: IAutoMovieSoftAnchor[] = positions.map((_, particle: number): IAutoMovieSoftAnchor => ({
      id: `seam-${particle}`, particle, position: null,
      ...(particle === 5 ? {
        binding: { kind: "actor-bone", actor: holder.subject, bone: "rightHand", offset: body.surfaces.sockets.gripRight.point },
      } : particle === 15 ? {
        binding: { kind: "node", node: guide.subject, offset: ZERO },
      } : {}),
    }));
    return {
      holder,
      guide,
      prop: {
        subject: "shorts",
        frame: { position: ZERO, rotation: IDENTITY },
        points: {},
        soft: {
          type: "indexed-cloth",
          version: 1,
          id: "shorts",
          units: "meter",
          rest: positions.flatMap(({ x, y, z }): number[] => [x, y, z]),
          mass: positions.map((): number => 0.015),
          indices,
          anchors,
          rims: { waist: 5, leftCuff: 12, rightCuff: 16 },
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
            maxSteps: 256,
          },
        },
      },
    };
  }

  function play(
    { holder, prop, guide }: ITrouserFixture,
    source?: AutoMovieMotionHumanPerformance,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "held shorts", performers: [wearer, holder], props: [prop, guide],
      composition: AutoMovieEngineComposition.parallel(
        AutoMovieMotionHumanChain.subject(holder.subject).play({
          name: "hold", params: {},
          template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
            const phases = AutoMovieMotionHumanPhases.sequence(context, {
              phases: [{ name: "hold", length: end, fixed: true, event: false }],
            });
            return AutoMovieMotionHumanAuthoring.prepare(context, {
              phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [],
            });
          },
        }).node,
        AutoMovieMotionHumanChain.subject(wearer.subject).play(sit).play({
          name: "thread", params: {},
          template(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
            const phases = AutoMovieMotionHumanPhases.sequence(context, {
              phases: [
                { name: "approach", length: ready, fixed: true, event: false },
                { name: "ready", length: opening - ready, fixed: true, event: false },
                { name: "opening", length: crossing - opening, fixed: true, event: false },
                { name: "cuff", length: finish - crossing, fixed: true, event: false },
                { name: "clear", length: 0.09, fixed: true, event: false },
              ],
            });
            return AutoMovieMotionHumanAuthoring.prepare(context, {
              phases, base: AutoMovieMotionHumanBase.entered(context, { phases }),
              parts: source === undefined ? [] : [AutoMovieMotionHumanReach.thread(context, {
                phases, times: { opening: "opening", clear: "clear" }, limb: "leftLeg",
                garment: prop.subject, opening: "waist",
                material: {
                  ready: "ready", end: source.end,
                  trouser: {
                    cuff: "leftCuff", crossing: "cuff", particles: source.soft(prop.subject),
                  },
                },
              })],
            });
          },
        }).node,
      ),
    });
  }

  const shorts: ITrouserFixture = fixture(rimHalf);
  const film: AutoMovieMotionHumanPerformance = play(shorts, play(shorts));
  const show = film.bones(wearer.subject);
  const guide = film.bones(shorts.holder.subject);
  const waistRim = film.softRim(shorts.prop.subject, "waist");
  const cuffRim = film.softRim(shorts.prop.subject, "leftCuff");
  const cloth = shorts.prop.soft;
  assert.ok(cloth !== undefined && !("lattice" in cloth));
  const readCloth = film.soft(shorts.prop.subject);
  const leg = body.colliders.segments
    .filter(({ bone }): boolean => bone === "leftLowerLeg" || bone === "leftFoot" || bone === "leftToes")
    .map(({ bone, offset, rotation, shapes }) => ({
      bone: bone as AutoMovieHumanoidBone,
      local: { position: offset, rotation },
      distances: shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance),
    }));
  const target: number = AutoMovieEngineFilmTolerance.SITE;
  const check: string[] = [];
  const before: IAutoMovieResolvedBones = show(start + ready);
  const after: IAutoMovieResolvedBones = show(start + finish);
  const signed = (point: IAutoMovieVector3, plane: IAutoMovieVector3): number =>
    vector.dot(vector.subtract(point, plane), axis);
  if (signed(socket(before, body, "toeLeft"), waistPlane) >= 0) check.push("the toe crossed before ready");
  if (signed(socket(after, body, "heelLeft"), cuffPlane) <= 0) check.push("the heel did not clear the cuff");
  for (const [time, plane] of [
    [opening, waistPlane],
    [crossing, cuffPlane],
  ] as const) {
    const bones: IAutoMovieResolvedBones = show(start + time);
    const foot: IAutoMovieVector3 = AutoMovieEngineVector3.mean([
      socket(bones, body, "toeLeft"),
      socket(bones, body, "heelLeft"),
    ]);
    if (!nclose(signed(foot, plane), 0, target)) check.push(`foot centre misses its opening at ${time}`);
  }
  for (const time of [
    ready / 2,
    ready,
    opening,
    (opening + crossing) / 2,
    crossing,
    finish,
    finish + 0.09,
  ]) {
    const t: number = start + time;
    const bones: IAutoMovieResolvedBones = show(t);
    if (!vclose(socket(bones, body, "heelRight"), socket(rest, body, "heelRight"), target) ||
      !vclose(socket(bones, body, "seat"), socket(rest, body, "seat"), target))
      check.push(`the seated support moves at ${t}`);
    if (!vclose(waistRim(t)[0]!, socket(guide(t), body, "gripRight"), target))
      check.push(`the holder loses the waistband at ${t}`);
    const heel: IAutoMovieVector3 = socket(bones, body, "heelLeft");
    const toe: IAutoMovieVector3 = socket(bones, body, "toeLeft");
    for (const rim of [waistRim(t), cuffRim(t)]) {
      for (const [i, first] of rim.entries()) {
        const last: IAutoMovieVector3 = rim[(i + 1) % rim.length]!;
        const gap: number = AutoMovieEngineMath.segmentSegmentDistance(
          heel,
          toe,
          first,
          last,
        );
        if (gap < body.measure.footBreadth / 2 - AutoMovieEngineFilmTolerance.RIGID)
          check.push(`the displayed foot intersects a material rim at ${t}`);
      }
    }

    const positions: number[] = readCloth(t);
    const particles: IAutoMovieVector3[] = cloth.mass.map((_, index) => ({
      x: positions[index * 3]!,
      y: positions[index * 3 + 1]!,
      z: positions[index * 3 + 2]!,
    }));
    for (const segment of leg) {
      const displayed = bones[AutoMovieEngineBoneIndex[segment.bone]]!;
      const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
        AutoMovieEngineRigidTransform.bone(displayed),
      )(segment.local);
      for (const prepareDistance of segment.distances) {
        const distance = prepareDistance(frame);
        for (let i: number = 0; i < cloth.indices.length; i += 3) {
          const a: IAutoMovieVector3 = particles[cloth.indices[i]!]!;
          const b: IAutoMovieVector3 = particles[cloth.indices[i + 1]!]!;
          const c: IAutoMovieVector3 = particles[cloth.indices[i + 2]!]!;
          const middle: IAutoMovieVector3 = vector.mean([a, b, c]);
          const gap: number = Math.min(
            distance(a, b),
            distance(b, c),
            distance(c, a),
            distance(middle, middle),
          );
          if (gap < -AutoMovieEngineFilmTolerance.RIGID)
            check.push(`${segment.bone} intersects displayed cloth face ${i / 3} at ${t} s`);
        }
      }
    }
  }
  if (!cuffRim(start + crossing).some((point, i) =>
    AutoMovieEngineVector3.distance(point, cuffRim(0)[i]!) > 0.03))
    check.push("the material cuff did not deform");
  assert.deepEqual(check, []);

  const narrow: ITrouserFixture = fixture(0.025);
  assert.throws(() => play(narrow, play(narrow)), (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.kind === "affordance" && error.axis === "opening");
}

function socket(
  bones: IAutoMovieResolvedBones,
  body: IAutoMovieMotionHumanBody,
  name: AutoMovieHumanoidSocket,
): IAutoMovieVector3 {
  const site = body.surfaces.sockets[name];
  const bone = bones[AutoMovieEngineBoneIndex[site.bone]]!;
  return AutoMovieEngineRigidTransform.preparePoint(AutoMovieEngineRigidTransform.bone(bone))(
    site.point,
  );
}

interface ITrouserFixture {
  holder: IAutoMovieMotionHumanPerformer;
  guide: IAutoMovieMotionHumanProp;
  prop: IAutoMovieMotionHumanProp;
}

const IDENTITY: IAutoMovieRigidTransform["rotation"] = { ...ZERO, w: 1 };
