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
  IAutoMovieMotionHumanPropFlight,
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

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Read the released sports ball and planted thrower through the film display.
 *
 * Scenarios:
 *
 * 1. The overarm, underarm and toss rows release at their own heights,
 *    elevations and times. A left-handed underarm delivery uses its own
 *    side of the body. The displayed ball reaches the authored target.
 * 2. The ball stays with the hand through wind-up and moves continuously
 *    into flight. The feet remain planted and reads replay out of order.
 * 3. A target above the overarm release line produces a typed reach refusal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the styled deliveries, displayed contact, read order and refusal covered.
 * @evidence contracts/development/testing.md#behavioral-verification Plays a spherical ball through the public chain and performance and reads the displayed ball and resolved body bones.
 * @evidence contracts/development/testing.md#independent-expectations Uses authored world targets, nominal style elevations, side and shoulder relations, the shared film tolerances and sampled displayed positions.
 */
export async function test_motions_sport_styled_ball_display(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const model = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "tennis",
  });
  const shapes = model.shapes();
  const sphere = shapes[0];
  if (sphere?.kind !== "sphere") throw new Error("The tennis ball needs a sphere.");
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
  const cases: readonly ICase[] = [
    {
      style: "overarm",
      side: "right",
      release: 0.65,
      elevation: 20,
      above: true,
    },
    {
      style: "underarm",
      side: "left",
      release: 0.60,
      elevation: 40,
      above: false,
    },
    { style: "toss", side: "right", release: 0.50, elevation: 50, above: false },
  ];
  const target: IAutoMovieVector3 = {
    x: 0,
    y: body.measure.chestHeight,
    z: 1.45,
  };
  function film(row: ICase, point: IAutoMovieVector3): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "styled-ball-display",
      performers: [{ subject: "thrower", body, at: { x: 0, y: 0, z: 0 }, yaw: 0,
        proficiency: { type: "level", level: "trained" } }],
      props: [{ ...ball, held: { subject: "thrower", side: row.side, site: "grip" } }],
      composition: AutoMovieMotionHumanChain.subject("thrower").play({
        name: "throwObject",
        anchor: "delivery",
        template: AutoMovieMotionHumanThrowing.throwBall,
        params: { ball: ball.subject, style: row.style, side: row.side, target: point },
      }).node,
    });
  }

  for (const row of cases) {
    const take: AutoMovieMotionHumanPerformance = film(row, target);
    const [flight]: readonly IAutoMovieMotionHumanPropFlight.IFlight[] =
      take.flights(ball.subject);
    if (flight === undefined) throw new Error(`${row.style} should launch the ball.`);
    TestValidator.predicate(
      row.style + " release time",
      nclose(flight.launch, row.release, 1e-9),
    );
    const show: (time: number) => IAutoMovieRigidTransform = take.prop(
      ball.subject,
    );
    function centre(t: number): IAutoMovieVector3 {
      const frame: IAutoMovieRigidTransform = show(t);
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          sphere!.transform.position,
        ),
      );
    }
    const bones: ReturnType<typeof take.bones> = take.bones("thrower");
    const hand: number = AutoMovieEngineBoneIndex[`${row.side}Hand`];
    const shoulder: number = AutoMovieEngineBoneIndex[`${row.side}UpperArm`];
    const pose = bones(row.release);
    const wrist: IAutoMovieVector3 = pose[hand]!.worldPosition;
    const upper: IAutoMovieVector3 = pose[shoulder]!.worldPosition;
    TestValidator.predicate(row.style + " uses its own shoulder and height",
      (wrist.y > upper.y) === row.above &&
      (row.side === "left" ? wrist.x > upper.x : wrist.x < upper.x));
    for (const foot of [AutoMovieEngineBoneIndex.leftFoot, AutoMovieEngineBoneIndex.rightFoot])
      TestValidator.predicate(row.style + " stance",
        AutoMovieEngineVector3.distance(bones(0)[foot]!.worldPosition, pose[foot]!.worldPosition) <=
          AutoMovieEngineFilmTolerance.SLIP);

    function heldOffset(t: number): IAutoMovieVector3 {
      const wrist = bones(t)[hand]!;
      return AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
        AutoMovieEngineVector3.subtract(centre(t), wrist.worldPosition),
      );
    }
    TestValidator.predicate(row.style + " keeps its material grip",
      AutoMovieEngineVector3.distance(heldOffset(0), heldOffset(row.release / 2)) <=
        AutoMovieEngineFilmTolerance.SITE);

    const h: number = 1 / 240;
    const p: IAutoMovieVector3 = centre(row.release);
    const a: IAutoMovieVector3 = centre(row.release + h);
    const b: IAutoMovieVector3 = centre(row.release + 2 * h);
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(a, p), 3),
        AutoMovieEngineVector3.subtract(b, a),
      ),
      1 / (2 * h),
    );
    const before: IAutoMovieVector3 = centre(row.release - h);
    const extrapolated: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      before,
      AutoMovieEngineVector3.scale(velocity, h),
    );
    TestValidator.predicate(
      row.style + " joins the grip and flight",
      AutoMovieEngineVector3.distance(extrapolated, p) <= AutoMovieEngineFilmTolerance.JUMP,
    );
    const elevation: number = Math.atan2(velocity.y, Math.hypot(velocity.x, velocity.z)) * 180 / Math.PI;
    TestValidator.predicate(
      row.style + " displayed launch elevation",
      nclose(elevation, row.elevation, 0.1),
    );
    const arrival: number = row.release + (target.z - p.z) / velocity.z;
    const shown: IAutoMovieVector3 = centre(arrival);
    TestValidator.predicate(
      row.style + " reaches the authored target",
      AutoMovieEngineVector3.distance(shown, target) <= 0.01,
    );
    centre(row.release / 2);
    centre(0);
    TestValidator.predicate(
      row.style + " replays the same displayed ball",
      vclose(centre(arrival), shown, 1e-9),
    );
  }

  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => film(cases[0]!, { ...target, y: 5 }),
  );
  TestValidator.equals(
    "unreachable elevation",
    [refusal?.kind, refusal?.axis],
    ["reach", "target"],
  );
}

interface ICase {
  style: AutoMovieMotionHumanThrowing.IStyledThrow["style"];
  side: AutoMovieHumanSide;
  release: number;
  elevation: number;
  above: boolean;
}
