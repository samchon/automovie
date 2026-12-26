import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

type Point<D extends string> = IAutoMovieModelDeclaration.IBind<IAutoMovieVector2, D>;

/** Weights of a corner's two sides and of the corner itself along the round between them. */
const ROUND: readonly (readonly [before: number, corner: number, after: number])[] =
  [0, 0.25, 0.5, 0.75, 1].map((at) => [(1 - at) * (1 - at), 2 * at * (1 - at), at * at]);

/**
 * A part cut from a plate with its own outline and openings, whose edges are worked from
 * its back to its front. Undefined where the part is no plate with straight sides, or one of
 * its openings is no ellipse.
 *
 * @param inward For each corner in its order, the way in from its two sides, in units.
 * @param unit The length that insets are shares of.
 * @param edge Shares of the depth from the back, each with how far the outline is drawn in.
 * @param round Share of both sides of a corner that its round takes, below one half. None
 *   where absent.
 */
export function extrudedForm<D extends string>(
  { shape }: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>,
  inward: readonly (readonly [x: number, y: number])[],
  unit: IDetailForm.Length<D>,
  edge: readonly (readonly [at: number, inset: number])[],
  round: number = 0,
): IDetailForm.Form<D> | undefined {
  if (shape.type !== "extrusion" || shape.depth === undefined) return undefined;
  const corners = shape.outer.filter(isPoint<D>);
  if (corners.length !== shape.outer.length || corners.length !== inward.length) return undefined;
  const holes = (shape.holes ?? []).flatMap(([arc]) => arc && "radii" in arc && "y" in arc.radii ? [{
    type: "superellipse" as const,
    right: arc.radii.x, left: arc.radii.x, up: arc.radii.y, down: arc.radii.y,
    exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
    centre: arc.center,
  }] : []);
  if (holes.length !== (shape.holes ?? []).length) return undefined;
  const end = (side: number) => ({ x: 0, y: 0, z: scaled(side, shape.depth!) });
  return Sketch.sweep<D>({
    correspondence: "parameter",
    spine: { points: [end(-0.5), end(0.5)], normal: { x: 1, y: 0, z: 0 } },
    stations: edge.map(([at, inset]) => {
      const drawn = corners.map(({ x, y }, index): Point<D> => {
        const [u, v] = inward[index]!;
        return {
          x: u === 0 || inset === 0 ? x : sum(x, scaled(u * inset, unit)),
          y: v === 0 || inset === 0 ? y : sum(y, scaled(v * inset, unit)),
        };
      });
      return {
        at,
        section: { type: "polygon", points: round === 0 ? drawn : rounded(drawn, round) },
        ...(holes.length ? { holes } : {}),
      };
    }),
  });
}

/** The ring with a round of a parabola at every corner. */
function rounded<D extends string>(ring: readonly Point<D>[], share: number): Point<D>[] {
  return ring.flatMap((corner, index) => {
    const before = ring[(index + ring.length - 1) % ring.length]!;
    const after = ring[(index + 1) % ring.length]!;
    return ROUND.map(([a, b, c]): Point<D> => {
      const at = (axis: "x" | "y"): IDetailForm.Length<D> => sum(
        sum(scaled(a * share, before[axis]), scaled(c * share, after[axis])),
        scaled(b + (a + c) * (1 - share), corner[axis]),
      );
      return { x: at("x"), y: at("y") };
    });
  });
}

function isPoint<D extends string>(
  entry: IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D>,
): entry is Point<D> {
  return "x" in entry;
}
