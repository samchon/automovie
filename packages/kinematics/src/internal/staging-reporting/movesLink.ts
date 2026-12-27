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
  const { coordinates, placements, rig, parted }: IAutoMovieStagedBody = motion.bodies[number]!;
  const moves = (curve: number): boolean => curve >= 0 &&
    !isConstant(motion.curves[curve]!);
  const [first] = placements;
  for (const one of linkChain(rig, link)) {
    const off = parted?.find((part) => part.link === one);
    // From the first placement on, a detached link is a world root. A later
    // change of root alone can put the link and all its children elsewhere.
    if (off !== undefined)
      return off.interval.start !== first?.interval.start ||
        moves(off.place) ||
        moves(off.attitude);
    const { count, first: from } = rig.links[one]!;
    if (coordinates.subarray(from, from + count).some(moves)) return true;
  }
  if (first === undefined) return false;
  return placements.some((placement) =>
    moves(placement.place) || moves(placement.attitude) ||
    placement.type !== first.type || placement.place !== first.place || placement.attitude !== first.attitude ||
    (placement.type === "held" && (first.type !== "held" ||
      placement.body !== first.body || placement.link !== first.link ||
      movesLink(motion, placement.body, placement.link, visited))),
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
