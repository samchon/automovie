import type {
  IAutoMovieDerivedArtifact,
  IAutoMovieDesignLineage,
  IAutoMovieDesignVariant,
  IAutoMovieValidateDesignLineageDerived,
  IAutoMovieViolationAppendTextSink,
} from "@automovie/interface";

import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";
import { appendGraphCycles } from "../validation-shared/appendGraphCycles";
import { collectDeclaredIds } from "../validation-shared/collectDeclaredIds";
import type { IValidateDesignLineageDerivedSeenEntry } from "./IValidateDesignLineageDerivedSeenEntry";
import { appendCitationDefects } from "./appendCitationDefects";
import { sameStamp } from "./sameStamp";

export function validateDesignLineageDerived(
  props: IAutoMovieValidateDesignLineageDerived.IProps,
): void {
  const {
    lineage,
    subjectIds,
    phaseIds,
    variants,
    root,
    out,
  }: [
    {
      lineage: IAutoMovieDesignLineage;
      subjectIds: ReadonlySet<string>;
      phaseIds: ReadonlySet<string>;
      variants: ReadonlyMap<string, IAutoMovieDesignVariant>;
      root: string;
      out: IAutoMovieViolationAppendTextSink;
    },
  ][0] = props;
  const derivedIds: Set<string> = collectDeclaredIds(
    lineage.derived,
    `${root}.derived`,
    "derived artifact",
    out,
  );
  const stampable: Set<string> = new Set([...subjectIds, ...derivedIds]);
  const derivedById: Map<string, IAutoMovieDerivedArtifact> = new Map(
    lineage.derived.map(
      (
        artifact: IAutoMovieDerivedArtifact,
      ): [string, IAutoMovieDerivedArtifact] => [artifact.id, artifact],
    ),
  );
  const subjectBytes: Map<string, string> = new Map();
  for (const subject of lineage.subjects)
    if (subject.digest !== null) subjectBytes.set(subject.id, subject.digest);

  lineage.derived.forEach(
    (artifact: IAutoMovieDerivedArtifact, index: number): void => {
      const path: string = `${root}.derived[${index}]`;
      if (subjectIds.has(artifact.id))
        out.push(
          "type",
          `${path}.id`,
          `derived artifact id "${artifact.id}" collides with a declared subject identity`,
          artifact.id,
        );
      out.nonEmpty(`${path}.kind`, artifact.kind, "derived artifact kind");
      if (artifact.inputs.length === 0)
        out.push(
          "range",
          `${path}.inputs`,
          "a derived artifact must cite at least one input identity",
          artifact.inputs,
        );
      AutoMovieEngineValidation.validateDeclaredReferences(
        artifact.inputs,
        stampable,
        `${path}.inputs`,
        "lineage identity",
        out,
      );
      if (!AutoMovieEngineSha256DigestPattern.test(artifact.digest))
        out.push(
          "type",
          `${path}.digest`,
          `derived artifact digest must be a lowercase "sha256:" hex digest, but was ${String(artifact.digest)}`,
          artifact.digest,
        );
      if (
        !AutoMovieEngineSha256DigestPattern.test(artifact.stamp.configuration)
      )
        out.push(
          "type",
          `${path}.stamp.configuration`,
          `derived artifact configuration digest must be a lowercase "sha256:" hex digest, but was ${String(artifact.stamp.configuration)}`,
          artifact.stamp.configuration,
        );
      if (artifact.stamp.revision !== lineage.head)
        out.push(
          "type",
          `${path}.stamp.revision`,
          `derived artifact "${artifact.id}" is stale: it stamps revision "${artifact.stamp.revision}" while the work is on "${lineage.head}"`,
          artifact.stamp.revision,
        );
      if (artifact.stamp.variant !== null) {
        const variant: IAutoMovieDesignVariant | undefined = variants.get(
          artifact.stamp.variant,
        );
        if (variant === undefined)
          out.push(
            "type",
            `${path}.stamp.variant`,
            `derived artifact variant "${artifact.stamp.variant}" does not resolve`,
            artifact.stamp.variant,
          );
        else if (variant.base !== artifact.stamp.revision)
          out.push(
            "type",
            `${path}.stamp.variant`,
            `derived artifact "${artifact.id}" applies variant "${variant.id}" of revision "${variant.base}" to revision "${artifact.stamp.revision}"`,
            artifact.stamp.variant,
          );
      }
      if (artifact.stamp.phase !== null && !phaseIds.has(artifact.stamp.phase))
        out.push(
          "type",
          `${path}.stamp.phase`,
          `derived artifact phase "${artifact.stamp.phase}" does not resolve`,
          artifact.stamp.phase,
        );
      artifact.inputs.forEach((input: string, inputIndex: number): void => {
        const upstream: IAutoMovieDerivedArtifact | undefined =
          derivedById.get(input);
        if (
          upstream !== undefined &&
          !sameStamp(upstream.stamp, artifact.stamp)
        )
          out.push(
            "type",
            `${path}.inputs[${inputIndex}]`,
            `derived artifact "${artifact.id}" is stale against input "${input}", which was computed under a different revision, variant, phase, or configuration`,
            input,
          );
      });
      appendCitationDefects(artifact, subjectBytes, path, out);
    },
  );
  appendGraphCycles(
    lineage.derived.map(
      (
        artifact: IAutoMovieDerivedArtifact,
        index: number,
      ): { id: string; links: string[]; path: string; value: unknown } => ({
        id: artifact.id,
        links: artifact.inputs,
        path: `${root}.derived[${index}].inputs`,
        value: artifact.inputs,
      }),
    ),
    "derived artifact graph must be acyclic",
    out,
  );

  for (const decision of lineage.decisions) {
    const options: Set<string> = new Set(decision.options);
    const seen: Map<string, IValidateDesignLineageDerivedSeenEntry> = new Map();
    lineage.derived.forEach(
      (artifact: IAutoMovieDerivedArtifact, artifactIndex: number): void => {
        if (
          artifact.stamp.variant === null ||
          !options.has(artifact.stamp.variant)
        )
          return;
        const previous: IValidateDesignLineageDerivedSeenEntry | undefined =
          seen.get(artifact.kind);
        if (previous === undefined)
          seen.set(artifact.kind, {
            configuration: artifact.stamp.configuration,
            phase: artifact.stamp.phase,
          });
        else if (
          previous.configuration !== artifact.stamp.configuration ||
          previous.phase !== artifact.stamp.phase
        )
          out.push(
            "type",
            `${root}.derived[${artifactIndex}].stamp`,
            `derived artifact "${artifact.id}" compares alternatives of decision "${decision.id}" under a different configuration or phase than another "${artifact.kind}" artifact of the same decision`,
            artifact.stamp,
          );
      },
    );
  }
}
