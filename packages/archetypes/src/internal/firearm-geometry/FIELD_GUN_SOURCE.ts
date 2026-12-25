import type { IAutoMovieModelSource } from "@automovie/interface";

import { noted } from "../authored-measures/noted";
import { together } from "../authored-measures/together";
import { FIELD_GUN_GIBBON_SOURCE } from "./FIELD_GUN_GIBBON_SOURCE";
import { ORDNANCE_MANUAL_1862_SOURCE } from "./ORDNANCE_MANUAL_1862_SOURCE";

/**
 * The 6-pdr field gun's sources: the tube's table (p. 19), the carriage's
 * (p. 74), the wheel's and axle's (p. 68), the vent (p. 16), Plate 2, and
 * Gibbon's vent and trunnions.
 */
export const FIELD_GUN_SOURCE: IAutoMovieModelSource = together(
  noted(
    ORDNANCE_MANUAL_1862_SOURCE,
    "Principal Dimensions and Weights of Guns, Model 1839-1844, brass field 6-pdr, p. 19; Principal Dimensions and Weights of Field-Gun Carriages and Limbers, 6-pdr gun, p. 74; Wheels No. 1 and Axle-Trees No. 1, p. 68; the vent, p. 16; Plate 2, Field Carriage, undimensioned",
  ),
  noted(FIELD_GUN_GIBBON_SOURCE, "pp. 60, 62 and 306"),
);
