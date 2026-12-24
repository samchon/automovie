import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

import type { IContractLocation } from "../../IContractLocation";
import type { IStoryDuty } from "../../manuscript/IStoryDuty";
import { hasStoryContract } from "../hasStoryContract";
import { createSharedReference } from "./createSharedReference";

/**
 * Select one shared checklist, or nothing when an optional one is absent.
 *
 * The family decides who answers and whether a reasoned negative is possible.
 */
export function createDutyReference(
  contracts: IContractLocation,
  duty: IStoryDuty,
): IEvidenceMarkdownReference | undefined {
  const file: string = `${duty.family}/${duty.file}`;
  if (duty.optional && !hasStoryContract(contracts, file)) return undefined;
  return createSharedReference({ contracts, file, ...FAMILIES[duty.family] });
}

/** How hosts answer the checklists of one family. */
interface IDutyFamily {
  /** Whether every host answers every item for itself. */
  checklist: boolean;

  /** Whether an item may be answered by a reasoned exclusion. */
  exclusion: boolean;
}

/**
 * A unit owes each principle. It records for itself whether it exposed an
 * upstream defect, which may be none. One document settles an obligation for
 * the whole layer. A search for open risks may find nothing.
 */
const FAMILIES: Readonly<Record<IStoryDuty["family"], IDutyFamily>> = {
  principles: { checklist: true, exclusion: false },
  upstream: { checklist: true, exclusion: true },
  obligations: { checklist: false, exclusion: false },
  discovery: { checklist: false, exclusion: true },
};
