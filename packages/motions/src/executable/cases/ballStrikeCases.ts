import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanTemplate,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFootball } from "../../sport/AutoMovieMotionHumanFootball";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { ballStrikeCaseBall } from "./internal/ballStrikeCaseBall";
import { everydayVerdicts } from "./internal/everydayVerdicts";

const TEMPLATE:
  | IAutoMovieMotionHumanTemplate<IAutoMovieMotionHumanKickBall.IParams>
  | undefined = AutoMovieMotionHumanFootball.kickBall;

/*
 * Capture cases of the ball-strike family: `ball-kick`, a standing instep kick
 * of a 0.11 m ball lying before the right foot, 0.15 m ahead of the toes.
 *
 * It reports the support foot's slip at most 5 mm and no range-of-motion
 * overshoot; at `stroke` the kicking foot's instep socket within 15 mm of the
 * ball's surface (the issue's foot-within-15-mm bound); and
 * no sole socket of the kicking foot below the floor by more than 10 mm at any
 * frame.
 * Parameter bodies: The sweep bodies; `m-average` when absent.
 * Returns: The cases.
 */
export function ballStrikeCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  const out: IMotionCaptureCase[] = [];
  for (const id of bodies) {
    const name: string = `ball-kick${bodies.length === 1 ? "" : `-${id}`}`;
    if (TEMPLATE === undefined) {
      out.push(
        FamilyCaseKit.refused(name, "kickBall has no prepared template"),
      );
      continue;
    }
    const who: FamilyCaseKit.IBody = FamilyCaseKit.body(id);
    const radius: number = 0.11;
    const foot: IAutoMovieVector3 =
      who.body.rest[AutoMovieEngineBoneIndex.rightFoot]!;
    const toe: number =
      foot.z + prepareHumanFootOffset(who.body, "right", "toe")().z;
    const centre: IAutoMovieVector3 = {
      x: foot.x,
      y: radius,
      z: toe + 0.15 + radius,
    };
    const params: IAutoMovieMotionHumanKickBall.IParams = {
      ball: "ball",
      footSpeed: 12,
    };
    const performance: IAutoMovieMotionHumanPerformance.IView =
      FamilyCaseKit.perform(
        "ball",
        [{ subject: "a", body: who.body }],
        AutoMovieMotionHumanChain.subject("a").play({
          name: "kickBall",
          template: TEMPLATE,
          params,
        }).node,
        [ballStrikeCaseBall(centre, radius)],
      );
    const contact: number = FamilyCaseKit.event(performance, "stroke");
    const bonesOf: ReturnType<typeof performance.bones> =
      performance.bones("a");
    const foot: IAutoMovieResolvedBone = bonesOf(contact)[
      AutoMovieEngineBoneIndex.rightFoot
    ]!;
    const instep: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
      position: foot.worldPosition,
      rotation: foot.worldRotation,
    })(who.body.surfaces.sockets.instepRight.point);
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
  }
  return out;
}
