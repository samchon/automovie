import type { IAutoMovieVector3 } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import * as V from "../vectors/vector3";
import type { IGarmentRing } from "./IGarmentRing";
import type { IGarmentStrip } from "./IGarmentStrip";

/**
 * Read how a flat piece that stands beside a part lies on the tube around it.
 *
 * The piece is moved square to its own plane until that plane holds the line of the part. Each of its
 * points then has a level along the line and a way across it, both as long as in the flat cloth. So the
 * tube takes the piece without stretching it.
 *
 * @param places World place of each draw vertex, the piece still flat.
 * @param draws Draw vertices of the piece.
 * @returns Null for a piece that lies across the line rather than along it, such as the crown of a cap.
 */
export function readGarmentStrip(
  ring: IGarmentRing,
  places: readonly IAutoMovieVector3[],
  draws: readonly number[],
  normal: IAutoMovieVector3,
): Pick<IGarmentStrip, "azimuth" | "draws" | "levels" | "ways"> | null {
  const { origin, along, side, front } = ring.frame(0);
  const lean: number = V.dot(normal, along);
  if (lean * lean > 1 / 2) return null;
  const up: IAutoMovieVector3 = V.normalize(V.addScaled(along, normal, -lean));
  const flat: IAutoMovieVector3 = V.normalize(
    V.addScaled(normal, along, -lean),
  );
  // The side of the line on which the piece stands. One that holds the line lies on its outer side.
  const sign: number = V.dot(V.subtract(places[draws[0]!]!, origin), normal) < 0
    ? -1
    : 1;
  const azimuth: number = atan2Binary64(
    sign * V.dot(flat, front),
    sign * V.dot(flat, side),
  );
  const round: IAutoMovieVector3 = V.addScaled(
    V.scale(side, -sinBinary64(azimuth)),
    front,
    cosBinary64(azimuth),
  );
  const cross: IAutoMovieVector3 = V.cross(normal, up);
  const across: IAutoMovieVector3 = V.dot(cross, round) < 0
    ? V.scale(cross, -1)
    : cross;
  const read = (way: IAutoMovieVector3): Map<number, number> =>
    new Map(
      draws.map((draw) => [draw, V.dot(V.subtract(places[draw]!, origin), way)]),
    );
  return { azimuth, draws, levels: read(up), ways: read(across) };
}
