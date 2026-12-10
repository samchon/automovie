import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { AutoMovieMotionHumanSport } from "../../sport/AutoMovieMotionHumanSport";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { ballStrikeCaseBall } from "./internal/ballStrikeCaseBall";
import { everydayVerdicts } from "./internal/everydayVerdicts";

/*
 * Capture cases of the ball-strike family: `ball-kick`, a standing instep kick
 * of a football lying before the right foot, 0.15 m ahead of the toes, launched
 * at 20 m/s along the heading.
 *
 * It reports the support foot's slip at most 5 mm and no range-of-motion
 * overshoot; at `stroke` the kicking foot's toes' joint (the instep's middle)
 * within 15 mm of the ball's surface (the issue's foot-within-15-mm bound); and
 * no sole socket of the kicking foot below the floor by more than 10 mm at any
 * frame.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function* ballStrikeCases(
  bodies: readonly string[] = ["m-average"],
): Iterable<IMotionCaptureCase> {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const name: string = `ball-kick${bodies.length === 1 ? "" : `-${id}`}`;
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const foot: IAutoMovieVector3 =
      who.body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
    const toe: number =
      foot.z + prepareHumanFootOffset(who.body, "right", "toe")().z;
    const ball: ReturnType<typeof ballStrikeCaseBall> = ballStrikeCaseBall(
      (radius: number): IAutoMovieVector3 => ({
        x: foot.x,
        y: radius,
        z: toe + 0.15 + radius,
      }),
    );
    const { centre, radius } = ball;
    const params: IAutoMovieMotionHumanKickBall.IParams = {
      ball: "ball",
      backswing: 0.35,
      followThrough: 0.15,
      recovery: 0.45,
      speed: 20,
    };
    const performance: IAutoMovieMotionHumanPerformance.IView =
      FamilyCaseKit.perform(
        "ball",
        [{ subject: "a", body: who.body }],
        AutoMovieMotionHumanChain.subject("a").play({
          name: "kickBall",
          template: AutoMovieMotionHumanSport.kickBall,
          params,
        }).node,
        [ball.prop],
      );
    const contact: number = FamilyCaseKit.event(performance, "stroke");
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const instep: IAutoMovieVector3 = bonesOf(contact)[
      AutoMovieEngineBoneIndex.rightToes
    ]!.worldPosition;
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(who.body, "right");
    let under: number = Infinity;
    for (let t: number = 0; t <= performance.end + 1e-9; t += 1 / 24)
      for (const s of sockets(bonesOf(t))) under = Math.min(under, s.point.y);
    out.push({
      name,
      times: FamilyCaseKit.times(performance, 0.1, [[contact, "contact"]]),
      performers: [FamilyCaseKit.figure(performance, who.man)],
      targets: [{ at: centre, radius, color: 0xe0e0e0 }],
      verdicts: [
        ...everydayVerdicts.standard(performance, "a", who.body),
        everydayVerdicts.within(
          "instep on the ball at contact",
          Math.abs(
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(instep, centre),
            ) - radius,
          ),
          0.015,
          "mm",
        ),
        everydayVerdicts.within(
          "kicking foot below the floor",
          Math.max(0, -under),
          0.01,
          "mm",
        ),
      ],
    });
    // Release this body's performances before the next body is built.
    yield* out.splice(0);
  }
  yield* out;
}
