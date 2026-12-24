import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";

export function bindTool(
  context: IGoalContext,
  row: Reader.IAction,
  tool: Custody.ITool,
): IAutoMovieResult<Custody.ITool, IAutoMovieCompilerFinding, null> {
  const { prop, tip, from, edge } = tool;
  const path: string[] = [row.action, prop];
  let side: AutoMovieHumanSide | undefined;
  for (const hold of context.custody ?? []) {
    if (hold.prop !== prop || hold.carrier !== row.performer) continue;
    const { start, end } = hold.interval;
    if (!(row.entry === context.terminal
      ? end === row.entry && (start < end || end === 0)
      : start <= row.entry && row.entry < end)) continue;
    const hand: AutoMovieHumanSide | undefined = hold.site === "gripLeft"
      ? "left"
      : hold.site === "gripRight"
        ? "right"
        : undefined;
    if (!hand || (tool.side && hand !== tool.side)) continue;
    if (side) return motionFailure("motion.tool", "side", prop, "one holding hand",
      "The tool has more than one matching grip at entry.", path);
    side = hand;
  }
  if (!side) return motionFailure("motion.tool", "reference", prop, "a tool held at entry",
    "The performer has no matching grip on the tool.", path);
  const sites = context.props.sites.get(prop);
  for (const name of [tip, from, edge])
    if (name !== undefined && !sites?.has(name))
      return motionFailure("motion.tool", "reference", name, "a measured working site",
        "The tool lacks the named site.", [...path, name]);
  return { success: true, value: { ...tool, side } };
}
