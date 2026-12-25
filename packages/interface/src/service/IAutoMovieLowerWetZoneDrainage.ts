import type { IAutoMovieConstraintError } from "../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieFluidDomain } from "../fluid/IAutoMovieFluidDomain";
import type { IAutoMovieServiceNetwork } from "./IAutoMovieServiceNetwork";

/**
 * A wet zone and existing fluid domain to which the zone's liquid inlets and
 * drains are appended.
 */
export namespace IAutoMovieLowerWetZoneDrainage {
  /**
   * The augmented fluid domain. Beside errors it lacks the flows that they name,
   * and an unknown zone leaves it as it was.
   */
  export type IResult = IAutoMovieResult<
    IAutoMovieFluidDomain,
    IAutoMovieConstraintError
  >;

  /**
   * A wet zone and existing fluid domain to which the zone's liquid inlets and
   * drains are appended.
   *
   * This is the seam that keeps one model of moving water. The service graph
   * states where water is delivered and where it is taken away; the
   * shallow-water domain states how it then moves. Rather than inventing a
   * second, weaker account of flow inside the building record, the zone's
   * supply ports become the domain's declared sources and its drains become the
   * domain's declared drains, at the lattice cells they actually stand over. A
   * basin that fills, overflows and empties is then the fluid solver's ordinary
   * business, and its mass ledger is the same one every other domain is checked
   * with.
   *
   * The sill of a derived drain is the bed elevation of its own cell, which is
   * what a plain floor gully is: it opens the moment water stands on the floor
   * above it. A weir with a raised sill is a different fixture and is authored
   * on the domain directly.
   *
   * Every inlet in the room becomes a source when its system brings a liquid, including the inlet of a
   * fitting that merely passes the medium on. That is not a double count: such
   * a fitting declares `0`, so it lowers to a source that delivers nothing, and
   * the water is counted once where it is actually drawn. Dropping those inlets
   * by node kind would instead make `kind` decide a hydraulic quantity the
   * port's own `demand` already states.
   *
   * The network is expected to have been validated already; this lowering
   * answers only for the placement it performs, not for the graph it reads.
   *
   * The lowering reports unknown references, off-lattice nodes, incompatible
   * units and id collisions. Each of them leaves out its own flow alone. The
   * input domain stays as it is.
   */
  export interface IProps {
    /**
     * Borrowed previously admitted graph. The units of a selected inlet or
     * outlet and of its system are checked for cubic-meter-per-second, since a
     * medium may be stated in others; no conversion is performed.
     */
    network: IAutoMovieServiceNetwork;

    /**
     * Wet-zone id whose space selects supply nodes and whose drains list
     * selects drainage nodes.
     */
    zone: string;

    /**
     * Borrowed admitted fluid domain whose world X/Z grid locates nodes. The
     * result copies source/drain arrays and shares unchanged grid, bed and
     * authored entries.
     */
    domain: IAutoMovieFluidDomain;
  }
}
