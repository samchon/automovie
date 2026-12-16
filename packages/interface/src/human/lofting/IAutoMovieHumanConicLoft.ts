import type { IAutoMovieLoftRelief } from "../../construction/assembly/IAutoMovieLoftRelief";
import type { IAutoMovieViewAxis } from "../../construction/chart/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanConicRecentre } from "./IAutoMovieHumanConicRecentre";
import type { IAutoMovieHumanConicSection } from "./IAutoMovieHumanConicSection";

/**
 * Conic-family paths, section fields, chart roll and terminal caps in
 * millimetres and radians. Runtime construction and admission remain with
 * AutoMovieHumanConicLoft in Human.
 */
export namespace IAutoMovieHumanConicLoft {
  /** The complete authored definition of one part. */
  export interface IFamily {
    /**
     * Native source authority for this generation, or the authored wall when
     * absent.
     */
    native?: INative;

    /** Chain name. */
    name: string;

    /** Path centres: the first end, the joints and the last end, mm. */
    centres: AutoMovieVector3Tuple[];

    /** Half arclength of the turn at each interior centre, mm. */
    halves: number[];

    /**
     * The chart's `u` direction at the first segment before it is squared to
     * the path.
     */
    up: AutoMovieVector3Tuple;

    /**
     * The chart's roll about the path; absent, none. A part whose sections
     * turn in their planes along the path (a sheet that curls along its
     * length, as the ear's plate does from the lobule up to the helix's top)
     * keeps its long axis on `u` only if the chart turns with it: read in a
     * chart carried by the path alone, its extremes trade places as it turns,
     * and a field that follows one extreme jumps to the next.
     */
    roll?: IRoll;

    /**
     * The line the sections are centred on, as its shift from the path at
     * each knot in the section chart (the rolled chart, where the family
     * rolls); absent, the path itself. The path through `centres` is the
     * line the frames and the poses are carried on; the sections' own centres
     * stand off it wherever the flesh is not centred on that line (the Human
     * skill's Centres Before Curves, step 2), and `values` are written about
     * this origin line, on the path's own section planes
     * (`AutoMovieHumanConicRecentre.axis`). A line whose every shift is zero is
     * the path itself.
     */
    origin?: IAutoMovieHumanConicRecentre.ILine;

    /** The anchors every section is read through. */
    layout: IAutoMovieHumanConicSection.ILayout;

    /** Shared station knots, arclength from the first centre, mm. */
    knots: number[];

    /** Knot values by section field then knot. */
    values: number[][];

    /** Match the two conic curvatures at an anchor through a local span. */
    curvatureMatch?: ICurvatureMatch;

    /** Reliefs composed onto the wall; absent means none. */
    reliefs?: IAutoMovieLoftRelief[];

    /**
     * Where the part closes in a point, toward its first knot and toward its
     * last; null leaves that end an open section.
     */
    tips?: [ITip | null, ITip | null];

    /**
     * Largest distance between two neighbouring phases at the part's widest
     * section, mm; absent, `PHASE_MM`. A small part whose skin turns within a
     * few millimetres takes a finer pitch: at 4 mm the ear's thin rim was
     * sampled by three phases and its edge drew a row of teeth.
     */
    pitch?: number;

    /**
     * Largest step between neighbouring phases, radians, beside the finest
     * relief net's columns: the mesh's density round the part held apart from
     * its nets'. One reference trunk took its phases from its finest net, the
     * eyes' at 105 columns (0.016 rad); with that net coarsened to 73 columns
     * for its own sake the whole face's mesh went from about 400 phases round
     * to 270 and read in level bands and blocks.
     */
    phase?: number;

    /**
     * Largest turn of a ring's tangent between two neighbouring phases,
     * radians; absent, the phases are uniform. With it the phases are spaced by
     * how fast the rings turn as well as by `pitch`: at every phase the density
     * is the most any ring asks there, its length over `pitch` or its turn over
     * this, so a sharp edge that only some sections have (a sole's) takes its
     * phases close together where it stands, and the rest of the part keeps its
     * spacing. One reference leg on uniform phases set by its thigh's girth
     * turned by up to 0.83 rad between two of them round the forefoot's outer
     * edge, which showed as level stripes.
     */
    turn?: number;
  }

  /** A section anchor and its station interval for matching adjacent curvatures. */
  export interface ICurvatureMatch {
    /** Index of the shared anchor in the section layout. */
    anchor: number;

    /** Millimetres of station for rise, full match, release and end, increasing. */
    stations: readonly [number, number, number, number];
  }

  /**
   * A roll of a part's chart about its path: at each station the chart
   * carried by the path is turned by the angle, from `u` toward `v`, so the
   * frames stay C2.
   *
   * Without `eases` the angle is a natural cubic through its values at its own
   * knots (straight past the first and the last): a shape drawn through
   * authored knots, such as a sheet that curls along its path. One cubic
   * through all its knots is not zero between knots of zero, so it is no law
   * for a twist that belongs to one stretch.
   *
   * With `eases` the angle is local: between two neighbouring knots it goes
   * from the first value to the second along a line whose slope rises from
   * nothing over the first knot's ease and falls to nothing over the second's,
   * each by the quintic smoothstep, and it holds the first value before the
   * first knot and the last past the last. With a stretch `L` long, eases `a`
   * and `b` and a difference `d`, the slope between the eases is `d / (L - (a +
   * b) / 2)`. The angle's first and second derivatives vanish at every knot, so
   * two knots of one value hold it exactly and a twist never reaches a stretch
   * that has none (`AutoMovieHumanConicPose.twist`).
   */
  export interface IRoll {
    /**
     * Stations of the angle's knots, mm, increasing; at least two.
     *
     * @minItems 2
     */
    knots: number[];

    /** The angle at each knot, radians. */
    values: number[];

    /**
     * The length over which the angle's slope rises or falls beside each knot,
     * mm, one finite nonnegative value per knot. Where the angle changes,
     * the two eases together fit within the stretch. A constant stretch
     * uses neither ease. When omitted, the angle follows a natural cubic.
     */
    eases?: number[];
  }

  /**
   * One closed end of a part.
   *
   * Between `from` and `tip` the part is its section at `from` shrunk by one
   * factor, with that section's tangent angles and shoulders kept. With `t = d
   * / H`, `d` the distance to the tip and `H` that of `from`, the factor is `g
   * = sqrt(P(t))` for the cubic `P(t) = a t + b t^2 + c t^3`: upright at the
   * tip (`a > 0`, so `g` grows as `sqrt(t)`), 1 at `from`, leaving `from` at
   * the wall's own taper `q = H mu` (`mu` the wall's relative growth per
   * millimetre away from the tip) and bending there as the wall bends (`g'' =
   * k`, the wall's relative second derivative times `H^2`), so the cap
   * continues the wall without a crease in its slope or its curvature. Those
   * three conditions at `t = 1`, `P = 1`, `P' = 2 q` and `P'' = 2 q^2 + 2 k`,
   * give `c = (1 - q)^2 + k`, `b = 2 q - 1 - 2 c` and `a = 1 - b - c = 2 (1 -
   * q) + c`; `c` is held at 0 or more, which keeps `P` positive on the cap.
   * With `c = 0` this is the conic `P = 2 (1 - q) t + (2 q - 1) t^2`, which
   * bends by `-(1 - q)^2` at `from`: the earlier law, which met the slope of
   * every wall but not its bend and left a ring round every finger's and toe's
   * tip, where the wall runs on straight.
   */
  export interface ITip {
    /**
     * Station of the last section the fields own, between the first and the
     * last knot, mm.
     */
    from: number;

    /** Station of the point, mm. */
    tip: number;

    /**
     * The end is not the figure's skin: buried inside another part, as a
     * digit's root inside its limb, or under the digits merged onto it, as a
     * hand's or a foot's closed end. It closes as the conic (`c = 0`), the
     * slimmest the law allows, instead of bending on as its wall bends: the
     * fuller cap brought the foot's end 5.9 mm below the sole and moved where
     * the outer digits come out of their limbs' ends.
     */
    covered?: boolean;

    /**
     * The point of the chart, `[u, v]` mm, the cap's sections gather about
     * while it closes, when the end's top does not stand over the path. A
     * coordinate `x` of the cap is `x g + 2 c g (1 - g)^2` for its centre's
     * coordinate `c`: at `from` it and its slope in `g` are the plain cap's, so
     * the cap leaves the wall as before; it bulges toward the centre over its
     * middle, by `8 c / 27` at most at `g = 1 / 3`; and it still closes on the
     * path, where the pole is, since `x / g` tends to `x + 2 c`, which keeps
     * the path inside every section while `|2 c|` is less than the section's
     * extent on the far side. On one reference crown the path ran behind the
     * skull's top, and the plain cap shrank the last section, whose extent
     * behind the path was less than half its extent in front, toward the path:
     * the back of the crown stood 4 mm proud of the measured contour and the
     * top was a flat lid with a corner behind.
     */
    centre?: [number, number];

    /**
     * Each coordinate of the cap takes the taper and the bend of its own
     * outline at `from`, instead of the mean extent's. One factor for the whole
     * section met the mean slope but not each side's: on one reference crown
     * section, whose front and back narrow at different rates, the shared
     * factor took about twice the front's taper and under two thirds of the
     * back's, a dip at the crown's front and a corner at its back. A
     * coordinate within `OWN_LEAST` of the section's size of zero keeps the
     * shared factor, since its relative change has no meaning there.
     */
    own?: boolean;

    /**
     * How many rings the cap is meshed in between its first section and its
     * tip; absent, one at each of its knots (`CAP_KNOTS`). A dome turns its
     * normal through a quarter turn over its rings, and twelve showed as a
     * bullseye of flat bands on a toe's tip.
     */
    rings?: number;
  }

  /**
   * Read the conic family's field vector at station s, measured in millimetres
   * along its path. Field order and units follow the family's section
   * layout.
   */
  export type ReaderResult = (s: number) => number[];

  /**
   * Source and reflection functions for a native family generated in one
   * invocation.
   */
  export interface INative {
    /** Actual complete section-plane source in figure-world mm. */
    axis: IAutoMovieViewAxis.IAxis;
    /**
     * Canonical full source in caller cap/relief scope, without loft or turn
     * sampling.
     */
    source: (family: IFamily) => IAutoMovieViewPart;
    /**
     * Original source producer, including every scalar, cap and actual
     * requested relief scope.
     */
    part: (family: IFamily, stations: number[]) => IAutoMovieViewPart;
    /**
     * The same original law in the reflected chart, retaining its source clock
     * and all native derivatives.
     */
    mirror: (family: IFamily, name: string) => IFamily;
  }
}
