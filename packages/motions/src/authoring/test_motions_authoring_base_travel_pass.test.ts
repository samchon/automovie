import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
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
import { TestValidator } from "@nestia/e2e";

import { humanFrameTurn } from "../internal/reference-frames/humanFrameTurn";
import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A travel that passes a frame at an instant (`ITravel.pass`) stands on that
 * frame at that instant, holding still on it from its first leg's arrival, and
 * walks on from it to its target; `route` with `pass` measures the same two
 * legs.
 *
 * On a trained m-average performer standing at the origin facing +Z, a route to
 * a frame 1.6 m ahead and 0.4 m to the left turned 20 degrees, passing a frame
 * 0.8 m ahead turned 10 degrees:
 *
 * Scenarios:
 *
 * 1. The route's legs: the first is the route to the passed frame alone, and the
 *    two sum to its `seconds`.
 * 2. Laid out as the first leg plus a hold of 0.3 s up to the passed instant and
 *    the second leg after it, the travel stands the ankles' midpoint on the
 *    passed frame's floor point at that instant, holds the very posture of the
 *    first leg's arrival over the hold, and arrives on the target's floor
 *    point.
 * 3. A passed instant earlier than the first leg's arrival is refused with
 *    `parameter` (axis `pass.at`).
 */
export async function test_motions_authoring_base_travel_pass(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const passed: IAutoMovieVector3 = { x: 0, y: 0, z: 0.8 };
  const arrival: IAutoMovieVector3 = { x: 0.4, y: 0, z: 1.6 };
  const pass: IAutoMovieMotionFrameTarget = frame(passed, 10);
  const target: IAutoMovieMotionFrameTarget = frame(arrival, 20);

  // 1. The legs.
  const routed: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, { target, pass });
  const alone: IAutoMovieMotionHumanBase.IRouted =
    AutoMovieMotionHumanBase.route(context, { target: pass });
  const legs: readonly number[] = routed.legs ?? [];
  TestValidator.predicate(
    `the first leg is the route to the passed frame (${legs[0]} s against ${alone.duration} s) and the legs sum to the route's ${routed.duration} s`,
    legs.length === 2 &&
      nclose(legs[0]!, alone.duration, 1e-9) &&
      nclose(legs[0]! + legs[1]!, routed.duration, 1e-9),
  );

  // 2. The travel.
  function laid(hold: number): {
    posture(time: number): IAutoMovieMotionHumanPosture;
    at: number;
    landed: number;
  } {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "walk", length: legs[0]! + hold, fixed: true },
        { name: "on", length: legs[1]!, fixed: true },
        { name: "rest", length: 0.4, still: true },
      ],
    });
    const base = AutoMovieMotionHumanBase.travel(context, {
      target,
      phases,
      start: "walk",
      end: "rest",
      pass: { target: pass, time: "on" },
    });
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [],
    });
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    return {
      posture: (time) => read(time, [], undefined, context.entry.posture),
      at: phases.time("on"),
      landed: phases.time("walk") + legs[0]!,
    };
  }
  const { posture, at, landed } = laid(HOLD);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const ankles = body.poseResolution.prepareBones(["leftFoot", "rightFoot"]);
  function feet(sample: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    const bones = ankles.map(display(sample));
    return AutoMovieEngineVector3.prepareLerp(
      bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
    )(0.5);
  }
  const standing: IAutoMovieMotionHumanPosture = posture(at);
  TestValidator.predicate(
    "at the passed instant the ankles' midpoint stands on the passed frame",
    nclose(feet(standing).x, passed.x, 1e-9) &&
      nclose(feet(standing).z, passed.z, 1e-9),
  );
  TestValidator.predicate(
    "the hold keeps the first leg's arrival",
    [0.25, 0.5, 0.75].every(
      (share: number): boolean =>
        JSON.stringify(posture(landed + share * HOLD)) ===
        JSON.stringify(posture(landed)),
    ),
  );
  const end: IAutoMovieVector3 = feet(posture(at + legs[1]!));
  TestValidator.predicate(
    "the second leg arrives on the target's floor point",
    nclose(end.x, arrival.x, 1e-9) && nclose(end.z, arrival.z, 1e-9),
  );

  // 3. Too early.
  const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => laid(-0.2),
  );
  TestValidator.predicate(
    "a passed instant before the first leg's arrival is refused on pass.at",
    refusal?.kind === "parameter" && refusal.axis === "pass.at",
  );
}

/** The still hold on the passed frame before walking on, seconds. */
const HOLD: number = 0.3;

/** A world frame on the floor at a point, turned about +Y by degrees. */
function frame(
  position: IAutoMovieVector3,
  heading: number,
): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: humanFrameTurn(heading) },
  };
}
