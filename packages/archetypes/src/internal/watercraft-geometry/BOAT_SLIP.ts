import type { IAutoMovieVehicle } from "@automovie/interface";

/**
 * The sweep the blade travels entering the water after the catch and leaving it
 * before the finish, degrees: 7.7 and 14.1, the men's single sculls' catch and
 * finish slips below 196 N and 98 N of gate force (Holt et al. 2020, Frontiers
 * in Sports and Active Living 2:589013, Table 1), the source of
 * `BOAT_OARS_ARC`. Those are sliding-seat boats; a fixed thwart's slips no
 * source read gives, so on a rowboat this is a provisional value.
 */
export const BOAT_SLIP: Readonly<IAutoMovieVehicle.ISlip> = {
  catch: 7.7,
  finish: 14.1,
};
