import { ENVIRONMENT_KINDS } from "./ENVIRONMENT_KINDS";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { hasFurnishingProps } from "./hasFurnishingProps";

/** Whether an entry reads or drives others beyond the anchor on which it stands. */
export function joinsOtherEntries(entry: IEnvironmentInput["source"]["entries"][number]): boolean {
  if (entry.type !== "place") return false;
  const { content } = entry;
  if (!Object.hasOwn(ENVIRONMENT_KINDS, content.type)) return true;
  return (content.type === "furnishing" && (
    content.room.type === "room" ||
    Boolean(content.keepClear?.some((area) => "threshold" in area)) ||
    hasFurnishingProps(content)
  )) ||
    (content.type === "light" && content.practical !== undefined) ||
    (content.type === "terrain" && Boolean(content.borders?.length ||
      content.pads?.some((pad) => pad.area.type === "entry" || pad.area.on ||
        pad.height?.type === "anchor") ||
      content.water?.some((water) => water.levelAnchor) ||
      content.paths?.some((path) => path.points.some((p) => p.type === "anchor")) ||
      content.streams?.some((stream) => stream.points.some((p) => p.type === "anchor")))) ||
    content.type === "carrier" ||
    content.type === "enclosed" ||
    (content.type === "object" && (content.prop !== undefined || (content.ways?.length ?? 0) > 0));
}
