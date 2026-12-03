import type { AutoMovieEngineViolationCollector } from "@automovie/engine";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftBodyResolvedAnchor,
} from "@automovie/interface";

/** Place pin samples on distinct film keys and check the fixed pin set. */
export function validateClothExchangePins(
  { pins, start, dt, domain }: IPinSchedule,
  findings: AutoMovieEngineViolationCollector,
): number[] {
  const times: number[] = [];
  if (pins.length < 2 || pins.length > domain.solver.maxSteps + 1) {
    findings.push(
      "range",
      "$input.pins",
      `between 2 and ${domain.solver.maxSteps + 1} fixed-step samples`,
      pins.length,
    );
    return times;
  }
  const first: ReadonlySet<number> = new Set(
    pins[0]!.map(({ particle }): number => particle),
  );
  if (first.size === 0 || first.size >= domain.mass.length)
    findings.push("range", "$input.pins[0]", "at least one held and one free cloth particle", first.size);
  for (const [step, sample] of pins.entries()) {
    const time: number = start + step * dt;
    if (!(time > (times[step - 1] ?? -Infinity) && time < Infinity))
      findings.push("temporal", "$input.start", "distinct finite film times for adjacent cloth steps", start);
    times.push(time);
    const path: string = `$input.pins[${step}]`;
    const seen: Set<number> = new Set();
    if (sample.length !== first.size)
      findings.push("physics", path, "one target for each pin from step zero", sample.length);
    for (const [index, { particle }] of sample.entries()) {
      if (!Number.isInteger(particle) || particle < 0 || particle >= domain.mass.length || !first.has(particle) || seen.has(particle))
        findings.push("range", `${path}[${index}].particle`, "a unique particle index held from step zero", particle);
      seen.add(particle);
    }
  }
  return times;
}

/** Fixed inputs used to place and check the pin samples. */
interface IPinSchedule {
  readonly pins: readonly (readonly IAutoMovieSoftBodyResolvedAnchor[])[];
  readonly start: number;
  readonly dt: number;
  readonly domain: IAutoMovieIndexedSoftCloth;
}
