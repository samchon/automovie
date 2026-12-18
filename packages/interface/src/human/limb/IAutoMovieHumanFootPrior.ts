/**
 * Type contracts exchanged by AutoMovieHumanFootPrior; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanFootPrior {
  /** One toe. */
  export interface IToe {
    /** Tip `[a, u]`. */
    tip: readonly [number, number];

    /** Across place of its metatarsophalangeal joint, `u`. */
    head: number;

    /** Height of the foot's middle at that joint, foot lengths. */
    height: number;

    /**
     * The toe's middle halfway along its distal phalanx, `[a, u, height]`, the
     * height in foot lengths: the toe's line runs through it.
     */
    pad: readonly [number, number, number];

    /** Breadth of the toe at its last joint, foot breadths. */
    breadth: number;

    /** Depth over breadth, at the distal pulp. */
    depth: number;

    /** The distal pulp's breadth over the shaft's. */
    pulp: number;

    /**
     * Phalanx joints along the line from the head to the tip, shares of its
     * length.
     */
    joints: readonly number[];
  }

  /** The prior. */
  export interface IPrior {
    /**
     * Dimensions when none are given: ANSUR II women's and men's ratios and
     * lines, mixed by the masculine-feminine control.
     */
    expected: IPriorExpected;

    /** The ankle's joint centre, `[a, u]`. */
    ankle: readonly [number, number];

    /**
     * The middle of the heel's breadth, `u`: where the heel is broadest behind
     * the malleoli.
     */
    heel: number;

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

    /** The malleoli beside the ankle centre, at its height. */
    malleoli: IPriorMalleoli;
  }

  /** The malleoli object of {@link IPrior}. */
  export interface IPriorMalleoli {
    /** Lateral malleolus, `[a, u]`. */
    lateral: readonly [number, number];
    /** Medial malleolus, `[a, u]`. */
    medial: readonly [number, number];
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
