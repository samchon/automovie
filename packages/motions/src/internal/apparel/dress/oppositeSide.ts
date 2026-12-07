import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../authoring/AutoMovieMotionHumanFrame";

/**
 * The side wall the free hand takes to put a helmet on in both hands: of the
 * prop's two side holds (`hold` and `brace`), the one the holding hand does not
 * hold, the farther from that hand as the act enters; none for an item
 * without both, which is steadied on the head instead.
 */
export function oppositeSide(
  context: IAutoMovieMotionHumanActionContext<object>,
  prop: string,
  holder: AutoMovieHumanSide,
): string | undefined {
  const sites: readonly string[] = ["hold", "brace"];
  const declared: readonly IAutoMovieAffordance[] =
    context.prop(prop).prop.affordances ?? [];
  if (
    !sites.every((site: string): boolean =>
      declared.some(
        (affordance: IAutoMovieAffordance): boolean => affordance.id === site,
      ),
    )
  )
    return undefined;
  const hand: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: `${holder}Hand` },
  })(0).position;
  const far = (site: string): number =>
    AutoMovieEngineVector3.distance(
      hand,
      AutoMovieMotionHumanFrame.prepareAt(context, {
        target: { type: "site", entity: prop, site },
      })(0).position,
    );
  return far("hold") >= far("brace") ? "hold" : "brace";
}
