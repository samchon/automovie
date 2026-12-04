import { HumanSurfaceBoard } from "../../../carrier/internal/HumanSurfaceBoard";
import { prepareSwungArms } from "../../../carrier/internal/prepareSwungArms";

/*
 * Push, pop, land and recover on an authored skateboard track.
 */
export const humanSurfaceSkateboardPhrase: typeof HumanSurfaceBoard.skateboardPhrase = {
  ...HumanSurfaceBoard.skateboardPhrase,
  plan: (
    context: Parameters<typeof HumanSurfaceBoard.skateboardPhrase.plan>[0],
  ) =>
    prepareSwungArms(
      HumanSurfaceBoard.skateboardPhrase.plan(context),
      context.body,
    ),
};
