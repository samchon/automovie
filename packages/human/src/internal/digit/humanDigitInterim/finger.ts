import type { AutoMovieHumanSex, AutoMovieVector3Tuple, IAutoMovieHandAnthropometry, IAutoMovieHumanDigitWalk } from "@automovie/interface";
import { AutoMovieHumanArmInterim } from "../../../generation/AutoMovieHumanArmInterim";
import { AutoMovieHumanDigitJoints } from "../../../generation/AutoMovieHumanDigitJoints";

import { walk } from "./walk";

export function finger(
  name: string,
  centres: AutoMovieVector3Tuple[],
  dorsal: AutoMovieVector3Tuple,
  sex: AutoMovieHumanSex,
  handLength: number,
  digit: 1 | 2 | 3 | 4 | 5,
  scale: number,
): IAutoMovieHumanDigitWalk.IInput {
  function law(joint: 1 | 2): IAutoMovieHumanDigitWalk.ISiteLaw {
    const j: IAutoMovieHandAnthropometry.IJoint =
      AutoMovieHumanDigitJoints.at(sex, handLength, digit, joint);
    const breadth: number = j.breadth * scale;
    return {
      breadth,
      depth: AutoMovieHumanArmInterim.ellipseDepth(breadth, j.girth * scale),
      dorsal: 0.5,
      shoulder: Math.SQRT2 - 1,
    };
  }
  const near: IAutoMovieHumanDigitWalk.ISiteLaw = law(2);
  const far: IAutoMovieHumanDigitWalk.ISiteLaw = law(1);
  const tip: AutoMovieVector3Tuple = centres.at(-1)!;
  const previous: AutoMovieVector3Tuple = centres.at(-2)!;
  const length: number = Math.hypot(
    tip[0] - previous[0],
    tip[1] - previous[1],
    tip[2] - previous[2],
  );
  const reach: number = far.depth / 2;
  if (length <= reach)
    throw new Error(
      `The declared ${name} apex leaves no distal centre before its cap`,
    );
  const end: AutoMovieVector3Tuple = [0, 1, 2].map(
    (axis: number): number =>
      tip[axis]! - ((tip[axis]! - previous[axis]!) * reach) / length,
  ) as AutoMovieVector3Tuple;
  return walk(name, [...centres.slice(0, -1), end], dorsal, near, far);
}
