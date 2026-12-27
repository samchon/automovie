import type { IAutoMovieStagingAddress } from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import { nameStatement } from "./nameStatement";

/** Resolve the occurrence before asking what force its two frames exchange. */
export function loadStatement(context: IMeasureContext, address: IAutoMovieStagingAddress): number | string {
  const index = context.statementAt(address);
  const resolved = context.staging.statements[index];
  return resolved?.statement.type === "relation" && resolved.frames.length >= 2
    ? index : `staging relation ${nameStatement(address)}`;
}
