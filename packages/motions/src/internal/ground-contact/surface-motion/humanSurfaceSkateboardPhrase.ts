import { skateboardPhraseLaw } from "../../surface-board/skateboardPhraseLaw";
import { prepareSwungArms } from "../../../carrier/internal/prepareSwungArms";

/*
 * Push, pop, land and recover on an authored skateboard track.
 */
export const humanSurfaceSkateboardPhrase: typeof skateboardPhraseLaw = {
  ...skateboardPhraseLaw,
  plan: (
    context: Parameters<typeof skateboardPhraseLaw.plan>[0],
  ) =>
    prepareSwungArms(
      skateboardPhraseLaw.plan(context),
      context.body,
    ),
};
