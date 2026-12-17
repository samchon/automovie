import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentJoint,
  IAutoMovieHumanSegmentLengthSpec,
} from "@automovie/interface";

import type { IHumanExtremityAxes } from "./IHumanExtremityAxes";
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
  points: Readonly<Record<string, IAutoMovieHumanSegmentLengthSpec.IPlaced>>,
  directions: Readonly<Record<string, IAutoMovieHumanSegmentLengthSpec.IPlaced>>,
  fingers: readonly string[],
  axes: IHumanExtremityAxes = readHumanExtremityAxes(chain, points, directions),
): IAutoMovieHumanNativeFields.ILengths {
  function jointOffset(name: string): [number, number, number] {
    const found: IAutoMovieHumanSegmentJoint | undefined = chain.find(
      (j: IAutoMovieHumanSegmentJoint): boolean => j.name === name,
    );
    if (found === undefined)
      throw new Error("segment lengths: missing joint " + name);
    return found.offset;
  }
  function pointLocal(name: string): [number, number, number] {
    const found: IAutoMovieHumanSegmentLengthSpec.IPlaced | undefined = points[name];
    if (found === undefined)
      throw new Error("segment lengths: missing point " + name);
    return found.local;
  }
  const { hand, foot } = axes;
  const phalanges: Record<string, IAutoMovieHumanNativeFields.IBones> =
    Object.fromEntries(
      fingers.map(
        (digit: string): [string, IAutoMovieHumanNativeFields.IBones] => {
          const [a, b]: readonly [string, string] =
            digit === "thumb"
              ? ["thumb.proximal", "thumb.distal"]
              : [digit + ".middle", digit + ".distal"];
          return [
            digit,
            [
              AutoMovieCoreSolidVector.norm(jointOffset(a)),
              AutoMovieCoreSolidVector.norm(jointOffset(b)),
              AutoMovieCoreSolidVector.norm(pointLocal(digit + "End")),
            ],
          ];
        },
      ),
    );
  return {
    upperArm: AutoMovieCoreSolidVector.norm(jointOffset("forearm")),
    forearm: AutoMovieCoreSolidVector.norm(jointOffset("hand")),
    thigh: AutoMovieCoreSolidVector.norm(jointOffset("tibia")),
    shank: AutoMovieCoreSolidVector.norm(jointOffset("foot")),
    pelvisToThorax: AutoMovieCoreSolidVector.norm(jointOffset("thorax")),
    thoraxToHead: AutoMovieCoreSolidVector.norm(jointOffset("head")),
    headHeight: pointLocal("axisCrown")[1],
    handLength: AutoMovieCoreSolidVector.dot(
      jointOffset("middle.proximal"),
      hand[0],
    ),
    handBreadth: AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(
        jointOffset("index.proximal"),
        jointOffset("pinky.proximal"),
      ),
      hand[1],
    ),
    footLength: AutoMovieCoreSolidVector.dot(pointLocal("footEnd"), foot[0]),
    footBreadth: AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(
        jointOffset("bigtoe.proximal"),
        jointOffset("littletoe.proximal"),
      ),
      foot[1],
    ),
    phalanges,
  };
}
