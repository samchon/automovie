import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { IEntered as IHumanSegmentCutEntered } from "./IEntered";
import type { ICut } from "./ICut";
import { find } from "./find";

/**
 * The interrupt row that legalises entering an action at a second, or
 * undefined when nothing is interrupted.
 * Parameter subject: The person, for messages.
 * Parameter previous: The person's previous action.
 * Parameter before: Its schedule entry.
 * Parameter name: The action entered.
 * Parameter start: The entry second.
 * Parameter accepts: The entered action's own table of what may be cut into it.
 * Returns: The row, or undefined for a first action, a gap or a natural end.
 * When the previous action is cut outside every legal window,
 * listing them.
 */
export function row(
  props: IHumanSegmentCutEntered,
): IAutoMovieMotionHumanInterruptRow | undefined {
  const { subject, previous, before, name }: IHumanSegmentCutEntered = props;
  if (previous === undefined || before === undefined) return undefined;
  const cut: ICut | undefined = find(previous, before, props);
  if (cut === undefined || cut.row !== undefined) return cut?.row;
  const { rows, share } = cut;
  const legal: string =
    rows.length === 0
      ? "none declared"
      : rows
          .map(
            (r: IAutoMovieMotionHumanInterruptRow): string => {
              const marker: string = r.kind === "phase" && r.marker !== undefined
                ? `: ${r.marker}`
                : "";
              return `[${r.window.start}, ${r.window.end}] (${r.kind}${marker})`;
            },
          )
          .join(", ");
  const next: string[] = Object.keys(previous.motion.interrupts);
  throw new AutoMovieMotionHumanRefusal({
    kind: "cut",
    performer: subject,
    axis: "cut",
    value: share,
    feasible: {
      kind: "alternatives",
      values: rows.map(
        (r: IAutoMovieMotionHumanInterruptRow): string =>
          `[${r.window.start}, ${r.window.end}]`,
      ),
    },
    reason: `${previous.name} cannot be cut into ${name} at share ${share.toFixed(3)} of itself; its legal windows into ${name}: ${legal}`,
    fix:
      rows.length === 0
        ? `let ${previous.name} end before ${name}, or cut it into an action it declares a window for (${next.join(", ") || "none"})`
        : `cut ${previous.name} inside one of those windows (a share or an event name of it), on its marker when the row names one, or let it end`,
  });
}
