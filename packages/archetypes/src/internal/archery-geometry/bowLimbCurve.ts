import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBowLimbPlace } from "./IBowLimbPlace";

/**
 * The curve of a working limb at brace and at full draw, from its root to its tip.
 *
 * The limb leaves its root square to the string at both, since the root is held
 * there, and it bends evenly, so either curve is a parabola. Both end at the same
 * tip in the limb's own frame, which its hinge turns with the string. The curve at
 * full draw is that of a string whose halves keep their length.
 *
 * @param half Half the bow's length, nock to nock.
 * @param brace From the root to the string at brace, toward the archer.
 * @param drawn From the root to the nocking point at full draw, likewise.
 * @param root The root's distance from the bow's middle; absent, it lies there.
 */
export function bowLimbCurve<Dimension extends string>(
  half: Measure<Dimension>,
  brace: Measure<Dimension>,
  drawn: Measure<Dimension>,
  root?: Measure<Dimension>,
): Record<"braced" | "drawn", readonly IBowLimbPlace<Dimension>[]> {
  const reach = root === undefined ? half : difference<Dimension>(half, root);
  const bracing = times(brace, over(brace, drawn));
  // How far back the tip comes when the limb turns about its root while the
  // string keeps its half-length, and the parabola parameter matching that turn.
  const level = scaled<Dimension>(0.5, sum<Dimension>(drawn, bracing));
  const radiusSquared = sum<Dimension>(times(reach, reach), times(brace, brace));
  const sqrtOf = (
    value: Measure<Dimension>,
    guess: Measure<Dimension>,
    steps: number,
  ): Measure<Dimension> => {
    let x = guess;
    for (let i = 0; i < steps; i++)
      x = scaled<Dimension>(0.5, sum<Dimension>(x, over(value, x)));
    return x;
  };
  let y1: Measure<Dimension> = level;
  let x1: Measure<Dimension> = sqrtOf(
    difference<Dimension>(radiusSquared, times(y1, y1)),
    reach,
    2,
  );
  if (root !== undefined) {
    const share = over(root, drawn);
    for (let i = 0; i < 3; i++) {
      y1 = difference<Dimension>(level, times(share, difference<Dimension>(reach, x1)));
      x1 = sqrtOf(difference<Dimension>(radiusSquared, times(y1, y1)), x1, 2);
    }
  }
  const pulled = sum<Dimension>(
    brace,
    times(
      reach,
      over(
        difference<Dimension>(times(y1, reach), times(x1, brace)),
        sum<Dimension>(times(x1, reach), times(y1, brace)),
      ),
    ),
  );
  const curve = (tip: Measure<Dimension>) =>
    SHARES.map((share) => ({
      out: scaled<Dimension>(share, reach),
      back: difference<Dimension>(
        scaled<Dimension>(share, brace),
        scaled<Dimension>(share * (1 - share), tip),
      ),
    }));
  return { braced: curve(brace), drawn: curve(pulled) };
}

type Measure<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  number,
  Dimension
>;

function times<Dimension extends string>(
  left: Measure<Dimension>,
  right: Measure<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "*", left, right };
}

function over<Dimension extends string>(
  left: Measure<Dimension>,
  right: Measure<Dimension>,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> {
  return { operator: "/", left, right };
}

/** The places at which the curve is drawn, in shares of the limb. */
const SHARES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => k / 8);
