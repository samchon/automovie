/**
 * Type contracts exchanged by AutoMovieHumanFootPrior; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanFootPrior {
  /** One toe. */
  export interface IToe {
    /** Tip `[a, u]`. Reference median, awaiting a published value. */
    tip: readonly [number, number];

    /**
     * Across place of the toe's line at its metatarsal head, `u`. Reference
     * median.
     */
    head: number;

    /** Height of its metatarsal head's centre, foot lengths. Reference median. */
    height: number;

    /** Breadth of the toe, foot breadths. Reference median. */
    breadth: number;

    /** Depth over breadth. Reference median. */
    depth: number;

    /** The distal pulp's breadth over the shaft's. Reference median. */
    pulp: number;

    /**
     * Phalanx joints along the line from the head to the tip, shares of its
     * length. Convention.
     */
    joints: readonly number[];
  }

  /** The prior. */
  export interface IPrior {
    /**
     * The foot axis turned out from forward, radians. Reference median (8.2 to
     * 11.1 deg).
     */
    yaw: number;

    /**
     * Dimensions when none are given: ANSUR II women's and men's ratios and
     * lines, mixed by the masculine-feminine control.
     */
    expected: IPriorExpected;

    /**
     * Height of the ankle ring, the leg's start, per lateral malleolus height.
     *
     * Fitted, with no published or measured basis.
     */
    ring: number;

    /**
     * The ankle centre, `[a, u]`: the column's centre at the ankle ring.
     * Reference median.
     */
    ankle: readonly [number, number];

    /** First metatarsal head, `a`: ANSUR II ball-of-foot length (0.739, 0.741). */
    first: number;

    /**
     * Maestro's cascade, in mm of a foot of {@link CASCADE_FOOT} mm (0, 3.3,
     * 6.5, 12). The first value is the second head's lead over the first. The
     * rest are each head's lag behind the one before, from the third to the
     * fifth.
     */
    cascade: readonly number[];

    /** The toes, hallux first. */
    toes: readonly IToe[];

    /** The malleoli's centres on the ankle's column. */
    malleoli: IPriorMalleoli;

    /** Dorsal share of a toe's depth. Convention. */
    toeDorsal: number;
  }

  /** The malleoli object of {@link IPrior}. */
  export interface IPriorMalleoli {
    /** Lateral malleolus, whose height defines the datum. */
    lateral: IPriorMalleolus;
    /** Medial malleolus, which stands above the lateral one (Gray). */
    medial: IPriorMalleolus;
  }

  /** One malleolus of {@link IPriorMalleoli}. */
  export interface IPriorMalleolus {
    /**
     * Malleolus centre height divided by the lateral-malleolus height; the
     * lateral centre is 1 by definition.
     */
    height: number;
  }

  /** The expected object of {@link IPrior}. */
  export interface IPriorExpected {
    /** Foot length over stature, women and men (0.151, 0.154). */
    length: readonly [number, number];

    /** Foot breadth over foot length, women and men (0.377, 0.376). */
    breadth: readonly [number, number];

    /** Lateral malleolus height, mm: `[offset, per stature]`, women and men. */
    ankle: readonly [readonly [number, number], readonly [number, number]];
  }
}
