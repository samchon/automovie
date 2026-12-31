import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelEllipticArc,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";

/**
 * A plate cut from an outline in local X and Y, centred on local Z like an extrusion, whose
 * edge is drawn from its back to its front.
 *
 * @param outer Its corners and arcs in metres, counterclockwise. An arc states both half axes,
 *   not its girth.
 * @param edge Shares of the depth from the back, each with the share of the outline there,
 *   which shrinks toward the origin. The holes keep their size.
 */
export function outlineForm<D extends string>(
  outer: Ring<D>,
  depth: IDetailForm.Length<D>,
  edge: readonly (readonly [at: number, share: number])[],
  holes: readonly Ring<D>[] = [],
): Bound<IAutoMovieModelDrawing.ISweep, D> {
  const cuts = holes.map((points) => ({ type: "polygon" as const, points }));
  return AutoMovieArchetypeSketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: ([-0.5, 0.5] as const).map((side) => ({
        x: 0,
        y: 0,
        z: scaled(side, depth),
      })),
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: edge.map(([at, share]) => ({
      at,
      section: {
        type: "polygon",
        points: outer.map((entry) =>
          "center" in entry
            ? {
                ...entry,
                center: shrunk(share, entry.center),
                radii: shrunk(share, entry.radii as Bound<IAutoMovieVector2, D>),
              }
            : shrunk(share, entry),
        ),
      },
      ...(cuts.length ? { holes: cuts } : {}),
    })),
  });
}
type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;

type Ring<D extends string> = readonly Bound<IAutoMovieVector2 | IAutoMovieModelEllipticArc, D>[];

/** Two lengths from the origin at a share of their size. */
function shrunk<D extends string>(
  share: number,
  { x, y }: Bound<IAutoMovieVector2, D>,
): Bound<IAutoMovieVector2, D> {
  return { x: scaled(share, x), y: scaled(share, y) };
}
