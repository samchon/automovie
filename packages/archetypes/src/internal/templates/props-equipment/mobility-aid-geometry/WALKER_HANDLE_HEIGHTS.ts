import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { noted } from "../authored-measures/noted";
import type { IMobilityAidInputs } from "./IMobilityAidInputs";
import { WALKER_SOURCE } from "./WALKER_SOURCE";

/**
 * Each walker model's own handle height range, metres: the sheet's 32 to 39
 * in for the adult and 25 to 32.25 in for the junior.
 */
export const WALKER_HANDLE_HEIGHTS: Readonly<
  Record<IMobilityAidInputs.Model, IAutoMovieModelBand>
> = {
  adult: AutoMovieArchetypeDraw.band("m", 
    0.8128, // 32 in
    0.9906, // 39 in
    noted(WALKER_SOURCE, "the adult handle heights"),
  ),
  junior: AutoMovieArchetypeDraw.band("m", 
    0.635, // 25 in
    0.81915, // 32.25 in
    noted(WALKER_SOURCE, "the junior handle heights"),
  ),
};
