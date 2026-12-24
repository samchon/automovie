import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionGazeAlternation as Gaze,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { prepareGazeDwell } from "../human-action/prepareGazeDwell";
import { motionFailure } from "../motion/motionFailure";

const directions = ["left", "right", "up", "down", "diagonal"] as const;
/** Place seeded dwells on the bound film clock. Each named span owns its draws. */
export function scheduleGazes(
  gazes: readonly Context.IData<Gaze>[],
  interval: Reader["interval"],
  actions: readonly IHumanAction[],
  stream: (subject: string) => string | number | undefined,
): IAutoMovieResult<readonly Row[], Registry.IRelative<string>, null> {
  const groups = new Map<string, { span: Context.IData<Gaze.ISpan>; path: (string | number)[] }[]>();
  for (let i = 0; i < gazes.length; ++i) {
    const { subject, spans } = gazes[i]!;
    let group = groups.get(subject);
    if (!group) {
      group = [];
      groups.set(subject, group);
    }
    let last = interval.start;
    for (let j = 0; j < spans.length; ++j) {
      const span = spans[j]!;
      const path = ["gazes", i, "spans", j];
      if (
        span.start >= last &&
        span.end > span.start &&
        span.end <= interval.end
      ) {
        group.push({ span, path });
        last = span.end;
      } else
        return motionFailure("motion.gaze", "timing", span.start, "ordered spans inside the performance",
          "A gaze span is empty, out of order or outside the film clock.", path);
    }
  }
  const result: Row[] = [];
  for (const [subject, group] of groups) {
    if (!group.length) continue;
    const seed = stream(subject);
    if (seed === undefined) return motionFailure("motion.gaze", "reference", subject,
      "a performer with a declared seed", "Dwell timing requires the performer's stream.", [...group[0]!.path.slice(0, 2), "subject"]);
    const anchors = new Set<string>();
    const dwells: prepareGazeDwell.IDwell[] = [];
    const shared = Random.createRandom(
      Random.deriveSeed(String(seed), subject, "gaze"),
    );
    let cursor = 0;
    for (
      const { span, path } of
      group.sort((a, b) => a.span.start - b.span.start)
    ) {
      const { start, end, anchor } = span;
      if (start < (dwells.at(-1)?.end ?? interval.start))
        return motionFailure("motion.gaze", "conflict", subject, "one gaze driver per instant",
          "Two gaze alternations overlap.", path);
      for (const { row, parts } of actions) {
        if (
          row.performer !== subject ||
          row.interval.end <= start ||
          row.interval.start >= end
        )
          continue;
        for (const part of parts) {
          if (!claimsGazeChannel(part)) continue;
          const from = row.instants.find((a) => a.name === part.props.start)?.filmSecond ??
            row.entry;
          const to = row.instants.find((a) => a.name === part.props.end)?.filmSecond ??
            row.interval.end;
          if (from < end && to > start) return motionFailure("motion.gaze", "conflict", row.action,
            "one gaze driver per instant", "An action already controls gaze during this span.", path);
        }
      }
      if (anchor !== undefined) {
        if (anchors.has(anchor)) return motionFailure("motion.gaze", "duplicate", anchor,
          "a unique gaze anchor", "Two spans name the same stream.", [...path, "anchor"]);
        anchors.add(anchor);
      }
      if (!span.dwells.length) return motionFailure("motion.gaze", "parameter", subject,
        "at least one target", "An empty gaze span cannot open on a target.", [...path, "dwells"]);
      const weights: number[] = [];
      for (let k = 0; k < span.dwells.length; ++k) {
        const { target, mean } = span.dwells[k]!;
        if (mean > 0) {
          if (target.kind !== "aside") continue;
          let sum = 0;
          let allNonNegative = true;
          for (let d = 0; d < directions.length; ++d) {
            const v = target.directions[directions[d]!] ?? 0;
            if (!(v >= 0)) {
              allNonNegative = false;
              break;
            }
            sum += v;
          }
          // Detect arithmetic overflow in the direction weight sum.
          // Every span must open on an explicit target so an aside never inherits across a gap.
          if (k > 0 && allNonNegative && sum > 0 && sum !== Infinity) {
            weights[k] = sum;
            continue;
          }
          return motionFailure(
            "motion.gaze",
            "parameter",
            k,
            "a preceding target in the same span and positive direction mass",
            "The aside has no usable distribution or origin in this span.",
            [...path, "dwells", k, "target"],
            { termination: "invalidInput" },
          );
        }
        return motionFailure(
          "motion.gaze",
          "parameter",
          mean,
          "a positive dwell mean",
          "The dwell distribution is undefined.",
          [...path, "dwells", k, "mean"],
        );
      }
      const random = anchor === undefined
        ? shared
        : Random.createRandom(
            Random.deriveSeed(String(seed), subject, "gaze", anchor),
          );
      let draw = anchor === undefined ? cursor : 0;
      for (let t = start, i = 0; t < end; i = (i + 1) % span.dwells.length) {
        const { mean, target } = span.dwells[i]!;
        // SciPy e29dcb6 scipy/stats/_continuous_distns.py:2091, exponential quantile.
        const until = Math.min(
          end,
          t - mean * Math.log1p(-random.float(draw++)),
        );
        if (until > t) {
          if (target.kind === "aside") {
            let point = random.float(draw++) * weights[i]!;
            let direction: (typeof directions)[number] | undefined;
            for (let d = 0; d < directions.length; ++d) {
              const key = directions[d]!;
              point -= target.directions[key] ?? 0;
              if (point < 0) {
                direction = key;
                break;
              }
            }
            if (!direction) return motionFailure("motion.gaze", "timing", point, "a direction inside the distribution",
              "The sampled direction falls outside the represented weights.", [...path, "dwells", i]);
            const aside = direction === "diagonal"
              ? random.float(draw++) < 0.5
                ? "diagonalLeft"
                : "diagonalRight"
              : direction;
            dwells.push({
              start: t,
              end: until,
              spanStart: start,
              spanEnd: end,
              target: dwells.at(-1)!.target,
              aside,
            });
          } else dwells.push({ start: t, end: until, spanStart: start, spanEnd: end, target });
          t = until;
        } else return motionFailure("motion.gaze", "timing", t, "a representable dwell",
          "The next dwell boundary coincides with its start.", [...path, "dwells", i]);
      }
      if (anchor === undefined) cursor = draw;
    }
    result.push({ subject, dwells });
  }
  return { success: true, value: result };
}

type Row = { subject: string; dwells: readonly prepareGazeDwell.IDwell[] };

function claimsGazeChannel(
  part: IHumanAction.Part,
): part is Extract<IHumanAction.Part, { type: "lookAt" | "lookTilt" }> {
  return part.type === "lookAt" || part.type === "lookTilt";
}
