import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { tool as operateInsertTool } from "../../striking-held/operate-insert/tool";
import type { IConstants as IOperateInsertRouteConstants } from "./operate-insert-route/IConstants";
import type { IRouted as IOperateInsertRouteRouted } from "./operate-insert-route/IRouted";
import { BREADTH as OPERATE_LONG_INSERT_BREADTH } from "./operate-long-insert/BREADTH";
import { operateLongInsert } from "./operateLongInsert";

/**
 * Route an operation: an insertion's depth resolved from its socket when not
 * given (`IAutoMovieAffordance.depth`), and planned by `operateLongInsert` when
 * the holding hand grips the tool on its working line (within its half breadth,
 * as a staff is held) and the insertion goes deeper than that grip lies behind
 * the working point, less the half breadth the hand keeps off the mouth, since
 * the hand would otherwise have to enter the bore. A grip off the line (a
 * pistol's) never meets the bore. Any other operation passes through
 * unchanged.
 * Parameter context: The operation's context.
 * Parameter constants: The operation's reach share, stroke pace and aimed width.
 * Returns: The long plan when it applies, and the context with the depth
 * resolved.
 * When an insertion names no depth and its socket
 * declares none.
 */
export function operateInsertRoute(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  constants: IOperateInsertRouteConstants,
): IOperateInsertRouteRouted {
  const mechanism: IAutoMovieMotionHumanOperate.IMechanism = context.params.kind;
  if (mechanism.kind !== "insert") return { context };
  const into: IAutoMovieMotionTarget = mechanism.into;
  const socket: string | undefined =
    into.kind === "prop" ? into.point : undefined;
  const declared: number | undefined =
    into.kind === "prop"
      ? context
          .prop(into.subject)
          .prop.affordances?.find(
            (a: IAutoMovieAffordance): boolean => a.id === socket,
          )?.depth
      : undefined;
  const depth: number | undefined = mechanism.depth ?? declared;
  if (depth === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "mechanism.depth",
      value: "absent",
      feasible: null,
      reason: "the insertion names no depth, and its socket declares none",
      fix: "give the depth, or insert into a socket that declares its depth",
    });
  const resolved: IAutoMovieMotionHumanOperateInsert.IMechanism = {
    ...mechanism,
    depth,
  };
  const routed: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams> =
    { ...context, params: { ...context.params, kind: resolved } };
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = operateInsertTool(
    routed,
    resolved,
    side,
  );
  // The hand meets the mouth only where it holds the tool on its working
  // line, as a staff is held: a grip that lies off the line by more than
  // the hand's half breadth (a pistol's, under its barrel) stays beside the
  // bore at any depth, so only a grip on the line can be met by it.
  const half: number =
    (OPERATE_LONG_INSERT_BREADTH * context.body.measure.hand) / 2;
  const across: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      tool.tip,
      AutoMovieEngineVector3.scale(
        tool.axis,
        AutoMovieEngineVector3.dot(tool.tip, tool.axis),
      ),
    ),
  );
  if (across > half || depth <= tool.length - half) return { context: routed };
  return {
    context: routed,
    plan: operateLongInsert(routed, {
      mechanism: resolved,
      side,
      tool,
      socket: context.prepareAim(into)(context.offset),
      ...constants,
    }),
  };
}
