import type { IAutoMovieCompilerMotion as Motion, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { powerGrip } from "../human-power-grip/powerGrip";
import { motionFailure } from "../motion/motionFailure";
import type { installPerformance } from "../performance/installPerformance";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { assess } from "./assess";
import { auditCast } from "./auditCast";
import { boneExtent } from "./boneExtent";
import { compareFrames } from "./compareFrames";
import { continuity } from "./continuity";
import { distancePeaks } from "./distancePeaks";
import { peakSpeed } from "./peakSpeed";
import { dispersion } from "./dispersion";
import { release } from "./release";
import { humanInspection } from "./humanInspection";
import { penetration } from "./penetration";
import { plantPeaks } from "./plantPeaks";
import { prepareAuditBounds } from "./prepareAuditBounds";
import { prepareRange } from "./prepareRange";
import { rigidGap } from "./rigidGap";
import { samplePeak } from "./samplePeak";
import { stabilityMargin } from "./stabilityMargin";

export function installAudit(
  performance: Pick<ReturnType<ReturnType<typeof installPerformance>>, "prepare"> & {
    readonly performers?: ReturnType<ReturnType<typeof installPerformance>>["performers"];
  },
): Pick<Motion, "distancePeaks" | "peakSpeed" | "powerGrip" | "release" | "dispersion" | "boneExtent" | "boundWindow" | "inspect" | "audit" | "compareFrames" | "humanInspection" | "penetration" | "rigidGap" |
  "continuity" | "humanVerdicts" | "rangePeak" | "plantPeaks" | "stabilityMargin"> {
  return {
    powerGrip,
    distancePeaks,
    peakSpeed,
    release,
    dispersion,
    boneExtent,
    compareFrames,
    continuity,
    plantPeaks,
    stabilityMargin,
    rangePeak(reader, subject, sampling) {
      const measure = prepareRange();
      return samplePeak("motion.rangePeak", reader, sampling, (sample) => {
        const row = sample.performers.find((s) => s.id === subject);
        return row ? measure(row)?.value ?? null : null;
      });
    },
    humanVerdicts(reader, rate, interval, display) {
      const result = auditCast(reader, rate, interval ?? reader.interval, true, display);
      return result.success ? { success: true, value: result.value.report } : result;
    },
    humanInspection,
    penetration,
    rigidGap,
    boundWindow(window) {
      const result = performance.prepare(window.performance, { performers: [window.performer],
        shapes: [window.performer], interval: window.interval });
      if (!result.success) return result;
      const bound = MotionEnvelope.of(result.value)?.bound(window.performer, window.interval);
      return bound ? { success: true, value: bound }
        : motionFailure("motion.bounds", "uncertain", window.performer, "a continuous swept enclosure",
            "This reader has no retained enclosure for the requested subject.");
    },
    inspect(source, input) {
      if (typeof source !== "string" && "read" in source) return assess(source, input);
      const result = performance.prepare(source, { performers: input.pair, shapes: input.pair,
        display: input.representation === "display" ? input.pair : undefined, interval: input.interval });
      if (!result.success) return result;
      return assess(result.value!, input);
    },
    audit(source, rate) {
      let reader: Reader;
      if (typeof source !== "string" && "read" in source) {
        reader = source;
      } else if (performance.performers) {
        const listed = performance.performers(source);
        if (!listed.success) return listed;
        const { ids, humans } = listed.value;
        const shaped = performance.prepare(source, { shapes: ids, keypoints: ids, mass: humans });
        if (!shaped.success) return shaped;
        reader = shaped.value;
      } else {
        const plain = performance.prepare(source);
        if (!plain.success) return plain;
        const opening = plain.value.read({ filmSecond: plain.value.interval.start });
        if (!opening.success) return opening;
        const ids = opening.value.performers.map((row) => row.id);
        const shaped = performance.prepare(source, { shapes: ids, keypoints: ids, mass: ids });
        if (!shaped.success) return shaped;
        reader = shaped.value;
      }
      const result = auditCast(reader, rate, reader.interval, false);
      if (!result.success) return result;
      const { checks, ids, times } = result.value;
      const enclose = prepareAuditBounds(reader, reader.interval);
      for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) {
        const result = assess(reader, { pair: [a, b], interval: reader.interval,
          representation: "proxy", terminal: true, clearance: 0 }, times, enclose);
        if (!result.success) return result;
        checks.push({ condition: ["clearance", a, b], interval: reader.interval,
          samples: times, verdict: result.value.verdict, evidence: result.value.evidence, findings: [] });
      }
      return { success: true, value: checks };
    },
  };
}
