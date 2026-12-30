import { isDeepStrictEqual } from "node:util";

import type { IPairedBodyComparisonReport } from "./IPairedBodyComparisonReport";
import type { IPairedBodyReferenceRecord } from "./IPairedBodyReferenceRecord";
import { evaluatePairedBodyProtocol } from "./evaluatePairedBodyProtocol";

type Population = "lean" | "average" | "highBMI";
type ITrial = {
  readonly population: Population;
  readonly reference: IPairedBodyReferenceRecord;
  readonly head: Parameters<typeof evaluatePairedBodyProtocol>[1];
  readonly humanSurface: NonNullable<Parameters<typeof evaluatePairedBodyProtocol>[2]>;
};

/**
 * Compare the six independently measured adult controls and a single-pin
 * perturbation of each. The caller supplies the same person's resolved head,
 * native evaluation settings and observed surfaces for each pair. Only the
 * target of the named pin may change. A preset cannot certify a changed pin.
 */
export function comparePairedBodyTrials(
  pairs: readonly { readonly original: ITrial; readonly edited: ITrial; readonly control: string }[],
) {
  const required = new Set(["female", "male"].flatMap((sex) =>
    ["lean", "average", "highBMI"].map((population) => `${sex}/${population}`)));
  const errors: string[] = [];
  const seen = new Set<string>();
  const kind = pairs[0]?.original.reference.provenance.comparisonKind;
  if (kind === "presetRemeasured") errors.push("A preset has no independently editable pin.");
  const results = pairs.map(({ original, edited, control }) => {
    const base = original.reference;
    const next = edited.reference;
    const group = `${base.sex}/${original.population}`;
    if (!required.delete(group)) errors.push(`Duplicate population ${group}.`);
    if (seen.has(base.provenance.identityVersion))
      errors.push(`${group} reuses another participant's identity.`);
    seen.add(base.provenance.identityVersion);
    if (original.population !== edited.population || base.sex !== next.sex ||
        base.ageYears !== next.ageYears || base.statureMm !== next.statureMm ||
        base.massKg !== next.massKg || base.provenance.comparisonKind !== kind ||
        !isDeepStrictEqual(base.provenance, next.provenance) || !isDeepStrictEqual(base.frame, next.frame) ||
        !isDeepStrictEqual(original.head, edited.head))
      errors.push(`${group} changed more than its body control.`);
    let changed = 0;
    for (const pin of base.constraints) {
      const other = next.constraints.find((p) => p.name === pin.name && p.side === pin.side);
      if (!other || pin.unit !== other.unit || pin.siteDefinition !== other.siteDefinition ||
          pin.active !== other.active || pin.min !== other.min || pin.max !== other.max ||
          (pin.target !== other.target && pin.name !== control))
        errors.push(`${group} changed ${pin.name} outside the requested intervention.`);
      if (other && pin.target !== other.target) ++changed;
    }
    if (changed !== 1 || base.constraints.length !== next.constraints.length)
      errors.push(`${group} must change exactly one control.`);
    const evaluate = (trial: ITrial) => evaluatePairedBodyProtocol(
      trial.reference, trial.head, trial.humanSurface,
      { expectedPosture: base.frame.posture, expectedComparisonKind: base.provenance.comparisonKind },
    );
    const before = evaluate(original);
    const after = evaluate(edited);
    const delta = (field: string, key: keyof IPairedBodyComparisonReport["tapeResidualsMm"][string]) => {
      const a = before.tapeResidualsMm[field];
      const b = after.tapeResidualsMm[field];
      return a && b ? b[key] - a[key] : null;
    };
    const responses = Object.keys(before.tapeResidualsMm).map((field) => ({
      field,
      target: delta(field, "targetMm"),
      achieved: delta(field, "achievedMm"),
      humanFromTargets: delta(field, "humanFromTargetsMm"),
      humanFromAchieved: delta(field, "humanFromAchievedMm"),
    }));
    return { group, control, before, after, responses };
  });
  for (const missing of required) errors.push(`Missing ${missing}.`);
  return {
    verified: !errors.length && results.every(({ before, after }) => before.verified && after.verified),
    syntheticControlPassed: !errors.length && results.every(({ before, after }) =>
      before.syntheticControlPassed && after.syntheticControlPassed),
    errors,
    results,
  };
}

