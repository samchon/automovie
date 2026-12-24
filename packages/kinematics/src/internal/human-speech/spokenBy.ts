import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISpokenLine } from "./ISpokenLine";
import { speechSeconds } from "./speechSeconds";

/**
 * The lines a placed action speaks before it ends. A line whose instant the
 * action lacks, or reaches only after its end, is not among them.
 */
export function spokenBy(
  { row, parts }: Pick<IHumanAction, "row" | "parts">,
): readonly ISpokenLine[] {
  return parts.flatMap((part, index): readonly ISpokenLine[] => {
    if (part.type !== "speak") return [];
    const { start: name, speech } = part.props;
    const start: number | undefined = row.instants.find((instant) => instant.name === name)?.filmSecond;
    if (start === undefined || start >= row.interval.end) return [];
    return [
      {
        performer: row.performer,
        speech,
        start,
        end: Math.min(start + speechSeconds(speech), row.interval.end),
        path: [
          "performers",
          row.performer,
          "actions",
          row.action,
          "parts",
          index,
          "props",
          "speech",
        ],
      },
    ];
  });
}
