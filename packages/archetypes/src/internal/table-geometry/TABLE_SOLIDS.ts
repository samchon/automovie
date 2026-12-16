import type { ITableSolid } from "./ITableSolid";
import { TABLE_LEGS } from "./TABLE_LEGS";
import { TABLE_STOCK_TOP } from "./TABLE_STOCK_TOP";
import { TABLE_BAR_KNEE } from "./TABLE_BAR_KNEE";
import { TABLE_COUNTER_OVERHANG } from "./TABLE_COUNTER_OVERHANG";
import { TABLE_PUPIL_TOP } from "./TABLE_PUPIL_TOP";

/** Stock slab thickness is 40 mm except on a pupil desk. */
export const TABLE_SOLIDS: Readonly<Record<
  "dining" | "pupilDesk" | "altar" | "bar" | "counter", readonly ITableSolid[]
>> = {
  dining: [
    TABLE_STOCK_TOP,
    ...TABLE_LEGS,
  ],
  pupilDesk: [
    { type: "slab", part: "top", thickness: TABLE_PUPIL_TOP },
    ...TABLE_LEGS,
  ],
  altar: [
    TABLE_STOCK_TOP,
    { type: "pedestal", part: "pedestal-left", x: 1 },
    { type: "pedestal", part: "pedestal-right", x: -1 },
  ],
  bar: [
    TABLE_STOCK_TOP,
    { type: "base", part: "base", overhang: TABLE_BAR_KNEE },
  ],
  counter: [
    TABLE_STOCK_TOP,
    { type: "base", part: "base", overhang: TABLE_COUNTER_OVERHANG },
  ],
};
