import type {
  IEvidenceMarkdownReference,
  IEvidenceReference,
} from "@wrtnlabs/evidence";

import type { IContractLocation } from "../../IContractLocation";
import type { AuthoredLayer } from "../../manuscript/AuthoredLayer";
import { hasStoryContract } from "../hasStoryContract";
import { createSharedReference } from "./createSharedReference";
import { layerFiles } from "./layerFiles";

/**
 * Creates the principle checklists every unit of one layer answers for itself.
 *
 * Each unit answers its layer's principles. Only the screenplay selects an
 * installed realized-text supplement. Every selected H2 answers its items.
 */
export function createPrincipleReferences(
  props: ICreatePrincipleReferencesProps,
): IEvidenceReference[] {
  return layerFiles(props.layer)
    .filter(
      (file: string): boolean =>
        file !== "realized.md" ||
        hasStoryContract(props.contracts, `principles/${file}`),
    )
    .map(
      (file: string): IEvidenceMarkdownReference =>
        createSharedReference({
          contracts: props.contracts,
          file: `principles/${file}`,
          checklist: true,
          exclusion: false,
        }),
    );
}

interface ICreatePrincipleReferencesProps {
  contracts: IContractLocation;
  layer: AuthoredLayer;
}
