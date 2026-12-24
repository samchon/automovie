
import { prepareSegment } from "../keyframes/keyframeSearch/prepareSegment";
import { readPolarSectorJet } from "./readPolarSectorJet";
import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";

/**
 * The radius jet at angle `phi` of a section of guides by increasing angle
 * within one turn and one fullness per sector; the last sector closes the turn.
 */
export function readPolarSectorRadius(
  guides: readonly IAutoMoviePolarSector.IGuide[],
  fullness: readonly number[],
  phi: number,
): IAutoMoviePolarSector.Jet {
  if (guides.length < 2 || fullness.length !== guides.length)
    throw new Error(
      "A polar section needs two guides and one fullness per sector",
    );
  const n: number = guides.length;
  const first: number = guides[0]!.angle;
  // The bisection reads the guides as strictly increasing, so a repeated or
  // reversed guide would never be selected and could not refuse there.
  for (let i: number = 1; i < n; ++i)
    if (guides[i]!.angle <= guides[i - 1]!.angle)
      throw new Error("Polar guides must increase within one turn");
  // Reduce the angle past the first guide by whole turns.
  const turn: number = (phi - first) % (2 * Math.PI);
  const at: number = (turn < 0 ? turn + 2 * Math.PI : turn) + first;

  // The last guide at or below the angle. The last guide opens the closing
  // sector, so the search counts one end more than the guides.
  const j: number = prepareSegment(
    n + 1,
    (index: number): number => guides[index]!.angle,
    "next",
  )(at);
  const a: IAutoMoviePolarSector.IGuide = guides[j]!;
  const b: IAutoMoviePolarSector.IGuide = guides[(j + 1) % n]!;
  const width: number =
    j + 1 < n ? b.angle - a.angle : b.angle + 2 * Math.PI - a.angle;
  if (width <= 0) throw new Error("Polar guides must increase within one turn");
  return readPolarSectorJet(a, b, width, fullness[j]!, (at - a.angle) / width);
}
