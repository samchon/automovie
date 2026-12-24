import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";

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
    function record(name: string, peak: Motion.IPlantPeak, limit: number): void {
      const verdict = within(name, peak.value, limit, "mm");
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
      else record(slip, plants.value.slip, Tolerance.FILM_SLIP);
      if (ground === "ground") {
        const name = `${subject} planted foot off the floor`;
        if (plants.value.grounded === null)
          checks.push({ name, passed: false, detail: "No ground plant was observed." });
        else record(name, plants.value.grounded, Tolerance.FILM_SITE);
      }
    }
    checks.push(overshoot(playback, subject));
    return checks;
  }
}
