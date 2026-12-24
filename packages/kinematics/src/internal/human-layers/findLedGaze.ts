import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { ILedGaze } from "./ILedGaze";
import { saccadeSeconds } from "./saccadeSeconds";

/** The places on a person at which a look rests on the face. */
const FACE: ReadonlySet<string> = new Set([
  "face",
  "forehead",
  "noseBridge",
  "nose",
  "mouth",
  "chin",
  "cheekLeft",
  "cheekRight",
  "head",
  "leftEye",
  "rightEye",
]);

/**
 * Find the spans over which an action or a gaze alternation leads a performer's
 * gaze.
 *
 * @param performers Every performer of the film.
 */
export function findLedGaze(
  performer: string,
  performers: readonly string[],
  actions: readonly Pick<IHumanAction, "row" | "parts">[],
  gazes: NonNullable<IPerformanceSnapshot["gazes"]>,
): readonly ILedGaze[] {
  /** The other person whose face these name, as a field that is absent for anything else. */
  function face(
    entity: string | undefined,
    site: string,
  ): Pick<ILedGaze, "watched"> {
    return entity !== undefined && entity !== performer && performers.includes(entity) && FACE.has(site)
      ? { watched: entity }
      : {};
  }
  const spans: ILedGaze[] = [];
  for (const { subject, dwells } of gazes) if (subject === performer) for (
    const { start, end, target, aside } of
    dwells
  )
    spans.push({ start, end, ...(target.kind === "person" && !aside && face(target.subject, target.region)) });
  for (const { row, parts } of actions) if (row.performer === performer) for (
    const part of
    parts
  ) {
    if (part.type !== "lookAt" && part.type !== "lookTilt") continue;
    const second = (name: string | undefined): number | undefined =>
      row.instants.find((instant) => instant.name === name)?.filmSecond;
    const arrival: number | undefined = part.type === "lookAt" && part.props.quiet
      ? second(part.props.arrival)
      : undefined;
    const start: number = Math.max(
      row.interval.start,
      arrival === undefined
        ? (second(part.props.start) ?? row.interval.start)
        : arrival - saccadeSeconds.LONGEST,
    );
    const end: number = Math.min(
      row.interval.end,
      second(part.props.end) ?? row.interval.end,
    );
    if (start < end) spans.push({ start, end, ...(arrival !== undefined && { arrival }),
      ...(part.type === "lookAt" && part.props.target.type === "site" && !part.props.target.along &&
        face(part.props.target.entity, part.props.target.site)) });
  }
  return spans;
}
