import type { ILoftSpanOwner } from "./ILoftSpanOwner";
import type { ILoftSourceOwner } from "./ILoftSourceOwner";
import type { ILoftFamilyOwner } from "./ILoftFamilyOwner";

/*
 * One admitted explicit station owner or genuine legacy absence.
 */
export type Owner = ILoftFamilyOwner | ILoftSourceOwner | ILoftSpanOwner;
