import type {
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { propMaterial } from "../human-held-reach/propMaterial";
import { motionFailure } from "../motion/motionFailure";
import type { IRetainedProps } from "../performance/retainedProps";

export function bladePoint(
  props: IRetainedProps,
  tool: Custody.ITool,
  share: number | undefined,
): IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null> {
  const { prop, from, tip } = tool;
  if (from === undefined) return motionFailure("motion.against", "reference", prop,
    "a named start of the working line", "The tool only identifies its tip.", ["against", "from"]);
  const point = propMaterial(
    {
      type: "held",
      prop,
      axis: { from, to: tip },
      along: share ?? 0.5,
    },
    props.sites.get(prop),
    ["against", prop],
  );
  if (!point.success) return point;
  return { success: true, value: point.value!.position };
}
