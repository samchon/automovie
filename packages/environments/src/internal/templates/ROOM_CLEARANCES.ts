import type { IRoomClearance } from "./IRoomClearance";

/**
 * Published clear floor figures that a room may keep, each with its source:
 *
 * - `clearFloor`: 2010 ADA Standards 305.3, a clear floor space 30 in (760 mm) by
 *   48 in (1220 mm), its 1220 mm depth reached by a forward approach (305.5);
 * - `parallelApproach`: 2010 ADA Standards 806.2.3, a 305 clear floor space on both sides
 *   of a bed for a parallel approach, so 760 mm out from each long side and
 *   1220 mm along it;
 * - `singleAisle` and `sharedAisle`: the NKBA Kitchen Planning Guidelines' work
 *   aisle, at least 42 in (1067 mm) for one cook and 48 in (1219 mm) for more
 *   than one, spanning the run it serves.
 *
 * They are a coarse layout rule for a film set, not an accessibility or
 * building-code compliance claim.
 *
 * @reference [2010 ADA Standards 403.5.1](https://www.access-board.gov/ada/chapter/ch04/):
 *   0.915 m minimum clear width of an accessible walking surface
 */
export const ROOM_CLEARANCES: Readonly<
  Record<"clearFloor" | "parallelApproach", Readonly<Required<IRoomClearance>>> &
    Record<"singleAisle" | "sharedAisle", Readonly<IRoomClearance>>
> = {
  clearFloor: {
    depth: 1.22,
    width: 0.76,
    source:
      "2010 ADA Standards 305.3, clear floor space 30 inches (760 mm) minimum by 48 inches (1220 mm) minimum, and 305.5, forward approach (https://www.access-board.gov/ada/chapter/ch03/)",
  },
  parallelApproach: {
    depth: 0.76,
    width: 1.22,
    source:
      "2010 ADA Standards 806.2.3, a clear floor space complying with 305 on both sides of a bed, positioned for parallel approach to the side of the bed (https://www.access-board.gov/ada/chapter/ch08/)",
  },
  singleAisle: {
    depth: 1.067,
    source:
      "NKBA Kitchen Planning Guidelines, work aisle at least 42 inches (1067 mm) wide for one cook (https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf)",
  },
  sharedAisle: {
    depth: 1.219,
    source:
      "NKBA Kitchen Planning Guidelines, work aisle at least 48 inches (1219 mm) wide for more than one cook (https://kb.nkba.org/uploads/2022/05/Kitchen-Planning-Guidelines.pdf)",
  },
};
