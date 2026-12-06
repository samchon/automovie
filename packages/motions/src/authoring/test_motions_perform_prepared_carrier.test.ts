import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { drivenCarrierFixture } from "../../../../tooling/test-runner/src/support/motions/fixtures/drivenCarrierFixture";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Playback publishes an independently driven carrier before fitting its hands.
 *
 * Scenarios:
 *
 * 1. A course authored in a stationary fixture's translated and turned frame
 *    reaches the expected world poses. The displayed hands keep their rigid
 *    contact offsets on both handles from the start through settling.
 *    Reading the same midpoint again reproduces its frame and hands.
 * 2. A schedule cut at the midpoint holds the carrier at the cut transform
 *    through the remainder of the film.
 * 3. A moving fixture, a path that reads its own carrier root, and two
 *    simultaneously placed paths all refuse.
 */
export async function test_motions_perform_prepared_carrier(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const prop: IAutoMovieMotionHumanProp = drivenCarrierFixture(body);
  const actor: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const yaw: (degrees: number) => IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const fixture: IAutoMovieMotionHumanProp = {
    subject: "course-marker",
    fixed: true,
    frame: { position: { x: -1, y: 0, z: 2 }, rotation: yaw(90) },
    points: {},
  };
  function stage(
    chain: AutoMovieMotionHumanChain,
    marker: IAutoMovieMotionHumanProp = fixture,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "prepared-carrier",
      performers: [actor],
      props: [prop, marker],
      composition: chain.node,
    });
  }
  function frame(share: number): IAutoMovieRigidTransform {
    return {
      position: {
        x: 0.025 * share,
        y: prop.frame.position.y,
        z: 0.36 + 0.035 * share,
      },
      rotation: yaw(10 * share),
    };
  }
  function localFrame(share: number): IAutoMovieRigidTransform {
    return {
      position: {
        x: 2 - (0.36 + 0.035 * share),
        y: prop.frame.position.y,
        z: 1 + 0.025 * share,
      },
      rotation: yaw(10 * share - 90),
    };
  }
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  const push: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject("actor")
    .play({
      name: "push",
      params: {},
      template: (
        context: IAutoMovieMotionHumanActionContext,
      ): IAutoMovieMotionHumanPrepared => {
        const phases: IAutoMovieMotionHumanPhases =
          AutoMovieMotionHumanPhases.sequence(context, {
            phases: [
              { name: "approach", length: 0.4, fixed: true },
              { name: "contact", length: 1, fixed: true },
              { name: "relax", length: 0.2, fixed: true },
            ],
          });
        const base: IAutoMovieMotionHumanPreparedPart =
          AutoMovieMotionHumanBase.entered(context, { phases });
        const over: IAutoMovieMotionHumanActionContext =
          AutoMovieMotionHumanAuthoring.over(context, [base]);
        const part: IAutoMovieMotionHumanPreparedPart =
          AutoMovieMotionHumanCustody.push(over, {
            phases,
            carrier: prop.subject,
            handles: sides.map((side) => ({ side, site: side })),
            direction: "push",
            resistance: { type: "force", newtons: 0 },
            start: "contact",
            end: "relax",
            release: "end",
            frame: { type: "root", entity: fixture.subject },
            path: [
              { time: "contact", pose: localFrame(0) },
              { time: "relax", pose: localFrame(1) },
            ],
          });
        return {
          ...AutoMovieMotionHumanAuthoring.prepare(context, {
            phases,
            base,
            parts: [part],
          }),
          interrupts: {
            pause: [
              {
                window: { start: 0, end: 1 },
                kind: "inertialize",
                entry: 0,
                blend: 0,
              },
            ],
          },
        };
      },
    });
  const playback: AutoMovieMotionHumanPerformance = stage(push);
  const bones: (t: number) => IAutoMovieResolvedBones = playback.bones("actor");
  const driven: (t: number) => IAutoMovieRigidTransform = playback.prop(
    prop.subject,
  );
  const handles: ((t: number) => IAutoMovieRigidTransform)[] = sides.map(
    (side: AutoMovieHumanSide): ((t: number) => IAutoMovieRigidTransform) =>
      playback.site(prop.subject, side),
  );
  const stand: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      props: [prop],
    },
  );
  const offsets: IAutoMovieVector3[] = sides.map(
    (side: AutoMovieHumanSide): IAutoMovieVector3 =>
      AutoMovieMotionHumanGrip.prepareAt(stand, {
        side,
        target: { type: "site", entity: prop.subject, site: side },
      })(0).goal.contact!,
  );
  function grips(t: number): IAutoMovieVector3[] {
    const shown: IAutoMovieResolvedBones = bones(t);
    return sides.map(
      (side: AutoMovieHumanSide, i: number): IAutoMovieVector3 => {
        const hand = shown[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
        return AutoMovieEngineVector3.add(
          hand.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            hand.worldRotation,
            offsets[i]!,
          ),
        );
      },
    );
  }
  const midpoint: IAutoMovieVector3[] = grips(0.9);
  // At one quarter and one half, 10u^3 - 15u^4 + 6u^5 gives these shares.
  for (const [t, share] of [
    [0.4, 0],
    [1.5, 1],
    [0.65, 0.103515625],
    [0.9, 0.5],
  ] as const) {
    const expected: IAutoMovieRigidTransform = frame(share);
    expectFrame(`carrier at ${t} s`, driven(t), expected);
    const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
      AutoMovieEngineRigidTransform.preparePoint(expected);
    for (const [i, grip] of grips(t).entries()) {
      const contact: IAutoMovieVector3 = point(
        prop.affordances![i]!.frame.translation,
      );
      TestValidator.predicate(
        `${sides[i]} material handle at ${t} s`,
        vclose(handles[i]!(t).position, contact, 1e-9),
      );
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(grip, contact),
      );
      TestValidator.predicate(
        `${sides[i]} grip follows its handle at ${t} s (gap ${distance} m, limit ${AutoMovieEngineFilmTolerance.SITE} m)`,
        distance <= AutoMovieEngineFilmTolerance.SITE,
      );
    }
  }
  TestValidator.predicate(
    "both hands replay at the midpoint",
    grips(0.9).every((point, i): boolean => vclose(point, midpoint[i]!, 1e-9)),
  );

  const cut: AutoMovieMotionHumanPerformance = stage(
    push.until({ type: "share", ratio: 0.9 / 1.6 }).play({
      name: "pause",
      params: {},
      template: (): IAutoMovieMotionHumanPrepared => preparedMotion.of([]),
    }),
  );
  expectFrame(
    "the carrier holds the cut frame",
    cut.prop(prop.subject)(1.5),
    frame(0.5),
  );

  const moving: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      stage(push, {
        ...fixture,
        motion: (t: number): IAutoMovieRigidTransform => ({
          ...fixture.frame,
          position: {
            ...fixture.frame.position,
            x: fixture.frame.position.x + 0.01 * Math.max(0, t - 1),
          },
        }),
      }),
  );
  TestValidator.equals(
    "a root without a rest certificate needs live placement",
    [moving?.kind, moving?.axis],
    ["parameter", "props.carrier.track"],
  );

  const track: IAutoMovieMotionHumanPreparedProp = {
    type: "prop",
    prop: prop.subject,
    start: 0,
    end: 1,
    position: {
      times: [0, 1],
      width: 3,
      degree: 1,
      coefficients: [0, 1, 0, 0, 0, 0],
    },
    rotation: {
      times: [0, 1],
      width: 4,
      degree: 0,
      coefficients: [0, 0, 0],
      origins: [0, 0, 0, 1],
    },
  };
  function refused(motion: IAutoMovieMotionHumanPrepared): AutoMovieMotionHumanRefusal | null {
    return captureRefusal(AutoMovieMotionHumanRefusal, () =>
      stage(
        AutoMovieMotionHumanChain.subject("actor").play({
          name: "invalid-carrier-path",
          params: {},
          template: (): IAutoMovieMotionHumanPrepared => motion,
        }),
      ),
    );
  }
  const cycle: AutoMovieMotionHumanRefusal | null = refused({
    ...preparedMotion.of([{ ...track, input: "carrier-root", source: 0 }]),
    inputs: [
      { name: "carrier-root", target: { type: "root", entity: prop.subject } },
    ],
  });
  TestValidator.equals(
    "a self-dependent path refuses at preparation",
    [cycle?.kind, cycle?.axis],
    ["parameter", "props.carrier.track"],
  );
  const overlap: AutoMovieMotionHumanRefusal | null = refused(
    preparedMotion.of([track, { ...track, start: 0.25 }]),
  );
  TestValidator.equals(
    "simultaneous paths refuse on the carrier",
    [overlap?.kind, overlap?.axis],
    ["channel", "props.carrier.track"],
  );
}

/** Compare a prepared rigid frame to an independently specified pose. */
function expectFrame(
  label: string,
  actual: IAutoMovieRigidTransform,
  expected: IAutoMovieRigidTransform,
): void {
  TestValidator.predicate(
    label,
    vclose(actual.position, expected.position, 1e-9) &&
      qclose(actual.rotation, expected.rotation, 1e-9),
  );
}
