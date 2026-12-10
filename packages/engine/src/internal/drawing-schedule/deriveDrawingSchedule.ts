import type {
  AutoMovieDrawingScheduleSubject,
  IAutoMovieBuiltEnvironment,
  IAutoMovieDeriveDrawingSchedule,
  IAutoMovieDrawingGap,
  IAutoMovieDrawingSchedule,
  IAutoMovieDrawingScheduleRow,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";
import { validateBuiltEnvironment } from "../built-environment-validation/validateBuiltEnvironment";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { DRAWING_SCHEDULE_MAX_MEMBERS } from "./DRAWING_SCHEDULE_MAX_MEMBERS";
import type { IOccurrence } from "./IOccurrence";
import type { IOccurrenceGroup } from "./IOccurrenceGroup";
import { compareOccurrences } from "./compareOccurrences";
import { connectorOccurrences } from "./connectorOccurrences";
import { openingOccurrences } from "./openingOccurrences";
import { scheduleGaps } from "./scheduleGaps";
import { spaceOccurrences } from "./spaceOccurrences";

export function deriveDrawingSchedule(
  props: IAutoMovieDeriveDrawingSchedule.IProps,
): IAutoMovieDrawingSchedule {
  const {
    environment,
    subject,
  }: {
    environment: IAutoMovieBuiltEnvironment;
    subject: AutoMovieDrawingScheduleSubject;
  } = props;
  const validated: IAutoMovieConstraintValidation = validateBuiltEnvironment({
    environment,
  });
  if (validated.success === false) {
    const first: (typeof validated.violations)[number] =
      validated.violations[0]!;
    throw new Error(
      `built environment "${environment.id}" is invalid at ${first.path}: ${first.expected}`,
    );
  }
  const occurrences: IOccurrence[] =
    subject === "space"
      ? spaceOccurrences(environment)
      : subject === "opening"
        ? openingOccurrences(environment)
        : connectorOccurrences(environment);

  // A space is its own row; anything else shares a row with every occurrence
  // of the same kind, model, extent and basis. Rows keep first-seen order.
  const buckets: IOccurrence[][] = [];
  const index: IOccurrenceGroup = { children: new Map(), bucket: undefined };
  for (const occurrence of occurrences) {
    const key: (string | number | null)[] =
      subject === "space"
        ? [occurrence.id]
        : [
            occurrence.kind,
            occurrence.model,
            occurrence.width,
            occurrence.height,
            occurrence.basis,
          ];
    let node: IOccurrenceGroup = index;
    for (const field of key) {
      let child: IOccurrenceGroup | undefined = node.children.get(field);
      if (child === undefined) {
        child = { children: new Map(), bucket: undefined };
        node.children.set(field, child);
      }
      node = child;
    }
    if (node.bucket === undefined) {
      node.bucket = [occurrence];
      buckets.push(node.bucket);
    } else node.bucket.push(occurrence);
  }
  const marks: Map<string, number> = new Map();
  const rows: IAutoMovieDrawingScheduleRow[] = buckets
    .map((bucket: IOccurrence[]): IOccurrence[] =>
      bucket.sort(compareOccurrences),
    )
    .sort((left: IOccurrence[], right: IOccurrence[]): number =>
      compareOccurrences(left[0]!, right[0]!),
    )
    .map((bucket: IOccurrence[]): IAutoMovieDrawingScheduleRow => {
      const head: IOccurrence = bucket[0]!;
      const ordinal: number = (marks.get(head.kind) ?? 0) + 1;
      marks.set(head.kind, ordinal);
      const members: string[] = bucket
        .map((occurrence: IOccurrence): string => occurrence.id)
        .sort(compareCodeUnits);
      return {
        mark: `${head.kind}-${String(ordinal).padStart(2, "0")}`,
        kind: head.kind,
        model: head.model,
        width: head.width,
        height: head.height,
        count: bucket.length,
        members: members.slice(0, DRAWING_SCHEDULE_MAX_MEMBERS),
        omittedMembers: Math.max(
          0,
          members.length - DRAWING_SCHEDULE_MAX_MEMBERS,
        ),
        basis: head.basis,
        place: head.place,
      };
    });

  const gaps: IAutoMovieDrawingGap[] = scheduleGaps(subject, rows);
  const schedule: Omit<IAutoMovieDrawingSchedule, "digest"> = {
    version: 1,
    protocol: "automovie.drawing-schedule.v1",
    environment: environment.id,
    subject,
    rows,
    total: occurrences.length,
    gaps,
  };
  return {
    ...schedule,
    digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      AutoMovieEngineCanonicalJson.canonicalize(schedule),
    ),
  };
}
