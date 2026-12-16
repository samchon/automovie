import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IBaseballStance } from "../../baseball/IBaseballStance";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { humanReachSocketTurn } from "../../reach-placement/humanReachSocketTurn";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { compileHumanPart } from "./compileHumanPart";

/** Layer the second hand on the admitted glove and its supporting body changes. */
export const compileFieldingArms = () => {
  type Instant = "start" | "set" | "ready" | "relax" | "end";
  type Outcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  let reach: ReturnType<typeof compileHumanPart<Instant>> | undefined;
  return function activate(
    stance: IBaseballStance,
    glove: IAutoMovieMotionHumanEffectorGoal,
    bare: IAutoMovieMotionHumanEffectorGoal,
  ): Outcome[] {
    const { phases, lowered, decisive, gloved, returnsUpright }: IBaseballStance = stance;
    reach ??= compileHumanPart<Instant>({ type: "input", operation: "reachArm", index: 0 });
    const first: Outcome = reach(lowered, phases, {
      operands: [{ type: "reachArm", props: {
        side: gloved,
        stages: [{ type: "goal", goal: glove, start: decisive, end: "relax" }],
        start: "set",
        ...(returnsUpright ? { back: "end" as const } : {}),
        shape: "flat",
      } }],
    }, undefined, [])!;
    if ("success" in first && !first.success) return [first];
    const over: IAutoMovieMotionHumanActionContext = extendHumanAuthoringContext(lowered, [
      "success" in first ? first.value : first,
    ]);
    let goal: IAutoMovieMotionHumanEffectorGoal = bare;
    // A stationary glove can be held to the half-open end. Resolve its
    // palm at the first held instant on the displayed body there, the
    // lowered stance with the glove arrived, keeping the live target on
    // refusal.
    if (!stance.catcher && !returnsUpright) {
      const time: number = phases.time(decisive);
      const shown: ReturnType<ReturnType<typeof prepareHumanBeneathObservation>> =
        prepareHumanBeneathObservation(over)(time);
      const palm: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> | undefined =
        shown.success
          ? prepareHumanFrame(over, bare.target)(
              (): IAutoMovieMotionHumanPosture => shown.value,
            ).at(time)
          : undefined;
      // The world frame keeps no socket, so it takes the socket's turn
      // here, once (`humanReachSocketTurn`).
      const socket: IAutoMovieQuaternion | undefined = humanReachSocketTurn(over, bare);
      if (palm?.success === true)
        goal = {
          ...bare,
          target: {
            type: "world",
            transform: {
              position: palm.value.position,
              rotation:
                socket === undefined
                  ? palm.value.rotation
                  : AutoMovieCoreQuaternion.multiply(palm.value.rotation, socket),
            },
          },
          track: "frozen",
        };
    }
    const second: Outcome = reach(over, phases, {
      operands: [{ type: "reachArm", props: {
        side: stance.throwing,
        stages: [{ type: "goal", goal, start: decisive, end: "relax" }],
        start: "set",
        ...(returnsUpright ? { back: "end" as const } : {}),
        shape: stance.catcher ? "fist" : "flat",
      } }],
    }, undefined, [])!;
    return [first, second];
  };
};
