import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanCarrierTotal } from "./humanCarrierTotal";
import { humanFinding } from "./humanFinding";

/**
 * Collect what is known of a person's weight. An entry that cannot be used is
 * left out and named. Without a weight, a prior or a weighed part the masses
 * stay unknown.
 *
 * @param stature Metres.
 */
export function humanSegmentMasses(
  carriers: readonly AutoMovieHumanoidBone[],
  observations: readonly Observation[],
  massKg: number | undefined,
  prior: IAutoMovieHumanInput["prior"],
  stature: number | undefined,
): IAutoMovieResult<IMeasured, Finding, null> {
  const { total, warnings } = humanCarrierTotal(massKg, prior, stature);
  const notes: Finding[] = [...warnings];
  const known: ReadonlySet<AutoMovieHumanoidBone> = new Set(carriers);
  const parts: Map<AutoMovieHumanoidBone, Observation> = new Map();
  for (const [index, row] of observations.entries()) {
    const warn = (
      kind: IAutoMovieModelReader.Finding,
      field: string,
      expected: string,
      reason: string,
    ): void => {
      notes.push({
        ...humanFinding("human.humanSegments", kind, ["segmentMasses", index, field], expected, reason),
        severity: "warning",
      });
    };
    if (!known.has(row.bone)) {
      warn(
        "reference",
        "bone",
        "a physical carrier of this person",
        `This person has no part ${row.bone}. Its mass is left out.`,
      );
      continue;
    }
    if (!(row.massKg > 0 && row.massKg < Infinity)) {
      warn(
        "range",
        "massKg",
        "positive finite kilograms",
        `${row.bone} cannot weigh ${row.massKg} kg. The entry is left out.`,
      );
      continue;
    }
    if (parts.has(row.bone))
      warn("reference", "bone", "one observation per physical carrier", `${row.bone} was weighed more than once. The last entry counts.`);
    if (!row.source.trim())
      warn("unsupported", "source", "a subject and measurement reference", `The mass of ${row.bone} names no source.`);
    parts.set(row.bone, row);
  }
  if (total === null && parts.size === 0) return {
    success: false, value: null, warnings: notes,
    errors: [humanFinding("human.humanSegments", "unsupported", ["massKg"],
      "a weight in kilograms, a survey prior or a weighed part",
      "The weight of this person is not stated, so the masses of the parts are unknown.")],
  };
  return { success: true, value: { total, parts }, warnings: notes };
}
type Observation = IAutoMovieHumanInput.ISegmentMass;

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

interface IMeasured {
  /** Weight of the whole person in kilograms, or `null` where only parts were weighed. */
  readonly total: number | null;
  /** The parts that were weighed. */
  readonly parts: ReadonlyMap<AutoMovieHumanoidBone, Observation>;
}
