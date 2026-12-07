import type { IEvidenceClaim, IEvidenceConfig } from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import type { IAutoMovieEvidenceConfigProps } from "../../config/IAutoMovieEvidenceConfigProps";
import { assertFilmCatalogLayout } from "../assertFilmCatalogLayout";
import { assertProductionContractLayout } from "../assertProductionContractLayout";
import { createDevelopmentContractClaims } from "../claims/createDevelopmentContractClaims";
import { createEngineeringClaims } from "../claims/createEngineeringClaims";
import { createResearchClaims } from "../claims/createResearchClaims";
import { createReferenceRoot } from "../createReferenceRoot";
import { hasMatchingFile } from "../hasMatchingFile";
import { resolveSkillsDirectory } from "../resolveSkillsDirectory";
import { createGraphConfig } from "./createGraphConfig";

/** Assemble the selected native Evidence graph at a production location. */
export function createEvidenceConfiguration(
  props: IAutoMovieEvidenceConfigProps,
): IEvidenceConfig {
  if (!path.isAbsolute(props.location))
    throw new Error(
      "Evidence location must be an absolute project directory, such as import.meta.dirname.",
    );
  assertProductionContractLayout(props.location);
  const narrative: IAutoMovieEvidenceConfigProps["narrative"] =
    props.narrative;
  const catalog: boolean =
    (props.development?.catalog === "evidence" ||
      (props.development?.catalog === undefined &&
        props.development?.composition === "evidence")) &&
    assertFilmCatalogLayout(
      props.location,
      props.development?.catalog === "evidence",
    );
  const skills: string = resolveSkillsDirectory(props);
  const root: string = createReferenceRoot(props.location, skills);

  const claims: IEvidenceClaim[] = [
    ...createEngineeringClaims({ skills: root }),
    ...structuredClone(props.claims ?? []),
  ];
  claims.push(
    ...createDevelopmentContractClaims({
      ...props.development,
      catalog: catalog ? "evidence" : "disabled",
      skills: root,
      fixedScreenplay:
        narrative?.mode === "none" && narrative.screenplay === "fixed",
      instructions:
        narrative?.mode === "none" &&
        fs.existsSync(path.join(props.location, "docs", "instructions")),
    }),
  );
  if (
    (props.development?.entities === "evidence" ||
      props.development?.composition === "evidence") &&
    (narrative?.mode === "short" || narrative?.mode === "long")
  ) {
    const layer: string = narrative.mode === "short" ? "brief" : "settings";
    const subjects: string[] = ["cast", "crowds", "props", "sets"].map(
      (domain: string): string => `docs/body/${layer}/${domain}/*.md`,
    );
    if (hasMatchingFile(props.location, subjects, []))
      claims.push({
        name: `production entities cite ${layer} subjects`,
        type: "typescript",
        files: ["src/entities/**/*.ts"],
        symbol: "type",
        reference: { type: "markdown", files: subjects, symbol: "file" },
      });
  }
  if (
    props.research === "evidence" ||
    (props.research === undefined &&
      narrative?.mode === "short" &&
      hasMatchingFile(props.location, "docs/research/**/*.md", [
        "docs/research/index.md",
      ]))
  )
    claims.push(...createResearchClaims({ skills: root }));
  if (narrative === undefined) return { severity: "error", claims };

  // Mode none adds only the caller's narrative claims; there is no layer to build.
  if (narrative.mode === "none")
    return {
      severity: "error",
      claims: [...claims, ...structuredClone(narrative.claims ?? [])],
    };

  return createGraphConfig({
    location: props.location,
    skills,
    mode: narrative.mode,
    narrativeScope: structuredClone(
      narrative.scope ?? { mode: "complete-work" },
    ),
    construction: {
      settings: "disabled",
      treatments: "disabled",
      scripts: "disabled",
      screenplay: "disabled",
      ...structuredClone(narrative.construction ?? {}),
    },
    supportClaims: claims,
    claims: structuredClone(narrative.claims ?? []),
  });
}
