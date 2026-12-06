import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanThrowing,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Display a single-stride sports-ball delivery as played in a film.
 *
 * Scenarios:
 *
 * 1. A right-handed delivery and a left-handed delivery at a turned heading
 *    each lift the opposite ankle, plant it ahead and keep it there through
 *    release, while the rear ankle holds its original placement.
 * 2. The ball remains at its material grip through the release cue, travels
 *    through the authored world point at the stated release speed and gives
 *    the same display out of order.
 * 3. A forward point beyond the supplied speed produces a typed aim refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the displayed contacts, custody, launch, read order and range refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the public stride template through the film and checks resolved bones, ball frames, cue time and the take verdicts.
 * @evidence contracts/development/testing.md#independent-expectations Uses the authored stride and heading, the material offset in the entered wrist, the authored world point and the film contact tolerances.
 */
export async function test_motions_sport_stride_ball_display(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "tennis",
  });
  const shapes = model.shapes();
  const sphere = shapes[0];
  if (sphere?.kind !== "sphere") throw new Error("The tennis ball needs a sphere.");
  const sphereCentre: IAutoMovieVector3 = sphere.transform.position;
  const ball: IAutoMovieMotionHumanProp = {
    subject: "ball",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    affordances: model.affordances,
    shapes,
    body: model.body,
  };
  const origin: IAutoMovieVector3 = { x: 0.7, y: 0, z: -0.3 };
  const stride: number = 0.28;
  const speed: number = 5;
  const plant: number = 0.4;
  const release: number = 0.65;
  const cases: readonly IDelivery[] = [
    { side: "right", yaw: 0 },
    { side: "left", yaw: 41 },
  ];

  for (const row of cases) {
    const yaw: number = (row.yaw * Math.PI) / 180;
    const forward: IAutoMovieVector3 = {
      x: Math.sin(yaw),
      y: 0,
      z: Math.cos(yaw),
    };
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    const target: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      { ...origin, y: body.measure.chestHeight },
      forward,
      1.55,
    );
    const take: AutoMovieMotionHumanPerformance = film(row, target);
    const label: string = `${row.side} hand at ${row.yaw} degrees`;
    const [flight] = take.flights(ball.subject);
    if (flight === undefined) throw new Error(`${label} should launch the ball.`);
    TestValidator.predicate(
      `${label} launch seconds`,
      nclose(flight.launch, release, 1e-9),
    );
    TestValidator.predicate(
      `${label} planned launch speed`,
      nclose(
        AutoMovieEngineVector3.length(flight.published.velocity),
        speed,
        1e-9,
      ),
    );
    TestValidator.predicate(
      `${label} displayed launch speed`,
      nclose(
        AutoMovieEngineVector3.length(flight.projectile.velocity),
        speed,
        1e-9,
      ),
    );

    const bones: (time: number) => IAutoMovieResolvedBones = take.bones(
      "thrower",
    );
    const show: (time: number) => IAutoMovieRigidTransform = take.prop(
      ball.subject,
    );
    const lead: number = AutoMovieEngineBoneIndex[row.side === "left"
      ? "rightFoot"
      : "leftFoot"];
    const rear: number = AutoMovieEngineBoneIndex[`${row.side}Foot`];
    const hand: number = AutoMovieEngineBoneIndex[`${row.side}Hand`];
    const shoulder: number = AutoMovieEngineBoneIndex[`${row.side}UpperArm`];
    const opening: IAutoMovieResolvedBones = bones(0);
    const landed: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      opening[lead]!.worldPosition,
      forward,
      stride,
    );
    TestValidator.predicate(
      `${label} lifts the opposite ankle`,
      bones(plant / 2)[lead]!.worldPosition.y > opening[lead]!.worldPosition.y + AutoMovieEngineFilmTolerance.SITE,
    );
    for (const time of [
      plant,
      (plant + release) / 2,
      release,
      release + 0.04,
    ]) {
      const pose: IAutoMovieResolvedBones = bones(time);
      TestValidator.predicate(
        `${label} keeps the landed ankle at ${time} seconds`,
        vclose(
          pose[lead]!.worldPosition,
          landed,
          AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
      TestValidator.predicate(
        `${label} keeps the rear ankle at ${time} seconds`,
        vclose(
          pose[rear]!.worldPosition,
          opening[rear]!.worldPosition,
          AutoMovieEngineFilmTolerance.SLIP,
        ),
      );
    }
    const delivered: IAutoMovieResolvedBones = bones(release);
    const arm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      delivered[hand]!.worldPosition,
      delivered[shoulder]!.worldPosition,
    );
    const outward: number = AutoMovieEngineVector3.dot(arm, left) * (row.side === "left" ? 1 : -1);
    TestValidator.predicate(
      `${label} delivers over its own shoulder`,
      arm.y > 0 && outward > 0,
    );

    const offset: IAutoMovieVector3 = gripAt(0);
    for (const time of [plant / 2, plant, release - 1 / 240, release])
      TestValidator.predicate(`${label} keeps the material grip at ${time} seconds`,
        vclose(gripAt(time), offset, AutoMovieEngineFilmTolerance.SITE));

    const launched: IAutoMovieVector3 = centre(release);
    TestValidator.predicate(
      `${label} flies from the displayed sphere centre`,
      vclose(
        flight.projectile.origin,
        launched,
        AutoMovieEngineFilmTolerance.SITE,
      ),
    );
    const along: number = AutoMovieEngineVector3.dot(
      flight.projectile.velocity,
      forward,
    );
    const distance: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(target, launched),
      forward,
    );
    const arrival: number = release + distance / along;
    TestValidator.predicate(
      `${label} arrives in flight during the take`,
      arrival > release && arrival < Math.min(flight.end, take.end),
    );
    const shown: IAutoMovieVector3 = centre(arrival);
    TestValidator.predicate(
      `${label} reaches the world aim`,
      vclose(shown, target, AutoMovieEngineFilmTolerance.SITE),
    );
    centre(plant / 2);
    centre(0);
    TestValidator.predicate(`${label} replays the same ball and plant`,
      vclose(centre(arrival), shown, 1e-9) &&
      vclose(bones(release)[lead]!.worldPosition, delivered[lead]!.worldPosition, 1e-9));
    assertTakeClean(label, take);

    function centre(time: number): IAutoMovieVector3 {
      const frame: IAutoMovieRigidTransform = show(time);
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphereCentre),
      );
    }

    function gripAt(time: number): IAutoMovieVector3 {
      const wrist = bones(time)[hand]!;
      return AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
        AutoMovieEngineVector3.subtract(centre(time), wrist.worldPosition),
      );
    }
  }

  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => film(cases[0]!, { ...origin, y: 8, z: origin.z + 1.55 }),
  );
  TestValidator.equals(
    "unreachable world point",
    [refusal?.kind, refusal?.axis],
    ["reach", "target"],
  );

  function film(row: IDelivery, target: IAutoMovieVector3): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "stride-ball-display",
      performers: [{ subject: "thrower", body, at: origin, yaw: row.yaw,
        proficiency: { type: "level", level: "trained" } }],
      props: [{ ...ball, held: { subject: "thrower", side: row.side, site: "grip" } }],
      composition: AutoMovieMotionHumanChain.subject("thrower").play({
        name: "throwObject",
        anchor: "delivery",
        template: AutoMovieMotionHumanThrowing.strideThrow,
        params: { side: row.side, ball: ball.subject, stride, target, speed },
      }).node,
    });
  }
}

interface IDelivery {
  side: AutoMovieHumanSide;
  yaw: number;
}
