import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { UP } from "../world-axes/UP";
import { idsAnnularFitting } from "./idsAnnularFitting";

/**
 * Place prepared cells along the fitted body's axis. All parts share the same
 * origin so a carrier can update every cell with one rigid transform.
 */
export function emitAnnularFitting<I extends string, D extends string>(
  builder: AutoMovieArchetypeBuilder<I, D>,
  id: string,
  cells: readonly AutoMovieArchetypeConvexCell.ICell[],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  color: string,
): void {
  const at: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(from, to),
    0.5,
  );
  const rotation: AutoMovieArchetypeBuilder.IOptions["rotation"] =
    AutoMovieEngineMath.rotationBetween(
      UP,
      AutoMovieEngineVector3.subtract(to, from),
    );
  idsAnnularFitting(id).forEach((part: string, index: number): void => {
    builder.convex(part, cells[index]!, at, { color, rotation });
  });
}
