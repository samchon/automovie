import { AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";

import { onPart } from "../../../internal/test/staging/onPart";
import { sized } from "./sized";

/**
 * A place for a surface of one hand of the person `a`, who faces +Z in the world.
 *
 * The place is stated for the hand that acts and mirrored for the other one: `x` and `out` go to
 * the own side of that hand.
 */
export function handAt(side: AutoMovieHumanSide, { from = "chest", surface = "Palm", out, up, ahead, fingers, palm }: handAt.IPlace): IAutoMovieFrameOffset {
  const sign: number = side === "left" ? 1 : -1;
  const sided = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryVector3.normalize({ x: sign * x, y, z });
  const [along, normal] = [sided(fingers), sided(palm)];
  const { aimPlane } = AutoMovieGeometryRotationOperations;
  return {
    type: "offset", from: from === "world" ? { type: "world" } : onPart("a", from),
    by: {
      position: { x: 0, y: 0, z: 0 },
      rotation: surface === "Palm" ? aimPlane(Z, Y, along, normal, 0)
        // The tip of a digit points along its +Y, and its +Z looks away from the palm.
        : aimPlane(Y, Z, along, AutoMovieGeometryVector3.scale(normal, -1), 0),
    },
    shift: { x: sized.times(out, sign), y: up, z: ahead },
  };
}
export namespace handAt {
  /**
   * Where the surface is, where the fingers point and what the palm looks at.
   *
   * @template Length What it is stated in: metres of the scene or lengths of the body, and `number` where a case counts on with the metres.
   */
  export interface IPlace<Length extends sized.ILength = sized.ILength> {
    /** Link whose joint and axes the place is measured in. The chest when absent. */
    readonly from?: "chest" | "neck" | "head" | "world";

    /** Surface that is brought there. The palm when absent. */
    readonly surface?: "Palm" | "IndexTip" | "MiddleTip";

    /** To the own side of the hand, negative across the body. */
    readonly out: Length;

    readonly up: Length;
    readonly ahead: Length;

    /** Direction of the fingers, which is kept. */
    readonly fingers: IAutoMovieVector3;

    /** Direction that the palm looks in, as near as the fingers allow. */
    readonly palm: IAutoMovieVector3;
  }
}

const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
