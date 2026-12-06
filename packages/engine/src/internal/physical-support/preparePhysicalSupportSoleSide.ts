import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { add, scale } from "../vectors/vector3";

export function preparePhysicalSupportSoleSide(
  limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[],
  limb: number,
): (sense: AutoMovieEnginePhysicalBalanceTypes.ISense) => "left" | "right" {
  const bone: string = limbs[limb]!.bone;
  const others: readonly number[] = limbs.flatMap(
    (other, index): number[] => (other.bone === bone ? [] : [index]),
  );
  const share: number = 1 / Math.max(1, others.length);
  return (
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
  ): "left" | "right" => {
    const forward: IAutoMovieVector3 = rotateVector(
      multiply(
        sense.root.body.rotation(),
        inverse(
          sense.targets[sense.root.segment.bone]!.rotation,
        ),
      ),
      { x: 0, y: 0, z: 1 },
    );
    const at: IAutoMovieVector3 = sense.actual(limb);

    const mean: IAutoMovieVector3 = scale(
      others.reduce(
        (sum: IAutoMovieVector3, index: number): IAutoMovieVector3 =>
          add(sum, sense.actual(index)),
        { x: 0, y: 0, z: 0 },
      ),
      share,
    );
    return (at.x - mean.x) * forward.z - (at.z - mean.z) * forward.x >= 0
      ? "left"
      : "right";
  };
}
