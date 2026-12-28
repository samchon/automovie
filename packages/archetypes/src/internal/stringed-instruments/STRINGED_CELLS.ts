import type { IDetailForm } from "../detail-forms/IDetailForm";
import { STRINGED_DRESS } from "./STRINGED_DRESS";

/** What high detail shows of the fittings of an instrument and its bow that fill one straight cell. */
export const STRINGED_CELLS: readonly IDetailForm.Row[] = [
  [/^scroll$/, STRINGED_DRESS.scroll],
  [/^scrollEyes$/, STRINGED_DRESS.scrollEyes],
  [/^(nut|saddle)$/, STRINGED_DRESS.strip],
  [/^winding$/, STRINGED_DRESS.winding],
  [/^screw$/, STRINGED_DRESS.screw],
  [/^(heel|tail)Button$/, STRINGED_DRESS.strapButton],
  [/^string\dPost$/, STRINGED_DRESS.tunerPost],
  [/^string\dGear$/, STRINGED_DRESS.tunerCase],
];
