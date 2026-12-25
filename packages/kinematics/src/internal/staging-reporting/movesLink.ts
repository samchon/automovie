import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { linkChain } from "../motion-measuring/linkChain";

/** Whether a link of a body ever moves in the world. The world itself, a body of -1, never does. */
export function movesLink(
  motion: IAutoMovieStagedMotion,
  number: number,
  link: number,
  visited: Set<string> = new Set(),
): boolean {
  if (number < 0) return false;
  const key: string = `${number}:${link}`;
  if (visited.has(key)) return false;
  visited.add(key);
  const { coordinates, placements, rig }: IAutoMovieStagedBody = motion.bodies[number]!;
  const moves = (curve: number): boolean => curve >= 0 &&
    !isConstant(motion.curves[curve]!);
  const [first] = placements;
  return (
    linkChain(rig, link).some((one) => {
      const { count, first: from } = rig.links[one]!;
      return coordinates.subarray(from, from + count).some(moves);
    }) ||
    placements.some((placement) =>
      moves(placement.place) || moves(placement.attitude) ||
      // Another placement may put it elsewhere, so only the same curves count as rest.
      placement.type !== first!.type || placement.place !== first!.place || placement.attitude !== first!.attitude ||
      (placement.type === "held" && movesLink(motion, placement.body, placement.link, visited)),
    )
  );
}

/** Whether a curve has one value in all its pieces and passes. */
function isConstant(
  { coefficients, repeats, width }: IAutoMovieStagedCurve,
): boolean {
  return (
    coefficients.every((value, index) => value === (index % 4 === 0 ? coefficients[index % (4 * width)]! : 0)) &&
    (repeats?.rise.every((one) => one === 0) ?? true)
  );
}
