import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareHumanFootSockets } from "../../internal/foot-support/prepareHumanFootSockets";

export namespace prepareStepLocomotionTurn {
  /** Verify the existing stride continuation against the displayed cut pose. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    first: IAutoMovieVector3 | undefined,
    opening: number,
  ): (plan: IAutoMovieMotionHumanActionPlan) => void {
    const { body, entry }: IAutoMovieMotionHumanActionContext = context;
    admitStepMovingOpening(opening);
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
      entry.velocity.linear,
    );
    if (first === undefined || AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.horizontal(AutoMovieEngineVector3.subtract(first, entry.posture.root)),
      velocity,
    ) <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "entry",
        value: "moving",
        reason: "the first leg does not continue in the direction of the displayed travel",
        fix: "start along the incoming travel before the corner or enter the turn from rest",
      });
    const plants: AutoMovieHumanSide[] = SIDES.filter(
      (side): boolean => entry.feet[side].planted,
    );
    if (plants.length === 0)
      fail("support", "airborne", "the moving cut needs a displayed ground plant");
    const before: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      entry.pose,
    );
    const anchors: readonly IAnchor[] = plants.map((side): IAnchor => {
      const part: IAnchor["part"] = `${side}Foot`;
      const support: IAutoMovieMotionHumanEntryState.ISupport | undefined = entry.supports.find((one): boolean =>
        one.part === part && one.support.kind === "ground" && (one.kind === "plant" || one.kind === "pivot"),
      );
      if (support === undefined)
        return fail("support", part, "the displayed foot has no declared ground bearing");
      const sockets: ReturnType<typeof prepareHumanFootSockets> = prepareHumanFootSockets(body, side);
      const visible: IAutoMovieMotionHumanFoot.ISocket[] = sockets(before);
      const contact: IAutoMovieMotionHumanFoot.ISocket = support.kind === "pivot"
        ? visible.find(({ socket }): boolean => socket === "ball")!
        : visible.reduce((lower, next): IAutoMovieMotionHumanFoot.ISocket => next.point.y < lower.point.y ? next : lower);
      return { part, sockets, contact };
    });
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    return (plan): void => {
      const shown: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
        display(plan.posture(0)),
      );
      for (const bone of ["hips", "leftFoot", "rightFoot"] as const) {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const entered: IAutoMovieVector3 = before[index]!.worldPosition;
        const fitted: IAutoMovieVector3 = shown[index]!.worldPosition;
        const jump: number = AutoMovieEngineVector3.distance(fitted, entered);
        if (jump > AutoMovieEngineFilmTolerance.JUMP)
          fail(
            "entry",
            bone,
            `the fitted gait jumps ${jump.toFixed(4)} m at the displayed cut (limit ${AutoMovieEngineFilmTolerance.JUMP} m, vertical change ${(fitted.y - entered.y).toFixed(4)} m)`,
          );
      }
      for (const { part, sockets, contact } of anchors) {
        const window: IAutoMovieMotionHumanContactWindow | undefined = plan.contacts.find((one): boolean =>
          one.part === part && one.start === 0 && one.end > 0 &&
          (one.kind === "plant" || one.kind === "pivot") && one.support.kind === "ground",
        );
        if (window === undefined)
          return fail("support", part, "the fitted gait drops the entered floor contact at the cut");
        const opening: IAutoMovieVector3 = sockets(shown).find(
          ({ socket }): boolean => socket === contact.socket,
        )!.point;
        if (AutoMovieEngineVector3.distance(opening, contact.point) > AutoMovieEngineFilmTolerance.SLIP)
          fail("support", part, "the fitted gait moves the displayed floor contact at the cut");
      }
    };
  }

  /** Place a continuing gait at the cut itself, with no hold in front of it. */
  export function admitStepMovingOpening(opening: number): void {
    if (opening !== 0)
      fail("start", opening, "a moving gait cannot wait at its displayed cut pose");
  }

  /** One incoming foot's carried material point and its displayed reader. */
  interface IAnchor {
    part: "leftFoot" | "rightFoot";
    sockets: ReturnType<typeof prepareHumanFootSockets>;
    contact: IAutoMovieMotionHumanFoot.ISocket;
  }

  /** A failed join names the missing support or the discontinuous bone. */
  function fail(axis: string, value: unknown, reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "cut",
      axis,
      value,
      reason,
      fix: "cut on a shared ground stance and continue directly from the cut second",
    });
  }

  /** Both sides of the gait's displayed foot support. */
  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
}
