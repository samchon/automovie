import type { ILoftFamilyOwner } from "./ILoftFamilyOwner";
import type { ILoftSourceOwner } from "./ILoftSourceOwner";
import type { ILoftSpanOwner } from "./ILoftSpanOwner";

/** An admitted station owner of a loft section. */
export type Owner = ILoftFamilyOwner | ILoftSourceOwner | ILoftSpanOwner;
