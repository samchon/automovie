import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEllipticArc,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { outlineForm } from "../detail-forms/outlineForm";

/** An arc that states both of its radii, as the outline of a plate does. */
interface IArc extends Omit<IAutoMovieModelEllipticArc, "radii"> {
  radii: IAutoMovieVector2;
}

type Entry<D extends string> = IAutoMovieModelDeclaration.IBind<IAutoMovieVector2 | IArc, D>;
type Arc<D extends string> = IAutoMovieModelDeclaration.IBind<IArc, D>;

/** An f hole beside the bridge at `+X`, in half widths and half lengths of its straight stem. */
const F_HOLE: readonly (readonly [across: number, up: number])[] = [
  [2.2, -0.45],
  [0.9, 0],
  [-0.1, 0.45],
  [0.1, 0.72],
  [-0.4, 0.92],
  [-1.8, 1],
  [-3.6, 0.97],
  [-5, 0.86],
  [-5.8, 0.76],
  [-5.2, 0.66],
  [-3.9, 0.66],
  [-3.3, 0.76],
  [-3.4, 0.85],
  [-2.4, 0.89],
  [-1.9, 0.8],
  [-1.9, 0.6],
  [-1.6, 0.3],
  [-0.9, 0],
  [0.1, -0.45],
  [-0.1, -0.72],
  [0.4, -0.92],
  [1.9, -1],
  [3.9, -0.97],
  [5.6, -0.85],
  [6.6, -0.73],
  [6, -0.61],
  [4.5, -0.61],
  [3.7, -0.73],
  [3.9, -0.83],
  [2.7, -0.88],
  [2, -0.8],
  [1.9, -0.62],
];

/** Rounded edges of a flat plate, from its back to its front. */
const FLAT = [
  [0, 0.985],
  [0.25, 1],
  [0.75, 1],
  [1, 0.985],
] as const;

/** The same with a field that rises inside a channel along the edge, a third thicker. */
const RAISED = [
  [0, 0.985],
  [0.18, 1],
  [0.6, 1],
  [0.75, 0.985],
  [0.78, 0.96],
  [1, 0.925],
] as const;

/**
 * The back or the belly of an instrument from the outline of its plate, which starts at its
 * lower end. A raised belly has f holes where its solid has straight ones.
 */
export function drawPlate<D extends string>(
  shape: IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeExtrusion, D>,
  raised: boolean,
): IDetailForm.Form<D> {
  const outer = shape.outer as readonly Entry<D>[];
  const holes = (shape.holes ?? []) as readonly (readonly Entry<D>[])[];
  const { depth } = shape as { depth: IDetailForm.Length<D> };
  const upper = outer.filter((entry): entry is Arc<D> => "center" in entry).at(
    -1,
  )!;
  const middle = scaled(0.5, sum(upper.center.y, upper.radii.y));
  // The outline shrinks toward its own middle.
  const centred = (entry: Entry<D>): Entry<D> => "center" in entry
    ? {
        ...entry,
        center: { x: entry.center.x, y: difference(entry.center.y, middle) },
      }
    : { x: entry.x, y: difference(entry.y, middle) };
  const cuts = holes.map((ring, index) => {
    if (!raised) return ring.map(centred);
    // The corners of roundedOutline: the first lies at the upper right, the third across from it.
    const [first, , third] = ring as readonly Arc<D>[];
    const x = scaled(0.5, sum(first!.center.x, third!.center.x));
    const y = scaled(0.5, sum(first!.center.y, third!.center.y));
    const wide = sum(difference(first!.center.x, x), first!.radii.x);
    const long = sum(difference(first!.center.y, y), first!.radii.y);
    const side = index === 0 ? 1 : -1;
    const points = F_HOLE.map(([across, up]) =>
      centred({ x: sum(x, scaled(scaled<D>(side, across), wide)), y: sum(y, scaled(up, long)) }));
    return side === 1 ? points : points.reverse();
  });
  const thickness = raised ? scaled<D>({ operator: "/", left: 4, right: 3 }, depth) : depth;
  return AutoMovieArchetypeSketch.group<D>([
    {
      form: outlineForm<D>(
        outer.map(centred),
        thickness,
        raised ? RAISED : FLAT,
        cuts,
      ),
      offset: { x: 0, y: middle, z: raised ? scaled<D>({ operator: "/", left: 1, right: 6 }, depth) : 0 },
    },
  ]);
}
