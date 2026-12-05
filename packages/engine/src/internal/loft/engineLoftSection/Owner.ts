import type { ILoftSpanOwner } from "./ILoftSpanOwner";
import type { ILoftSourceOwner } from "./ILoftSourceOwner";
import type { ILoftFamilyOwner } from "./ILoftFamilyOwner";

/** An admitted station owner of a loft section. */
export type Owner = ILoftFamilyOwner | ILoftSourceOwner | ILoftSpanOwner;
