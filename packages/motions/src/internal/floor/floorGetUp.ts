import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGetUp,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { IRiseStage } from "./IRiseStage";
import { RISE_ROUTES } from "./RISE_ROUTES";
import { cutsFrom } from "./cutsFrom";
import { prepareFloorBase } from "./prepareFloorBase";

/** Rises through the stances that lead from the entry to standing. */
export function floorGetUp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGetUp.IParams>,
): ReturnType<typeof prepare> {
  const { from, pattern, lead, manner }: IAutoMovieMotionHumanGetUp.IParams =
    context.params;
  const route: readonly IRiseStage[] =
    from === "low"
      ? RISE_ROUTES.rotation.slice(3)
      : from === "prone"
        ? RISE_ROUTES.rotation.slice(1)
        : from === "seated"
          ? RISE_ROUTES.symmetric
          : RISE_ROUTES[pattern ?? "symmetric"];
  return prepare(context, {
    timing: {
      phases: [
        { name: "rising", length: route[0]!.length, event: false },
        ...route.map(({ event }: IRiseStage, index: number) => ({
          name: event,
          length: route[index + 1]?.length ?? 0,
        })),
      ],
      manner,
    },
    operands: [
      AutoMovieMotionHumanBase.getUp({
        start: "rising",
        route: route.map(
          ({ stage, event }: IRiseStage): IAutoMovieMotionHumanBase.IRiseStage<string> => ({
            stage,
            time: event,
          }),
        ),
        lead: AutoMovieMotionHumanDominance.foot(context, lead),
      }),
    ],
    decisive: "standing",
    interrupts: cutsFrom("standing"),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("support");
