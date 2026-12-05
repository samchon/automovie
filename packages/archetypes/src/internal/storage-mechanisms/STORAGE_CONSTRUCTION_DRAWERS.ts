import "@automovie/engine";
import { STORAGE_CONSTRUCTION_STEEL } from "./STORAGE_CONSTRUCTION_STEEL";
import { STORAGE_CONSTRUCTION_WOOD } from "./STORAGE_CONSTRUCTION_WOOD";

import type { IStorageConstructionDrawersEntry } from "./IStorageConstructionDrawersEntry";

/*
 * How createStorage builds each kind of cabinet: a wardrobe, a chest of
 * drawers or a filing cabinet, a locker and a bookcase, each standing on the
 * floor at the origin with its front toward `+Z`.
 */
/**
 * How each drawer cabinet is made: `count`, its drawers, a chest's three and
 * the HON 510's four; `pulls`, whether each drawer front carries a bar pull,
 * which no source read places on the filing cabinet; `color`, its finish.
 */
export const STORAGE_CONSTRUCTION_DRAWERS: Readonly<
  Record<"chest" | "filingCabinet", Readonly<IStorageConstructionDrawersEntry>>
> = {
  chest: { count: 3, pulls: true, color: STORAGE_CONSTRUCTION_WOOD },
  filingCabinet: {
    count: 4,
    pulls: false,
    color: STORAGE_CONSTRUCTION_STEEL,
  },
};
