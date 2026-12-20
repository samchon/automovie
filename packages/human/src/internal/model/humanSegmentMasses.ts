import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

type Observation = IAutoMovieHumanInput.ISegmentMass;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

interface IMeasured {
  readonly mass: number;
  readonly ordered: readonly Observation[];
}

export function humanSegmentMasses(
  carriers: readonly AutoMovieHumanoidBone[],
  observations: readonly Observation[],
  massKg: number | undefined,
  prior: IAutoMovieHumanInput["prior"],
): IAutoMovieResult<IMeasured, Finding, null> {
  const errors: Finding[] = [];
  const total: number | undefined = massKg ?? (prior?.type === "mass" ? prior.massKg : undefined);
  if (prior?.type === "bmi" || total === undefined || !(total > 0 && Number.isFinite(total)) ||
      (prior && prior.massKg !== total))
    errors.push(humanFinding("human.humanSegments", "unsupported", ["massKg"],
      "an independent measured total in kilograms", "Missing, invalid or conflicting body mass."));
  const required: Set<AutoMovieHumanoidBone> = new Set(carriers);
  const found: Map<AutoMovieHumanoidBone, Observation> = new Map();
  for (const [index, row] of observations.entries()) {
    const path: (string | number)[] = ["segmentMasses", index];
    if (!required.has(row.bone) || found.has(row.bone))
      errors.push(humanFinding("human.humanSegments", "reference", [...path, "bone"],
        "one observation per physical carrier", `Unknown or duplicate mass for ${row.bone}.`));
    else found.set(row.bone, row);
    if (!row.source.trim())
      errors.push(humanFinding("human.humanSegments", "unsupported", [...path, "source"],
        "a subject and measurement reference", `Unattributed mass for ${row.bone}.`));
    if (!(row.massKg > 0 && Number.isFinite(row.massKg)))
      errors.push(humanFinding("human.humanSegments", "range", [...path, "massKg"],
        "positive finite kilograms", `Invalid mass for ${row.bone}.`));
  }
  const ordered: Observation[] = [];
  for (const bone of carriers) {
    const row = found.get(bone);
    if (row) ordered.push(row);
    else errors.push(humanFinding("human.humanSegments", "unsupported", ["segmentMasses"],
      `a separate mass for ${bone}`, `Missing measured mass for ${bone}.`));
  }
  if (errors.length || total === undefined) return { success: false, value: null, errors };
  // Neumaier summation for positive terms, stdlib blas 12744ed19ca7
  // ext/base/dsumkbn/lib/ndarray.js:89-100 and test/test.dsumkbn.js:42-65.
  let sum: number = 0;
  let correction: number = 0;
  for (const { massKg: mass } of ordered) {
    const next: number = sum + mass;
    correction += sum >= mass ? (sum - next) + mass : (mass - next) + sum;
    sum = next;
  }
  if (sum + correction !== total)
    return { success: false, value: null, errors: [humanFinding(
      "human.humanSegments", "range", ["segmentMasses"], "masses summing to the measured body mass",
      `The carrier total differs from ${total} kg.`,
    )] };
  return { success: true, value: { mass: total, ordered } };
}
