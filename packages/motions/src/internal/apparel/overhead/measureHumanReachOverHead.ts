import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { humanTimingSeconds } from "../../human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import type { HumanOverHeadInput } from "./HumanOverHeadInput";
import type { IHumanOverHeadMeasure } from "./IHumanOverHeadMeasure";
import type { IOverHeadRoute } from "./IOverHeadRoute";
import { measureHumanReachNeckLoop } from "./measureHumanReachNeckLoop";
import { measureHumanReachRemoveHelmet } from "./measureHumanReachRemoveHelmet";
import { prepareHumanOverHeadRoute as prepareRoute } from "./prepareHumanOverHeadRoute";

/** Size the overhead route before laying out the action phases. */
export function measureHumanReachOverHead(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanOverHeadInput,
): IHumanOverHeadMeasure {
  if ("type" in props) return measureHumanReachNeckLoop(context, props);
  if (props.direction === "off") return measureHumanReachRemoveHelmet(context, props);
  const { entry, lifted, placed }: IOverHeadRoute = prepareRoute(
    context,
    props,
  );
  const raised: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(entry.position, lifted.position),
  );
  const landed: number = raised + humanTimingTransport(
    AutoMovieEngineVector3.distance(lifted.position, placed.position),
  );
  return {
    lifted: raised,
    placed: landed,
    release: landed + humanTimingSeconds("brief"),
  };
}
