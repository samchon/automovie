import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { powerGrip } from "../human-power-grip/powerGrip";
import { motionFailure } from "../motion/motionFailure";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import type { installPerformance } from "../performance/installPerformance";
import { assess } from "./assess";
import { auditCast } from "./auditCast";
import { boneExtent } from "./boneExtent";
import { compareFrames } from "./compareFrames";
import { dispersion } from "./dispersion";
import { penetration } from "./penetration";
import { prepareAuditBounds } from "./prepareAuditBounds";
import { release } from "./release";
import { rigidGap } from "./rigidGap";

export function installAudit(
  performance: Pick<ReturnType<ReturnType<typeof installPerformance>>, "prepare"> & {
    readonly performers?: ReturnType<ReturnType<typeof installPerformance>>["performers"];
  },
): Pick<Motion["audit"], "powerGrip" | "release" | "dispersion" | "boneExtent" | "check" | "compareFrames" | "penetration" | "rigidGap" | "humanVerdicts"> &
  Pick<Motion["query"], "boundWindow"> {
  return {
    powerGrip,
    release,
    dispersion,
    boneExtent,
    compareFrames,
    humanVerdicts(reader, rate, interval, display) {
      const result = auditCast(
        reader,
        rate,
        interval ?? reader.interval,
        true,
        display,
      );
      return result.success
        ? { success: true, value: result.value.report }
        : result;
    },
    penetration,
    rigidGap,
    boundWindow(window) {
      const result = performance.prepare(window.performance, {
        performers: [window.performer],
        shapes: [window.performer],
        interval: window.interval,
      });
      if (!result.success) return result;
      const bound = MotionEnvelope.of(result.value)?.bound(
        window.performer,
        window.interval,
      );
      return bound
        ? { success: true, value: bound }
        : motionFailure(
            "motion.bounds",
            "uncertain",
            window.performer,
            "a continuous swept enclosure",
            "This reader has no retained enclosure for the requested subject.",
          );
    },
    check(source, rate) {
      let reader: Reader;
      if (typeof source !== "string" && "read" in source) {
        reader = source;
      } else if (performance.performers) {
        const listed = performance.performers(source);
        if (!listed.success) return listed;
        const { ids, humans } = listed.value;
        const shaped = performance.prepare(source, {
          shapes: ids,
          keypoints: ids,
          mass: humans,
        });
        if (!shaped.success) return shaped;
        reader = shaped.value;
      } else {
        const plain = performance.prepare(source);
        if (!plain.success) return plain;
        const opening = plain.value.read({
          filmSecond: plain.value.interval.start,
        });
        if (!opening.success) return opening;
        const ids = opening.value.performers.map((row) => row.id);
        const shaped = performance.prepare(source, {
          shapes: ids,
          keypoints: ids,
          mass: ids,
        });
        if (!shaped.success) return shaped;
        reader = shaped.value;
      }
      const result = auditCast(reader, rate, reader.interval, false);
      if (!result.success) return result;
      const { checks, ids, times } = result.value;
      const enclose = prepareAuditBounds(reader, reader.interval);
      for (let i = 0; i < ids.length; ++i) {
        const a = ids[i]!;
        for (let j = i + 1; j < ids.length; ++j) {
          const b = ids[j]!;
          const pairResult = assess(
            reader,
            {
              pair: [a, b],
              interval: reader.interval,
              representation: "proxy",
              terminal: true,
              clearance: 0,
            },
            times,
            enclose,
          );
          if (!pairResult.success) return pairResult;
          checks.push({
            condition: ["clearance", a, b],
            interval: reader.interval,
            samples: times,
            verdict: pairResult.value.verdict,
            evidence: pairResult.value.evidence,
            findings: [],
          });
        }
      }
      return { success: true, value: checks };
    },
  };
}
