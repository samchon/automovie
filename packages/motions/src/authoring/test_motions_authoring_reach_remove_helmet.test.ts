import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWork,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";
import { ZERO } from "../internal/reference-frames/ZERO";

/**
 * Both free hands close on the displayed helmet at the wear boundary.
 *
 * Scenarios:
 * 1. Both carrying contacts start together and the displayed prop lifts from
 *    its contact with the crown, maintaining its attitude and fitted grips.
 * 2. The shell and digits clear, and both grips keep one shell after the
 *    independent course ends.
 * 3. Stale wear, an out-of-order clock, and an obstructed shell refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the two material sites, the wear transition and the retained carry.
 * @evidence contracts/development/testing.md#behavioral-verification Use the public reach in a real film and observe both displayed grips, the prop and the wear history.
 * @evidence contracts/development/testing.md#independent-expectations The authored clock gives one capture instant, the measured seat axis fixes the translation, and displayed solids and retained hand offsets bound the gaps.
 */
export async function test_motions_authoring_reach_remove_helmet(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { subject: ACTOR },
  );
  const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(entry, {
    target: { type: "site", site: "crown" },
  })(0);
  const stage: IAutoMovieMotionHumanProp = wardrobeTemplatePlanFixtures.stagedWardrobeHelmet(
    crown,
  );
  const wear = stage.affordances!.find(({ id }): boolean => id === "wear")!;
  const seated: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareParent({
    position: wear.frame.translation,
    rotation: wear.frame.rotation,
  })({
    position: crown.position,
    rotation: AutoMovieEngineQuaternion.multiply(crown.rotation, { x: 0, y: 0, z: 1, w: 0 }),
  });
  const head = body.poseResolution.prepareBones(["head"]).map(
    entry.entry.pose,
  )[AutoMovieEngineBoneIndex.head]!;
  const helmet: IAutoMovieMotionHumanProp = {
    ...stage,
    worn: {
      subject: ACTOR,
      bone: "head",
      offset: AutoMovieEngineRigidTransform.prepareRelative(
        AutoMovieEngineRigidTransform.bone(head),
      )(seated),
    },
  };
  const input = {
    prop: helmet.subject,
    wear: "wear",
    direction: "off",
  } as const;
  const observations: {
    reader?: IAutoMovieMotionHumanPropReader;
    holds?: IAutoMovieMotionHumanActionContext["entry"]["holds"];
  } = {};
  const work: IAutoMovieMotionHumanWork[] = [];
  function place(prop: IAutoMovieMotionHumanProp): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "remove a staged helmet",
      performers: [{
        subject: ACTOR, body, at: ZERO, yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [prop],
      composition: AutoMovieMotionHumanChain.subject(ACTOR).play({
        name: "remove-helmet", anchor: "remove-helmet", params: {},
        template: (base: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
          const context: IAutoMovieMotionHumanActionContext = {
            ...base, work: (item: IAutoMovieMotionHumanWork): void => { work.push(item); },
          };
          const measured = AutoMovieMotionHumanReach.measureOverHead(context, input);
          assert.ok(0 < measured.placed && measured.placed < measured.lifted);
          assert.ok(measured.lifted < measured.release);
          const phases = AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "approach", length: 1, fixed: true, event: false },
              { name: "capture", length: 1, fixed: true, event: false },
              { name: "clear", length: 0.5, fixed: true, event: false },
              { name: "carry", length: 0.5, fixed: true, event: false },
            ],
          });
          const props = { ...input, phases, times: { placed: "capture", lifted: "clear", release: "carry" } } as const;
          const reversed = captureRefusal(AutoMovieMotionHumanRefusal, () =>
            AutoMovieMotionHumanReach.overHead(context, {
              ...props, times: { ...props.times, lifted: "capture" },
            }),
          );
          assert.equal(reversed?.axis, "times");

          const beforePreparation: number = work.length;
          const removal: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.overHead(context, props);
          const prepared: readonly IAutoMovieMotionHumanWork[] = work.slice(beforePreparation);
          assert.equal(prepared.filter(({ operation }): boolean => operation === "fitHumanLimb").length, 8);
          assert.equal(prepared.filter(({ operation }): boolean => operation === "closeHumanGrip").length, 2);
          return AutoMovieMotionHumanAuthoring.prepare(context, {
            phases, base: AutoMovieMotionHumanBase.entered(context, { phases }), parts: [removal],
          });
        },
      }).play({
        name: "observe-carried-helmet", params: {},
        template: (context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared => {
          observations.reader = context.prop(helmet.subject);
          observations.holds = context.entry.holds;
          const stale = captureRefusal(AutoMovieMotionHumanRefusal, () =>
            AutoMovieMotionHumanReach.measureOverHead({
              ...context, entry: { ...context.entry, holds: {} },
            }, input),
          );
          assert.equal(stale?.axis, "wear");
          return preparedMotion.of([]);
        },
      }).node,
    });
  }

  const blocked: IAutoMoviePhysicalShape = {
    kind: "sphere",
    id: "blocked-cavity",
    material: "plastic",
    radius: 0.05,
    transform: {
      position: wear.frame.translation,
      rotation: stage.frame.rotation,
    },
  };
  const collider: IAutoMovieMotionHumanColliders.ISegment = body.colliders.segments.find(
    ({ bone }): boolean => bone === "head",
  )!;
  const headFrame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
    AutoMovieEngineRigidTransform.bone(head),
  )({ position: collider.offset, rotation: collider.rotation });
  assert.ok(collider.shapes.some((shape): boolean =>
    AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, blocked)(headFrame, seated) <
      -AutoMovieEngineFilmTolerance.RIGID,
  ), "the obstructing insert intersects the displayed head at the fitted seat");
  const obstructed = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    place({ ...helmet, shapes: [...helmet.shapes!, blocked] }),
  );
  assert.equal(obstructed?.kind, "reach", obstructed?.message);
  assert.equal(obstructed?.axis, "prop");

  const film: AutoMovieMotionHumanPerformance = place(helmet);
  const action: string = "remove-helmet";
  const capture: number = film.time({ of: action, event: "capture" });
  const clear: number = film.time({ of: action, event: "lifted" });
  const carried: number = film.time({ of: action, event: "carried" });
  assert.equal(capture, 1);
  assert.equal(clear, 2);
  assert.equal(carried, 2.5);
  const segment = film.segments(ACTOR).find(
    ({ name }): boolean => name === action,
  )!;
  assert.deepEqual(segment.motion.wears, []);
  const grips = segment.motion.contacts.filter(
    (contact): contact is IAutoMovieMotionHumanPreparedContact & { support: { kind: "prop" } } =>
      contact.kind === "grip" && contact.support.kind === "prop" && contact.support.subject === helmet.subject,
  );
  assert.equal(grips.length, 2);
  for (const [side, site] of SIDES) {
    const grip = grips.find(({ part }): boolean => part === `${side}Hand`);
    assert.ok(grip);
    assert.equal(segment.offset + grip.start * segment.motion.end, capture);
    assert.equal(grip.support.point, site);
    assert.equal(grip.support.carries, true);
    assert.equal(observations.holds?.[side], helmet.subject);
  }

  const before: number = capture - 1e-5;
  const after: number = capture + 1e-5;
  const reader: IAutoMovieMotionHumanPropReader | undefined = observations.reader;
  assert.ok(reader);
  assert.deepEqual(reader.wearerAt?.(before), { subject: ACTOR, bone: "head" });
  assert.equal(reader.wearerAt?.(capture), undefined);
  assert.equal(reader.wearerAt?.(after), undefined);
  assert.equal(reader.holderAt?.(after)?.subject, ACTOR);
  assert.equal(reader.holderAt?.(segment.end + 1e-5)?.subject, ACTOR);

  const prepared: number = work.length;
  assert.ok(prepared > 0);
  const show: (t: number) => IAutoMovieRigidTransform = film.prop(
    helmet.subject,
  );
  const bones: (t: number) => IAutoMovieResolvedBones = film.bones(ACTOR);
  const registered: IAutoMovieRigidTransform = show(capture);
  assert.ok(vclose(registered.position, seated.position, SITE));
  assert.ok(qclose(registered.rotation, seated.rotation, 1e-6));
  assert.ok(vclose(show(before).position, registered.position, 1e-6));
  assert.ok(vclose(show(after).position, registered.position, 1e-6));
  const raised: IAutoMovieRigidTransform = show(clear);
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    crown.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const rise: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    raised.position,
    registered.position,
  );
  const height: number = AutoMovieEngineVector3.dot(rise, up);
  assert.ok(height >= 0.12, "the helmet's 12 cm cavity clears the crown");
  assert.ok(vclose(rise, AutoMovieEngineVector3.scale(up, height), SITE));
  const mid: number = (capture + clear) / 2;
  assert.ok(
    vclose(
      show(mid).position,
      AutoMovieEngineVector3.prepareLerp(registered.position, raised.position)(
        0.5,
      ),
      1e-6,
    ),
  );

  const closing: IAutoMovieResolvedBones = bones(capture);
  const local = SIDES.map(([side, id]) => {
    const site = helmet.affordances!.find((site): boolean => site.id === id)!;
    const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
      closing[AutoMovieEngineBoneIndex[`${side}Hand`]]!,
    );
    const wall: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(registered)(
      site.frame.translation,
    );
    return {
      side,
      id,
      point: AutoMovieEngineRigidTransform.prepareLocalPoint(wrist)(wall),
      site: site.frame.translation,
      rotation: AutoMovieEngineRigidTransform.prepareRelative(registered)(wrist).rotation,
    };
  });
  for (const t of [
    segment.end + 1e-5,
    mid,
    capture,
    clear,
    capture + 0.25,
    carried,
    mid,
  ]) {
    const shell: IAutoMovieRigidTransform = show(t);
    const shown: IAutoMovieResolvedBones = bones(t);
    assert.ok(qclose(shell.rotation, seated.rotation, 1e-6));
    if (t >= clear) assert.ok(vclose(shell.position, raised.position, SITE));
    for (const { side, id, point, site, rotation } of local) {
      const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
        shown[AutoMovieEngineBoneIndex[`${side}Hand`]]!,
      );
      const material: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(shell)(
        site,
      );
      const hand: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(wrist)(
        point,
      );
      assert.ok(
        vclose(material, hand, SITE),
        `${side} grip slips off ${id} at ${t} s`,
      );
      assert.ok(
        AutoMovieEngineQuaternion.angle(
          wrist.rotation, AutoMovieEngineQuaternion.multiply(shell.rotation, rotation),
        ) * 180 / Math.PI <= AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
        `${side} grip turns away from ${id} at ${t} s`,
      );
    }
    checkClearance(body, shown, helmet, shell, t === capture, t >= clear);
  }
  assert.equal(work.length, prepared);
}

/** Compare each displayed head or digit collider against the actual shell. */
function checkClearance(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  helmet: IAutoMovieMotionHumanProp,
  shell: IAutoMovieRigidTransform,
  captured: boolean,
  lifted: boolean,
): void {
  const nearest: Record<AutoMovieHumanSide, number> = {
    left: Infinity,
    right: Infinity,
  };
  for (const segment of body.colliders.segments) {
    const { bone }: IAutoMovieMotionHumanColliders.ISegment = segment;
    const head: boolean = bone === "head";
    if (!head && !/^(left|right)(Thumb|Index|Middle|Ring|Little)/.test(bone))
      continue;
    const side: AutoMovieHumanSide = bone.startsWith("left") ? "left" : "right";
    const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(
      AutoMovieEngineRigidTransform.bone(bones[AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone]]!),
    )({ position: segment.offset, rotation: segment.rotation });
    for (const shape of segment.shapes)
      for (const rigid of helmet.shapes!) {
        const gap: number = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, rigid)(
          frame,
          shell,
        );
        const bound: number = head && lifted
          ? 0
          : -AutoMovieEngineFilmTolerance.RIGID;
        assert.ok(gap >= bound, `${bone} and ${rigid.id} have gap ${gap} m`);
        if (head && captured && rigid.id === "shell")
          assert.ok(Math.abs(gap) <= 1e-6, `the shell starts against the crown, gap ${gap} m`);
        if (!head && rigid.id === (side === "left" ? "brace-bar" : "hold-bar"))
          nearest[side] = Math.min(nearest[side], gap);
      }
  }
  for (const [side, site] of SIDES)
    assert.ok(nearest[side] <= SITE, `${side} digits miss ${site} by ${nearest[side]} m`);
}

const ACTOR: string = "wearer";
const SITE: number = AutoMovieEngineFilmTolerance.SITE;
const SIDES: readonly (readonly [AutoMovieHumanSide, string])[] = [
  ["left", "brace"],
  ["right", "hold"],
];
