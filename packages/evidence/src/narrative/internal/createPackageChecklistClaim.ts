import type {
  EvidenceMarkdownSymbol,
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import { PRODUCTION_CONTRACTS } from "../../internal/PRODUCTION_CONTRACTS";
import type { IPackageChecklistClaimProps } from "./IPackageChecklistClaimProps";
import { BODY_ROOT } from "./utilities/BODY_ROOT";
import { createEvidenceFiles } from "./utilities/createEvidenceFiles";
import type { IWorkContractAddress } from "./IWorkContractAddress";
import { workContractAddress } from "./workContractAddress";

/*
 * Creates one work-local contract claim.
 *
 * Every selected host answers every H2 item of the document and may not exclude
 * one. Independent review is represented by the separate review family. Set
 * `checklist: false` for a role the population distributes among its hosts
 * rather than one every host repeats.
 *
 * `symbol` is required rather than defaulted, because it is the same choice:
 * `"h2"` binds the condition to every unit, `"file"` binds it once per file.
 */
export function createPackageChecklistClaim(
  props: IPackageChecklistClaimProps,
): IEvidenceClaim {
  const documents: string[] = Array.isArray(props.document)
    ? props.document
    : [props.document];
  const addresses: IWorkContractAddress[] = documents.map(
    (document: string): IWorkContractAddress =>
      workContractAddress(document),
  );
  const canonicalDocuments: string[] = addresses.map(
    (address: IWorkContractAddress): string => address.path,
  );
  if (canonicalDocuments.length === 0)
    throw new Error("A package contract requires at least one work document.");
  if (new Set(canonicalDocuments).size !== canonicalDocuments.length)
    throw new Error(
      "A package contract cannot select the same work document twice.",
    );
  const foreign: IWorkContractAddress | undefined = addresses.find(
    (address: IWorkContractAddress): boolean =>
      address.family === undefined,
  );
  if (foreign !== undefined)
    throw new Error(
      `${foreign.path}: package contracts require one exact work/{principles,naturalness,obligations,discovery,targets}/...md address.`,
    );
  const obligation: string | undefined = canonicalDocuments.find(
    (document: string): boolean => document.startsWith("work/obligations/"),
  );
  if (obligation !== undefined)
    throw new Error(
      `${obligation}: work obligations require createPackagePopulationContract, answered once per duty by the layer's documents.`,
    );
  if (canonicalDocuments.includes("work/discovery/results.md"))
    throw new Error(
      "work/discovery/results.md: the built-in discovery claim owns this negative carrier; a package claim would duplicate it.",
    );
  const principles: string[] = canonicalDocuments.filter(
    (document: string): boolean =>
      /(?:^|[\\/])principles(?:[\\/]|-)/u.test(document),
  );
  const symbols: EvidenceMarkdownSymbol[] = Array.isArray(props.symbol)
    ? props.symbol
    : [props.symbol];
  if (symbols.length !== 1 || (symbols[0] !== "file" && symbols[0] !== "h2"))
    throw new Error(
      "Work claims on the manuscript require one file or H2 host kind.",
    );
  if (
    principles.length !== 0 &&
    (props.checklist === false || symbols.length !== 1 || symbols[0] !== "h2")
  )
    throw new Error(
      `${principles.join(", ")}: principles require an H2 checklist whose selected hosts each answer independently.`,
    );
  return {
    name: props.name,
    type: "markdown",
    root: BODY_ROOT,
    files: props.files,
    symbol: props.symbol,
    evidenceFiles: createEvidenceFiles(symbols[0], props.files),
    disabled: props.stage === "disabled" || props.inapplicable === true,
    reference: canonicalDocuments.map(
      (document: string): IEvidenceMarkdownReference => ({
        type: "markdown",
        root: PRODUCTION_CONTRACTS,
        files: [document],
        symbol: "h2",
        ...(props.checklist === false ? {} : { checklist: true }),
        noEvidenceExclude: true,
      }),
    ),
  };
}
