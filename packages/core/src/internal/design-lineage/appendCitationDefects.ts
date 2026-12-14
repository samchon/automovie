import type {
  IAutoMovieDerivedArtifact,
  IAutoMovieDesignAssetCitation,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/*
 * Report every imported input read without citing its current bytes once.
 */
export function appendCitationDefects(
  artifact: IAutoMovieDerivedArtifact,
  subjectBytes: ReadonlyMap<string, string>,
  path: string,
  out: IAutoMovieViolationAppendSink,
): void {
  const importedInputs: Set<string> = new Set(
    artifact.inputs.filter((input: string): boolean => subjectBytes.has(input)),
  );
  const cited: Set<string> = new Set();
  artifact.assets.forEach(
    (citation: IAutoMovieDesignAssetCitation, citationIndex: number): void => {
      const citationPath: string = `${path}.assets[${citationIndex}]`;
      const current: string | undefined = subjectBytes.get(citation.subject);
      if (!importedInputs.has(citation.subject))
        out.push(
          "type",
          `${citationPath}.subject`,
          `derived artifact "${artifact.id}" cites bytes for "${citation.subject}", which is not one of its inputs carrying imported bytes`,
          citation.subject,
        );
      else if (cited.has(citation.subject))
        out.push(
          "type",
          `${citationPath}.subject`,
          `derived artifact "${artifact.id}" cites the bytes of "${citation.subject}" twice`,
          citation.subject,
        );
      else if (citation.digest !== current)
        out.push(
          "type",
          `${citationPath}.digest`,
          `derived artifact "${artifact.id}" is stale against imported input "${citation.subject}": it was computed from ${citation.digest} while that identity now carries ${String(current)}`,
          citation.digest,
        );
      cited.add(citation.subject);
    },
  );
  // In input order, like every other per-artifact complaint; the set was filled
  // from `artifact.inputs`, so iterating it keeps that order.
  for (const input of importedInputs)
    if (!cited.has(input))
      out.push(
        "type",
        `${path}.assets`,
        `derived artifact "${artifact.id}" reads imported input "${input}" without citing the bytes it read`,
        artifact.assets,
      );
}
