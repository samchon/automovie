import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";
import { BAG_LOADS } from "../container-geometry/BAG_LOADS";
import { BAG_ATTACHE_SOURCE } from "./BAG_ATTACHE_SOURCE";
import { BAG_BACKPACK_SOURCE } from "./BAG_BACKPACK_SOURCE";
import { BAG_DUFFEL_SOURCE } from "./BAG_DUFFEL_SOURCE";
import { BAG_HANDBAG_SOURCE } from "./BAG_HANDBAG_SOURCE";
import { BAG_NIOSH_HANDLE } from "./BAG_NIOSH_HANDLE";
import { BAG_NIOSH_WEBBING } from "./BAG_NIOSH_WEBBING";
import { BAG_STRAP_SOURCE } from "./BAG_STRAP_SOURCE";
import { BAG_TOOLBOX_SOURCE } from "./BAG_TOOLBOX_SOURCE";
import { BAG_TOTE_SOURCE } from "./BAG_TOTE_SOURCE";

/** The band of each bag dimension, by kind, with its source. */
export const BAG_BANDS: typeof AutoMovieArchetypeBag.BANDS = {
  tote: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(
      9.5 * AutoMovieArchetypeUnits.INCH,
      17 * AutoMovieArchetypeUnits.INCH,
      BAG_TOTE_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      10.5 * AutoMovieArchetypeUnits.INCH,
      15 * AutoMovieArchetypeUnits.INCH,
      BAG_TOTE_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      5 * AutoMovieArchetypeUnits.INCH,
      7.5 * AutoMovieArchetypeUnits.INCH,
      BAG_TOTE_SOURCE,
      true,
    ),
    handleDrop: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.INCH,
      8 * AutoMovieArchetypeUnits.INCH,
      BAG_TOTE_SOURCE,
      true,
    ),
    strapDrop: AutoMovieArchetypeBand.metres(
      21.75 * AutoMovieArchetypeUnits.INCH,
      25 * AutoMovieArchetypeUnits.INCH,
      BAG_STRAP_SOURCE,
      true,
    ),
    handleDiameter: BAG_NIOSH_WEBBING,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.4,
      0.9,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  backpack: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(
      0.27,
      13 * AutoMovieArchetypeUnits.INCH,
      BAG_BACKPACK_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.38,
      16.7 * AutoMovieArchetypeUnits.INCH,
      BAG_BACKPACK_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.13,
      8.5 * AutoMovieArchetypeUnits.INCH,
      BAG_BACKPACK_SOURCE,
      true,
    ),
    handleDiameter: BAG_NIOSH_WEBBING,
    mass: AutoMovieArchetypeBand.of("kg", 0.3, 0.3, BAG_BACKPACK_SOURCE, true),
  },
  suitcase: {
    load: BAG_LOADS.suitcase,
    handleDiameter: BAG_NIOSH_HANDLE,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3.2,
      4.3,
      "Rimowa Essential and Classic Cabin, 3.2 and 4.3 kg, product pages seen only in search results",
      true,
    ),
  },
  briefcase: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(0.415, 0.452, BAG_ATTACHE_SOURCE, true),
    height: AutoMovieArchetypeBand.metres(0.35, 0.394, BAG_ATTACHE_SOURCE, true),
    depth: AutoMovieArchetypeBand.metres(0.085, 0.147, BAG_ATTACHE_SOURCE, true),
    handleDiameter: BAG_NIOSH_HANDLE,
    mass: AutoMovieArchetypeBand.of("kg", 2.3, 2.95, BAG_ATTACHE_SOURCE, true),
  },
  toolbox: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(0.482, 0.482, BAG_TOOLBOX_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.25, 0.25, BAG_TOOLBOX_SOURCE),
    depth: AutoMovieArchetypeBand.metres(0.254, 0.254, BAG_TOOLBOX_SOURCE),
    handleDiameter: BAG_NIOSH_HANDLE,
    mass: AutoMovieArchetypeBand.of("kg", 1.5, 1.5, BAG_TOOLBOX_SOURCE, true),
  },
  handbag: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(0.3, 0.3, BAG_HANDBAG_SOURCE),
    height: AutoMovieArchetypeBand.metres(0.28, 0.28, BAG_HANDBAG_SOURCE),
    depth: AutoMovieArchetypeBand.metres(0.2, 0.2, BAG_HANDBAG_SOURCE),
    handleDrop: AutoMovieArchetypeBand.metres(
      0.11,
      0.12,
      BAG_HANDBAG_SOURCE,
      true,
    ),
    handleDiameter: BAG_NIOSH_HANDLE,
    mass: AutoMovieArchetypeBand.of("kg", 0.24, 0.24, BAG_HANDBAG_SOURCE, true),
  },
  duffel: {
    load: BAG_LOADS.carried,
    width: AutoMovieArchetypeBand.metres(
      25 * AutoMovieArchetypeUnits.INCH,
      25 * AutoMovieArchetypeUnits.INCH,
      BAG_DUFFEL_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      14 * AutoMovieArchetypeUnits.INCH,
      14 * AutoMovieArchetypeUnits.INCH,
      BAG_DUFFEL_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      14 * AutoMovieArchetypeUnits.INCH,
      14 * AutoMovieArchetypeUnits.INCH,
      BAG_DUFFEL_SOURCE,
      true,
    ),
    handleDiameter: BAG_NIOSH_HANDLE,
    mass: AutoMovieArchetypeBand.of("kg", 1.62, 1.62, BAG_DUFFEL_SOURCE, true),
  },
};
