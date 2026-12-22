import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { requireValue } from "../requireValue";

const rate = { numerator: 24, denominator: 1 };

export namespace everydayVerdicts {
  export interface IPlayback {
    readonly motion: Motion;
    readonly reader: Reader;
  }

  export function within(
    name: string,
    value: number,
    limit: number,
    unit: "mm" | "deg",
  ): IMotionCaptureCase.IVerdict {
    function show(v: number): string {
      return unit === "mm"
        ? `${(v * 1000).toFixed(1)} mm`
        : `${v.toFixed(2)} deg`;
    }
    return { name, passed: value <= limit, detail: `${show(value)} (limit ${show(limit)})` };
  }

  export function overshoot(
    { motion, reader }: IPlayback,
    subject: string,
  ): IMotionCaptureCase.IVerdict {
    const name = `${subject} ROM overshoot`;
    const result = motion.audit.rangePeak(reader, subject, { interval: reader.interval, rate });
    return result.success
      ? within(name, result.value.value, 1e-6, "deg")
      : { name, passed: false, detail: JSON.stringify(result.errors) };
  }

  // Read both foot measurements in the same pass over the plant windows.
  export function standard(
    playback: IPlayback,
    subject: string,
    ground?: "ground",
  ): IMotionCaptureCase.IVerdict[] {
    const { motion, reader } = playback;
    const plants = motion.audit.plantPeaks(reader, { subject, rate });
    const checks: IMotionCaptureCase.IVerdict[] = [];
    function record(name: string, peak: Motion.IPlantPeak): void {
      const verdict = within(name, peak.value, 0.005, "mm");
      checks.push({
        ...verdict,
        detail: `${verdict.detail}, worst in ${peak.action} ${peak.part} at ${peak.filmSecond.toFixed(2)} s`,
      });
    }
    if (!plants.success)
      checks.push({ name: `${subject} plants`, passed: false, detail: JSON.stringify(plants.errors) });
    else {
      const slip = `${subject} foot slip`;
      if (plants.value.slip === null)
        checks.push({ name: slip, passed: false, detail: "No foot plant was observed." });
      else record(slip, plants.value.slip);
      if (ground === "ground") {
        const name = `${subject} planted foot off the floor`;
        if (plants.value.grounded === null)
          checks.push({ name, passed: false, detail: "No ground plant was observed." });
        else record(name, plants.value.grounded);
      }
    }
    checks.push(overshoot(playback, subject));
    return checks;
  }

  // Hof, Gazendam and Sinke (2005). The bow case samples the centre of mass
  // on either side of the stroke midpoint with the same pendulum length.
  export function stability(
    { motion, reader }: IPlayback,
    subject: string,
    filmSecond: number,
  ): number {
    return requireValue(motion.audit.stabilityMargin(reader, {
      subject, at: { filmSecond }, halfStep: 1 / 240, pendulumHipHeights: 1.34,
    }));
  }

  // Each grid starts anew. A comparison never crosses the gesture stroke.
  export function elbowTravel(
    { motion, reader }: IPlayback,
    subject: string,
    strokeStart: number,
    retract: number,
    end: number,
  ): Record<AutoMovieHumanSide, number> {
    const worst = { left: 0, right: 0 };
    let observed = false;
    for (const side of ["left", "right"] as const) {
      const joint: Reader.IFrameRequest = {
        type: "joint", performer: subject, path: [`${side}LowerArm`],
      };
      for (const [start, stop] of [[reader.interval.start, strokeStart], [retract, end]] as const)
        for (let frame = 1; start + frame / rate.numerator <= stop; ++frame) {
          const peak = requireValue(motion.audit.compareFrames(reader, {
            first: joint, second: joint, measure: "distance",
            firstAt: { filmSecond: start + (frame - 1) / rate.numerator },
            at: { filmSecond: start + frame / rate.numerator },
          }));
          worst[side] = Math.max(worst[side], peak.value);
          observed = true;
        }
    }
    if (!observed) throw new Error("No complete elbow frame pair outside the stroke.");
    return worst;
  }
}
