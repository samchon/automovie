import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { createDiscoveryClaim } from "../claims/narrative/createDiscoveryClaim";
import { createInstructionCoverageClaim } from "../claims/narrative/createInstructionCoverageClaim";
import { createLayerClaims } from "../claims/narrative/createLayerClaims";
import { createOutlineClaims } from "../claims/narrative/createOutlineClaims";
import { createPopulationObligationClaims } from "../claims/narrative/createPopulationObligationClaims";
import { createReviewClaims } from "../claims/narrative/createReviewClaims";
import type { AuthoredLayer } from "../manuscript/AuthoredLayer";
import { BODY_ROOT } from "../manuscript/BODY_ROOT";
import { createEvidenceFiles } from "../manuscript/createEvidenceFiles";
import { productionLayers } from "../manuscript/productionLayers";
import type { IProductionConfigProps } from "./IProductionConfigProps";
import { assertProductionEvidenceSources } from "./assertProductionEvidenceSources";

/**
 * Composes the complete native narrative and engineering claim array.
 */
export function collectProductionClaims(
  props: IProductionConfigProps,
): IEvidenceClaim[] {
  assertProductionEvidenceSources(props);

  // The short screenplay realizes the commission using the brief's subject facts.
  const instructions: IEvidenceClaim[] = (
    props.mode === "long"
      ? (["settings", "treatments"] as const)
      : props.mode === "short"
        ? (["screenplay"] as const)
        : []
  ).flatMap(
    (layer: "settings" | "treatments" | "screenplay"): IEvidenceClaim[] => {
      const claim: IEvidenceClaim | undefined = createInstructionCoverageClaim(
        props,
        layer,
      );
      return claim === undefined ? [] : [claim];
    },
  );
  const outline: IEvidenceClaim[] =
    props.mode === "long" ? createOutlineClaims(props) : [];
  const claims: IEvidenceClaim[] = [
    ...productionLayers(props)
      .flatMap((layer: AuthoredLayer): IEvidenceClaim[] => [
        ...createLayerClaims(props, layer),
        ...createPopulationObligationClaims(props, layer),
        createDiscoveryClaim(props, layer),
      ])
      .filter((claim: IEvidenceClaim): boolean =>
        Array.isArray(claim.reference) ? claim.reference.length > 0 : true,
      ),
    ...instructions,
    ...outline,
    ...(props.claims ?? []),
    ...productionLayers(props).flatMap(
      (layer: AuthoredLayer): IEvidenceClaim[] =>
        createReviewClaims(props, layer),
    ),
  ];
  for (const claim of claims) {
    if (
      claim.type === "markdown" &&
      claim.root === BODY_ROOT &&
      claim.evidenceFiles === undefined &&
      (claim.symbol === "file" || claim.symbol === "h2")
    )
      claim.evidenceFiles = createEvidenceFiles(claim.symbol, claim.files);
  }
  return [...claims, ...(props.supportClaims ?? [])];
}
