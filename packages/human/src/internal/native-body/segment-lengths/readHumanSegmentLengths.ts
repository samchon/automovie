import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  IAutoMovieHumanF1Placing,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { readHumanExtremityAxes } from "./readHumanExtremityAxes";

/**
 * Derive all rigid joint-centre segment lengths (mm) from an arbitrary
 * skeleton chain and datum table with zero stored specimen literals.
 *
 * Anatomical basis (`Derived`):
 * - Long bones (`upperArm`, `forearm`, `thigh`, `shank`, `pelvisToThorax`,
 *   `thoraxToHead`): Euclidean norms of distal-joint local offsets in their
 *   parent frames.
 * - `headHeight`: vertical coordinate of `axisCrown` in the head frame.
 * - `handLength`, `handBreadth`, `footLength`, `footBreadth`: orthogonal
 *   projections onto the derived metacarpal / sole-plane extremity axes.
 * - `phalanges`: Euclidean norms of the proximal/middle/distal bone offsets
 *   and distal pad endpoint for each declared finger.
 */
export function readHumanSegmentLengths(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  points: Readonly<Record<string, IAutoMovieHumanF1Placing.IPlaced>>,
  directions: Readonly<Record<string, IAutoMovieHumanF1Placing.IPlaced>>,
  fingers: readonly string[],
): IAutoMovieHumanF1SegmentLengths.IFields {
  function jointOffset(name: string): [number, number, number] {
    const found: IAutoMovieHumanSegmentJoint | undefined = chain.find(
      (j: IAutoMovieHumanSegmentJoint): boolean => j.name === name,
    );
    if (found === undefined)
      throw new Error("segment lengths: missing joint " + name);
    return found.offset;
  }
  function pointLocal(name: string): [number, number, number] {
    const found: IAutoMovieHumanF1Placing.IPlaced | undefined = points[name];
    if (found === undefined)
      throw new Error("segment lengths: missing point " + name);
    return found.local;
  }
  const { hand, foot } = readHumanExtremityAxes(chain, points, directions);
  const phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> =
    Object.fromEntries(
      fingers.map(
        (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
          const [a, b]: readonly [string, string] =
            digit === "thumb"
              ? ["thumb.proximal", "thumb.distal"]
              : [digit + ".middle", digit + ".distal"];
          return [
            digit,
            [
              AutoMovieEngineSolidVector.norm(jointOffset(a)),
              AutoMovieEngineSolidVector.norm(jointOffset(b)),
              AutoMovieEngineSolidVector.norm(pointLocal(digit + "End")),
            ],
          ];
        },
      ),
    );
  return {
    upperArm: AutoMovieEngineSolidVector.norm(jointOffset("forearm")),
    forearm: AutoMovieEngineSolidVector.norm(jointOffset("hand")),
    thigh: AutoMovieEngineSolidVector.norm(jointOffset("tibia")),
    shank: AutoMovieEngineSolidVector.norm(jointOffset("foot")),
    pelvisToThorax: AutoMovieEngineSolidVector.norm(jointOffset("thorax")),
    thoraxToHead: AutoMovieEngineSolidVector.norm(jointOffset("head")),
    headHeight: pointLocal("axisCrown")[1],
    handLength: AutoMovieEngineSolidVector.dot(
      jointOffset("middle.proximal"),
      hand[0],
    ),
    handBreadth: AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(
        jointOffset("index.proximal"),
        jointOffset("pinky.proximal"),
      ),
      hand[1],
    ),
    footLength: AutoMovieEngineSolidVector.dot(pointLocal("footEnd"), foot[0]),
    footBreadth: AutoMovieEngineSolidVector.dot(
      AutoMovieEngineSolidVector.sub(
        jointOffset("bigtoe.proximal"),
        jointOffset("littletoe.proximal"),
      ),
      foot[1],
    ),
    phalanges,
  };
}
