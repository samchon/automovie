import type { IAutoMovieClassifyPlaybackBoundary } from "@automovie/interface";

import type { IEdit } from "../edit-clock/IEdit";
import type { IRatio } from "../edit-clock/IRatio";
import type { ISpan } from "../edit-clock/ISpan";
import { activeSpans } from "../edit-clock/activeSpans";
import { displayTime } from "../edit-clock/displayTime";
import { localTime } from "../edit-clock/localTime";
import { pictureIdentity } from "../edit-clock/pictureIdentity";
import { subtractTime } from "../edit-clock/subtractTime";
import { ProductionReader } from "./ProductionReader";
import { editInstant } from "./editInstant";

export function boundary(
  input: IAutoMovieClassifyPlaybackBoundary.IProps,
): IAutoMovieClassifyPlaybackBoundary.IResult {
  const { production, discontinuities = [] } = input;
  function unavailable(): IAutoMovieClassifyPlaybackBoundary.IResult {
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "constraint",
          kind: "temporal",
          severity: "error",
          path: "$input.before",
          value: [input.before, input.after],
          expected: "Ordered production times in live shots",
          reason: "An endpoint, deliberate break or retained edit is unavailable.",
          fix: "Use ordered instants within the production, outside gaps.",
        },
      ],
    };
  }
  if (!(production instanceof
    ProductionReader) || input.before < 0 || input.after < input.before ||
    input.after >= production.duration) return unavailable();
  const edit: IEdit = production.bound.edit;
  let cut: boolean = false;
  function endpoint(
    second: number,
  ): IAutoMovieClassifyPlaybackBoundary.IEndpoint | null {
    const t: IRatio = editInstant(edit, second);
    const active: ISpan[] = activeSpans(edit, t, false);
    const live: string | null = pictureIdentity(active, t, false).live;
    const span: ISpan | undefined = active.find(
      (item: ISpan): boolean => item.entry.entryId === live,
    );
    if (!span?.entry.play) return null;
    if (active.length > 1) cut = true;
    return {
      entry: edit.spans.indexOf(span),
      shot: span.entry.play.shotId,
      seconds: displayTime(localTime(span, t)),
    };
  }
  const before: IAutoMovieClassifyPlaybackBoundary.IEndpoint | null = endpoint(
    input.before,
  );
  const after: IAutoMovieClassifyPlaybackBoundary.IEndpoint | null = endpoint(
    input.after,
  );
  if (!before || !after) return unavailable();
  for (let i: number = before.entry; i < after.entry; ++i) {
    const a: ISpan = edit.spans[i]!;
    const b: ISpan = edit.spans[i + 1]!;
    if (!a.entry.play || !b.entry.play || a.entry.play.transition || a.entry.play.shotId !== b.entry.play.shotId ||
      subtractTime(localTime(a, a.end), b.offset).n !== 0n) cut = true;
  }
  // A clip over the entries changes the picture where it is seen.
  if (
    edit.layers.some(({ entry }): boolean => entry.start <= input.after && entry.end > input.before)
  )
    cut = true;
  let broken: boolean = false;
  for (const point of discontinuities) {
    if (point.seconds < 0) return unavailable();
    if (
      point.shot === before.shot &&
      before.seconds < point.seconds &&
      after.seconds >= point.seconds
    )
      broken = true;
  }
  return {
    success: true,
    value: {
      before,
      after,
      boundary: cut ? "cut" : broken ? "discontinuity" : "continuous",
    },
  };
}
