import type {
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { alignEnvironmentSpan } from "../alignEnvironmentSpan";
import { FURNISH_SIDES } from "./FURNISH_SIDES";
import type { IFurnishBox } from "./IFurnishBox";
import type { IFurnishPiece } from "./IFurnishPiece";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import { turnFurnishBox } from "./turnFurnishBox";

/**
 * Stand a piece in a frame and measure what it takes of the floor.
 *
 * A free space starts at one side of the box and runs along it, as
 * `reserveFurnishingClearances` of automovie `aae68a6b2c` (`room-furnishing`)
 * lays it.
 *
 * @param name Its name in the furnishing.
 * @param piece The piece.
 * @param frame Its frame, which turns about `+Y` only.
 * @param rest What its relation adds.
 */
export function standFurnishPiece(
  name: string,
  piece: IFurnishPiece,
  frame: IAutoMovieTransform,
  rest: Partial<Pick<IFurnishPlaced, "rests" | "under" | "mount">>,
): IFurnishPlaced {
  const place: (local: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const { bounds, box, stated } = piece;
  return {
    name,
    piece,
    frame,
    area: lay(box, 0),
    low: frame.translation.y + bounds.min.y,
    high: frame.translation.y + bounds.max.y,
    free: (stated.clear ?? []).map((space): IEnvironmentTaken => {
      const quarters: number = FURNISH_SIDES[space.side];
      const { minX, maxX, maxZ }: IFurnishBox = turnFurnishBox(box, -quarters);
      const width: number =
        space.width ?? Math.max(maxX - minX, space.minimumWidth ?? 0);
      const middle: number =
        minX + alignEnvironmentSpan(space.along, maxX - minX, width);
      return {
        name: space.name,
        area: lay(
          {
            minX: middle - width / 2,
            maxX: middle + width / 2,
            minZ: maxZ,
            maxZ: maxZ + space.depth,
          },
          quarters,
        ),
      };
    }),
    rests: rest.rests ?? [],
    under: rest.under ?? null,
    mount: rest.mount ?? null,
  };

  /** Corners of a rectangle that lies in the frame of one side. */
  function lay(local: IFurnishBox, quarters: number): IAutoMoviePlanarPoint[] {
    const { minX, maxX, minZ, maxZ } = turnFurnishBox(local, quarters);
    return [
      [minX, minZ],
      [maxX, minZ],
      [maxX, maxZ],
      [minX, maxZ],
    ].map(([x, z]): IAutoMoviePlanarPoint => {
      const at: IAutoMovieVector3 = place({ x: x!, y: 0, z: z! });
      return { x: at.x, y: at.z };
    });
  }
}
