import type { IEvidenceCheckAnalysis } from "@wrtnlabs/evidence";

import type { IPublicEntry } from "../independentOperations.ts";
import type { IEvidenceClassification } from "./IEvidenceClassification.ts";
import type { IMirrors } from "./IMirrors.ts";

export interface IReconciliation {
  readonly problems: readonly string[];
  readonly graphClean: boolean;
  readonly graphDiagnostics: readonly { code: string; message: string }[];
  readonly classification: IEvidenceClassification;
  readonly publicEntry: IPublicEntry;
  readonly expectedClauses: ReadonlyMap<string, readonly string[]>;
  readonly mirrors: IMirrors;
  readonly expectedAnswerCount: number;
}

