import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Name the held prop an act works with, its working point and its line.
 *
 * Later operations read the tool from the plan. A hammer's next strike and the
 * audit of a saw's stroke do. Nothing moves here.
 *
 * @param context The performer, whose hands enter holding the prop.
 * @param _phases The operand's clock. A tool holds over the whole act.
 * @param props The prop, its hand and its working sites.
 * @param path The operand's address, for the findings.
 * @returns The wielded tool, or an `affordance` finding when no entry hand
 *   holds the prop or the prop lacks a named site.
 */
export function prepareCustodyTool<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  _phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanCustody.ITool,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { holds } = context.entry;
  const side: AutoMovieHumanSide | undefined =
    props.side ??
    (holds.right === props.prop
      ? "right"
      : holds.left === props.prop
        ? "left"
        : undefined);
  if (side === undefined || holds[side] !== props.prop)
    return refuseHumanMotion({
      kind: "affordance",
      axis: `${path}.props.${props.side === undefined ? "prop" : "side"}`,
      value: props.side ?? props.prop,
      reason: `${props.prop} does not enter in the working hand`,
      fix: "pick up the tool before declaring its working sites",
    }, context.offset);
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.prop,
  );
  if (!bound.success) return bound;
  const sites: readonly string[] = (bound.value.prop.affordances ?? []).map(
    ({ id }: IAutoMovieAffordance): string => id,
  );
  for (const key of ["tip", "from", "edge"] as const) {
    const site: string | undefined = props[key];
    if (site !== undefined && !sites.includes(site))
      return refuseHumanMotion({
        kind: "affordance",
        axis: `${path}.props.${key}`,
        value: site,
        feasible: { kind: "alternatives", values: [...sites] },
        reason: `${props.prop} declares no contact named ${site}`,
        fix: "name one of the held tool's working sites",
      }, context.offset);
  }
  return {
    success: true,
    value: prepareHumanPart({
      wields: {
        prop: props.prop,
        side,
        tip: props.tip,
        ...(props.from === undefined ? {} : { from: props.from }),
        ...(props.edge === undefined ? {} : { edge: props.edge }),
      },
    }),
  };
}
