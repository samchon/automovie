import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The M67 grenade, read in its Army data sheet.
 */
export const PROJECTILE_M67_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "TM 43-0001-29 (1994), M67 fragmentation grenade",
  address: "https://dn760003.eu.archive.org/0/items/milmanual-tm-43-0001-29-army-ammunition-data-sheets-for-grenades/tm-43-0001-29_army_ammunition_data_sheets_for_grenades.pdf",
  reads: "a 2.5 in steel sphere, 3.53 in long at most with its fuze, 14 oz, a 4 to 5 s fuze delay",
};
