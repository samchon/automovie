import type { IAutoMovieCompilerMotion as Motion, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { installPerformance } from "../performance/installPerformance";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { recordingSchedule } from "../playback/recordingSchedule";
import { assess } from "./assess";
import { compareFrames } from "./compareFrames";
import { humanInspection } from "./humanInspection";
import { penetration } from "./penetration";
import { rigidGap } from "./rigidGap";

export function installAudit(
  performance: Pick<ReturnType<ReturnType<typeof installPerformance>>, "prepare">,
): Pick<Motion, "boundWindow" | "inspect" | "audit" | "compareFrames" | "humanInspection" | "penetration" | "rigidGap"> {
  return {
    compareFrames,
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
      const prepared = performance.prepare(source);
      if (!prepared.success) return prepared;
      const reader: Reader = prepared.value!;
      const schedule = recordingSchedule(reader, rate);
      if (!schedule) return motionFailure("motion.audit", "range", null, "a positive rational rate",
        "The requested sampling schedule cannot be represented.");
      const opening = reader.read({ filmSecond: reader.interval.start });
      if (!opening.success) return opening;
      const ids = opening.value.performers.map((row) => row.id);
      const checks: Motion.ICheck[] = [];
      if (ids.length < 2) return { success: true, value: checks };
      const shapes = performance.prepare(source, { shapes: ids });
      if (!shapes.success) return shapes;
      for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) {
        const result = assess(shapes.value!, { pair: [a, b], interval: reader.interval,
          representation: "proxy", terminal: true, clearance: 0 });
        if (!result.success) return result;
        checks.push({ condition: ["clearance", a, b], interval: reader.interval,
          samples: schedule.filmSeconds, verdict: result.value.verdict, evidence: result.value.evidence, findings: [] });
      }
      return { success: true, value: checks };
    },
  };
}
