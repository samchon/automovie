import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionOccurrence,
  IAutoMovieProficiency,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

// Step size, drop and lean follow Bril et al. 2010 (trial-to-trial variability
// falls with skill) for anticipatory postural adjustments (Massion 1992).
const RANGES: readonly IAutoMovieMotionHumanVariation.IRange[] = [
  {
    key: "brace.stagger",
    novice: 0.3,
    elite: 0.3,
    unit: "",
    axis: "balance",
    scatter: [0.15, 0.06],
    source: {
      type: "provisional",
      missing: "the rear foot's step length of a stance set against an expected push, by skill",
    },
  },
  {
    key: "brace.knee",
    novice: 25,
    elite: 25,
    unit: "degrees",
    axis: "balance",
    scatter: [0.2, 0.08],
    source: {
      type: "provisional",
      missing: "the knee flexion of a stance set against an expected push, by skill",
    },
  },
  {
    key: "brace.lean",
    novice: 10,
    elite: 10,
    unit: "degrees",
    axis: "balance",
    scatter: [0.25, 0.1],
    source: {
      type: "provisional",
      missing: "the trunk's lean into an expected push at the set of a braced stance, by skill",
    },
  },
];

/** Quantify deterministic brace variations for an occurrence on the schedule clock. */
export function braceVariations(
  digest: Context["digest"],
  performer: string,
  action: string,
  occurrence: IAutoMovieMotionOccurrence,
  seed: string | number | undefined,
  profile: { readonly proficiency?: IAutoMovieProficiency } | undefined,
): readonly Reader.IAction["variations"][number][] {
  const skill: number = proficiencyOf(profile);
  const result: Reader.IAction["variations"][number][] = [];
  for (let i = 0; i < RANGES.length; ++i) {
    const range = RANGES[i]!;
    const mean: number = range.novice + (range.elite - range.novice) * skill;
    let value: number = mean;
    if (seed !== undefined && range.scatter !== undefined) {
      const cv: number = range.scatter[0] +
        (range.scatter[1] -
        range.scatter[0]) * skill;
      const draw: number = truncatedGaussian(digest, [
        "variation",
        seed,
        performer,
        action,
        occurrence,
        range.key,
      ]);
      value = mean * (1 + cv * draw);
    }
    result.push({ key: range.key, value, source: range.source });
  }
  return result;
}

function proficiencyOf(
  profile: { readonly proficiency?: IAutoMovieProficiency } | undefined,
): number {
  const proficiency = profile?.proficiency;
  if (!proficiency) return 0.5;
  const override = proficiency.axes?.balance;
  if (override !== undefined) return Math.min(1, Math.max(0, override));
  if (proficiency.type === "continuous")
    return Math.min(1, Math.max(0, proficiency.p));
  return proficiency.level === "novice"
    ? 0
    : proficiency.level === "amateur"
      ? 1 / 3
      : proficiency.level === "trained"
        ? 2 / 3
        : 1;
}

function truncatedGaussian(
  digest: Context["digest"],
  key: readonly unknown[],
): number {
  const prefix: number = "sha256:".length;
  const h1: string = digest([...key, 0]);
  const h2: string = digest([...key, 1]);
  const u1: number = Math.max(
    Number.EPSILON,
    Number.parseInt(h1.slice(prefix, prefix + 13), 16) * Number.EPSILON,
  );
  const u2: number = Number.parseInt(h2.slice(prefix, prefix + 13), 16) *
    Number.EPSILON;
  const z: number = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return Math.min(2, Math.max(-2, z));
}
