import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareSwingPath } from "./prepareSwingPath";
import { swingWindow } from "./swingWindow";

/** The body as a swing leaves it at the end of its action, still held or just let go; undefined for any other action. */
export function swingExit({ row, parts, swing, aerial }: IHumanAction): ReturnType<ReturnType<typeof prepareSwingPath>> | undefined {
  const part = parts.find((item) => item.type === "swing");
  if (!swing || !part || aerial) return undefined;
  const window = swingWindow(part, swing, row.instants);
  if (!window.success) return undefined;
  const { opens, frees, ends } = window.value;
  const { end } = row.interval;
  return opens <= end && end <= ends ? prepareSwingPath(swing, opens, frees)(end, true) : undefined;
}
