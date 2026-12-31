import type {
  IAutoMovieAssetEligibility,
  IAutoMovieAssetProvenance,
  IAutoMovieCompilerQueryContext,
} from "@automovie/interface";

/**
 * Why the eligibility decision of a record does not permit one production to
 * show its current bytes, or `null`. A record without a decision is not judged.
 *
 * The decision must be made on the current bytes, and it must permit the
 * acquisition, the adaptation of a processed file and this output.
 */
export function findRefusedEligibility(
  record: Pick<
    IAutoMovieCompilerQueryContext.IData<IAutoMovieAssetProvenance>,
    "digest" | "processing" | "eligibility"
  >,
  production: string,
): string | null {
  const decision: typeof record.eligibility = record.eligibility;
  if (decision === undefined) return null;
  if (decision.digest !== record.digest)
    return `its eligibility was decided on the bytes ${decision.digest}, not ${record.digest}; decide each use again`;
  const output: IAutoMovieAssetEligibility.IOutputGrant | undefined =
    decision.outputs.find((grant): boolean => grant.production === production);
  const needed: [string, IAutoMovieAssetEligibility.IGrant | undefined][] = [
    ["acquisition", decision.acquisition],
  ];
  if ((record.processing?.length ?? 0) > 0)
    needed.push(["adaptation", decision.adaptation]);
  needed.push([`output in production "${production}"`, output]);
  for (const [use, grant] of needed) {
    if (grant === undefined)
      return `no term was decided for its ${use}, which is refused until one is`;
    if (grant.verdict !== "permitted")
      return `its ${use} is ${grant.verdict}: ${grant.term}`;
  }
  return null;
}
