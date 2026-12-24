import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/**
 * Authored shares and colors for the parts of the 6-pdr field gun without a
 * published figure.
 *
 * - `cascabel`: the cascabel's knob radius as a share of the base-ring's.
 * - `stockDepth`: the stock's depth as a share of its width, the
 *   trunnion-plates' read 9.6 in.
 * - `spoke`: a spoke's radius as a share of the tire's width.
 * - `nave`: the nave's radius as a multiple of the axle arm's.
 * - `naveLength`: the nave's length as a multiple of the tire's width.
 * - `handspike`: the share of the trail handspike's read 53 in that stands
 *   behind the trail's end where the hands take it; its seat in the trail's
 *   rings is not given (searched: the 1861 Ordnance Manual's handspike table
 *   and Plate 2, Gibbon).
 */
export const FIELD_GUN_SHARES: Readonly<AutoMovieArchetypeCannon.IFieldGunBuild> = {
  cascabel: 0.5,
  stockDepth: 0.75,
  spoke: 0.25,
  nave: 3,
  naveLength: 3,
  handspike: 0.5,
  tubeColor: "#8c6a3a",
  woodColor: "#6b5a3e",
  ironColor: "#3f4246",
};
