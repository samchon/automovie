import type { IDetailForm } from "../detail-forms/IDetailForm";
import { BODY_DRESS } from "./BODY_DRESS";

/** What the platform shows in high detail. Behind its coping it is a plain slab. */
export const RAIL_PLATFORM_DRESS: readonly IDetailForm.Row[] = [
  [/^platform-edge-strip$/, BODY_DRESS.coping],
];
