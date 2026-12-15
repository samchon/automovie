import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBicycle } from "../../vehicles/land/AutoMovieArchetypeBicycle";
import { BICYCLE_DATA_GEOMETRY } from "../road-vehicle-geometry/BICYCLE_DATA_GEOMETRY";

/**
 * The band of each free dimension; every one is provisional, read at secondary
 * sources or not at all.
 */
export const BICYCLE_BANDS: Readonly<
  Record<AutoMovieArchetypeBicycle.Dimension, IAutoMovieArchetypeBand>
> = {
  wheelDiameter: AutoMovieArchetypeBand.metres(
    0.672,
    0.702,
    "ISO 5775 622 mm bead seat plus twice a 25 to 40 mm tyre (Wikipedia, ISO 5775, https://en.wikipedia.org/wiki/ISO_5775)",
    true,
  ),
  headAngle: AutoMovieArchetypeBand.of(
    "degrees",
    71,
    74,
    "road bicycle head tube angles of about 71 to 74 degrees (Wikipedia, Bicycle and motorcycle geometry, https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry; road.cc, Bike geometry 101, https://road.cc/content/feature/bike-geometry-101-learn-why-frame-angles-trail-matter-267512)",
    true,
  ),
  forkOffset: AutoMovieArchetypeBand.metres(
    0.04,
    0.055,
    "road fork offsets (rake) of 40 to 55 mm (Wikipedia, Bicycle and motorcycle geometry, https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_geometry; road.cc, How to read a bike geometry table, https://road.cc/content/feature/how-read-bike-geometry-table-268675)",
    true,
  ),
  bottomBracket: AutoMovieArchetypeBand.metres(
    0.26,
    0.29,
    BICYCLE_DATA_GEOMETRY,
    true,
  ),
  crank: AutoMovieArchetypeBand.metres(
    0.165,
    0.18,
    "crank lengths of 165 to 180 mm (Wikipedia, Crankset, https://en.wikipedia.org/wiki/Crankset)",
    true,
  ),
  stance: AutoMovieArchetypeBand.metres(
    0.15,
    0.17,
    "pedal stance width; no value was found at a source",
    true,
  ),
  saddleHeight: AutoMovieArchetypeBand.metres(
    0.62,
    0.8,
    "0.883 of an inseam of about 0.70 to 0.90 m, LeMond's rule as given by Bini, Hume and Croft 2011, Sports Med 41:463 (https://paulogentil.com/pdf/Effects%20of%20Bicycle%20Saddle%20Height%20on%20Knee%20Injury%20Risk%20and%20Cycling%20Performance.pdf); the inseam range is an estimate",
    true,
  ),
  seatAngle: AutoMovieArchetypeBand.of(
    "degrees",
    72,
    74,
    BICYCLE_DATA_GEOMETRY,
    true,
  ),
  saddleWidth: AutoMovieArchetypeBand.metres(
    0.13,
    0.16,
    "saddle width, not read at a source",
    true,
  ),
  reach: AutoMovieArchetypeBand.metres(
    0.48,
    0.56,
    "the horizontal distance from the saddle's front to the handlebar's middle (bestbikeadvice, Apply your bike fit, https://bestbikeadvice.com/en/apply-bike-fit/); the 0.48 to 0.56 m range is typical, not read at a source",
    true,
  ),
  stem: AutoMovieArchetypeBand.metres(
    0.08,
    0.13,
    "road stems of 80 to 130 mm, clamp centre to clamp centre (BikeRadar, Bike stems explained, https://www.bikeradar.com/advice/buyers-guides/bike-stems; Westbrook Cycles, Road bike stem length guide, https://westbrookcycles.co.uk/content/road_bike_stem_length_guide_and_considerations)",
    true,
  ),
  handlebarWidth: AutoMovieArchetypeBand.metres(
    0.34,
    0.5,
    "drop handlebar widths of 34 to 50 cm (Wikipedia, Bicycle handlebar, https://en.wikipedia.org/wiki/Bicycle_handlebar)",
    true,
  ),
  gripDiameter: AutoMovieArchetypeBand.metres(
    0.0222,
    0.0238,
    "22.2 mm flat bar and 23.8 mm drop bar grip areas (Wikipedia, Bicycle handlebar, https://en.wikipedia.org/wiki/Bicycle_handlebar)",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    8,
    14,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
