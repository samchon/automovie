import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootHeads, IAutoMovieHumanFootPrior } from "@automovie/interface";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function of(
  frame: IAutoMovieHumanFootFrame.IFrame,
): IAutoMovieHumanFootHeads.IHeads {
  // Maestro's cascade, in millimetres of his reference foot, scales with the
  // foot's length; the second head leads the first, the rest trail it.
  const scale: number = frame.L / AutoMovieHumanFootPrior.CASCADE_FOOT;
  const along: number[] = [
    AutoMovieHumanFootPrior.PRIOR.first,
    AutoMovieHumanFootPrior.PRIOR.first +
      (AutoMovieHumanFootPrior.PRIOR.cascade[0]! * scale) / frame.L,
  ];
  for (
    let k: number = 1;
    k < AutoMovieHumanFootPrior.PRIOR.cascade.length;
    k++
  )
    along.push(
      along[along.length - 1]! -
        (AutoMovieHumanFootPrior.PRIOR.cascade[k]! * scale) / frame.L,
    );

  const heads: AutoMovieVector3Tuple[] =
    AutoMovieHumanFootPrior.PRIOR.toes.map(
      (t: IAutoMovieHumanFootPrior.IToe, k: number): AutoMovieVector3Tuple =>
        frame.at(along[k]!, t.head, t.height * frame.L),
    );
  const ball: AutoMovieVector3Tuple = [0, 1, 2].map(
    (i: number): number =>
      heads.reduce(
        (sum: number, p: AutoMovieVector3Tuple): number => sum + p[i]!,
        0,
      ) / heads.length,
  ) as AutoMovieVector3Tuple;

  return { heads, ball };
}
