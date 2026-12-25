/** Reads the lips' free edges in a pose and brings them to contact. */
export interface IHumanLipSeal {
  /** Vertices that a closure moves, ascending. */
  readonly vertices: readonly number[];

  /** Vertices of the two free edges, which `crossing` reads. */
  readonly edges: readonly number[];

  /** Greatest height by which the lower edge passes the upper one, metres, 0 for none. */
  crossing(posed: ArrayLike<number>): number;

  /** Greatest distance between the upper and lower edges across their shared lateral span, metres. */
  separation(posed: ArrayLike<number>): number;

  /**
   * Write the shifts that part the crossed places of the edges.
   *
   * @param posed Every vertex's place in the pose.
   * @param out Takes three shifts per entry of `vertices`, in the pose.
   */
  part(posed: ArrayLike<number>, out: Float64Array): void;

  /** Write the shifts that lay the edges on each other from end to end, as `part` does. */
  close(posed: ArrayLike<number>, out: Float64Array): void;
}
