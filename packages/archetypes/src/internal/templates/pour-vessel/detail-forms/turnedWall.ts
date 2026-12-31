import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/**
 * The wall of a vessel round its own Y from height zero, open below and above, with a rounded lip.
 *
 * @param foot The outer radius at the bottom.
 * @param rim The outer radius at the lip.
 * @param rows Shares of the height from 0 to less than 1, each with its share of the way from the foot
 *   to the rim. The lip follows them.
 * @param bead How far a rolled lip stands out of the wall; none by default.
 * @param arc Degrees it covers from +X toward +Z, the whole circle when absent.
 */
export function turnedWall<D extends string>(
  { foot, rim, wall, height, rows = [[0, 0]], bead = 0, arc }: {
    readonly foot: IDetailForm.Length<D>;
    readonly rim: IDetailForm.Length<D>;
    readonly wall: IDetailForm.Length<D>;
    readonly height: IDetailForm.Length<D>;
    readonly rows?: readonly (readonly [
      at: IAutoMovieModelDeclaration.IExpression<never>,
      share: number,
    ])[];
    readonly bead?: IDetailForm.Length<D>;
    readonly arc?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D>["arc"];
  },
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IRevolve, D> {
  const inner = difference(rim, wall);
  // The lip is half a circle as thick as the wall and its bead.
  const lip = scaled(0.5, sum(wall, bead));
  const up = difference(height, lip);
  const side = rows.map(([at, share]) => ({
    x: sum(scaled(difference<D>(1, share), foot), scaled(share, rim)),
    y: scaled(at, up),
  }));
  return AutoMovieArchetypeSketch.revolve<D>([
    ...side,
    // A bead leaves the wall on a slope below its widest place.
    ...(bead === 0 ? [] : [{ x: rim, y: difference(up, scaled(1.5, bead)) }]),
    {
      center: { x: sum(inner, lip), y: up },
      radii: { x: lip, y: lip },
      from: 0,
      to: 180,
    },
    ...side.map(({ x, y }) => ({ x: difference(x, wall), y })).reverse(),
    side[0]!,
  ], arc);
}
