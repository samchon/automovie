import type { IDoctorTimes } from "./IDoctorTimes";
import { readDoctorNumber } from "./readDoctorNumber";

/**
 * Read the seconds that the user asks for, or null when none are named.
 *
 * @param duration The scene's length in seconds.
 * @throws For a second after the end of the scene.
 */
export function requestDoctorTimes(
  options: ReadonlyMap<string, readonly string[]>,
  duration: number,
): IDoctorTimes | null {
  const times: number[] = (options.get("time") ?? []).map(
    (text: string): number => readDoctorNumber("time", text, "zero"),
  );
  const late: number | undefined = times.find(
    (seconds: number): boolean => seconds > duration,
  );
  if (late !== undefined)
    throw new Error(
      `doctor --time ${late} is after the end of the scene at ${duration} s.`,
    );
  const every: string | undefined = options.get("every")?.[0];
  if (every !== undefined) {
    const step: number = readDoctorNumber("every", every, "positive");
    for (let index: number = 0; index * step <= duration; ++index)
      times.push(index * step);
  }
  if (times.length === 0) return null;
  return {
    seconds: [...new Set(times)].sort((a: number, b: number): number => a - b),
    omitted: 0,
  };
}
