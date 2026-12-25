/**
 * The outline of a paddle's blade from the shaft to its tip. Along is a share of the
 * blade's length, half a share of its width, and rise a share of its ridge.
 */
export interface IPaddleBlade {
  /** Half the width of its root, of the shaft's diameter. */
  root: number;

  /** Where it first has its full width. */
  shoulder: IPaddleStation;

  /** Where it begins to round off. */
  round: IPaddleStation;

  /** Its outer end. */
  tip: Omit<IPaddleStation, "along">;
}

/** One place along the blade. */
interface IPaddleStation {
  along: number;
  half: number;
  rise: number;
}
