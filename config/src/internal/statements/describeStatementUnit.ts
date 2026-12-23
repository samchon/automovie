import type { IEvidenceInventory } from "@wrtnlabs/evidence";

import { decodeFilePath } from "./decodeFilePath.ts";
import { statementPath } from "./statementPath.ts";

/** The declaring address of a unit, as `evidence list` prints it. */
export function describeStatementUnit(inventory: IEvidenceInventory, unitId: string, root: string): string {
  const addresses: IEvidenceInventory["addresses"] = inventory.addresses.filter(
    (address: IEvidenceInventory["addresses"][number]): boolean => address.unitId === unitId,
  );
  const declaring: IEvidenceInventory["addresses"][number] | undefined = addresses.find(
    (address: IEvidenceInventory["addresses"][number]): boolean => !decodeFilePath(address.file).endsWith("/index.ts"),
  ) ?? addresses[0];
  return declaring === undefined ? unitId : `${statementPath(declaring.file, root)}#${declaring.segments.join(".")}`;
}
