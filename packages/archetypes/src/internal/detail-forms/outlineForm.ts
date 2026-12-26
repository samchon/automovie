import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelEllipticArc,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;
type Ring<D extends string> = readonly Bound<IAutoMovieVector2 | IArc, D>[];

/** An arc whose two half axes are both stated. */
interface IArc extends Pick<IAutoMovieModelEllipticArc, "center" | "from" | "to"> {
  radii: IAutoMovieVector2;
}

/** How many straight pieces draw a quarter of an arc. */
const PIECES: number = 6;

/**
 * A plate cut from an outline in local X and Y, centred on local Z like an extrusion, whose
 * edge is drawn from its back to its front.
 *
 * @param outer Its corners and arcs in metres, counterclockwise.
 * @param edge Shares of the depth from the back, each with the share of the outline there,
 *   which shrinks toward the origin. The holes keep their size.
 */
export function outlineForm<D extends string>(
  outer: Ring<D>,
  depth: IDetailForm.Length<D>,
  edge: readonly (readonly [at: number, share: number])[],
  holes: readonly Ring<D>[] = [],
): Bound<IAutoMovieModelDrawing.ISweep, D> {
  const corners = outer.flatMap(cornersOf);
  const cuts = holes.map((hole) => ({ type: "polygon" as const, points: hole.flatMap(cornersOf) }));
  return Sketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: ([-0.5, 0.5] as const).map((side) => ({ x: 0, y: 0, z: scaled(side, depth) })),
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: edge.map(([at, share]) => ({
      at,
      section: {
        type: "polygon",
        points: corners.map(({ x, y }) => ({ x: scaled(share, x), y: scaled(share, y) })),
      },
      ...(cuts.length ? { holes: cuts } : {}),
    })),
  });
}

/** The corners of one entry. A whole turn ends before the point it began at. */
function cornersOf<D extends string>(
  entry: Bound<IAutoMovieVector2 | IArc, D>,
): Bound<IAutoMovieVector2, D>[] {
  if (!("center" in entry)) return [entry];
  const { center, radii } = entry;
  const from = entry.from as number;
  const to = entry.to as number;
  const count: number = Math.round((PIECES * Math.abs(to - from)) / 90);
  return Array.from({ length: Math.abs(to - from) === 360 ? count : count + 1 }, (_, index) => {
    const angle: number = from + ((to - from) * index) / count;
    return {
      x: sum(center.x, { operator: "*", left: { function: "cos", of: angle }, right: radii.x }),
      y: sum(center.y, { operator: "*", left: { function: "sin", of: angle }, right: radii.y }),
    };
  });
}
