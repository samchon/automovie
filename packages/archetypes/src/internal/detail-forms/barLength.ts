import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

type Anchor<D extends string> = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;
type Point<D extends string> = Readonly<Record<IDetailForm.Axis, IDetailForm.Length<D>>>;

const AXES = ["x", "y", "z"] as const;

/** The length of a bar whose two ends stand in one frame, by their offsets, turns and reaches. */
export function barLength<D extends string>(
  { from, to }: Readonly<Record<"from" | "to", Anchor<D>>>,
): IDetailForm.Length<D> | undefined {
  if (from.part !== to.part || from.axes !== to.axes || placed(from) || placed(to)) return undefined;
  if (AXES.some((axis) => from.align?.[axis] !== to.align?.[axis])) return undefined;
  const start = pointOf(from);
  const end = pointOf(to);
  const [first, ...others] = AXES.filter((axis) => start[axis] !== end[axis]).map((axis) => {
    const way = difference(end[axis], start[axis]);
    return { operator: "*", left: way, right: way } as const;
  });
  return first && { function: "sqrt", of: others.reduce<IDetailForm.Length<D>>(sum, first) };
}

/** Whether an anchor's place depends on more than its offset, turn and reach. */
function placed<D extends string>(anchor: Anchor<D>): boolean {
  return Object.keys(anchor).some((field) => !STATED.has(field));
}

const STATED: ReadonlySet<string> = new Set(["part", "align", "axes", "offset", "turn", "reach"]);

/** An anchor's place in the frame of its part, from the part's own point. */
function pointOf<D extends string>({ offset, turn, reach }: Anchor<D>): Point<D> {
  let point: Point<D> = { x: reach?.x ?? 0, y: reach?.y ?? 0, z: reach?.z ?? 0 };
  // The last turn is the innermost one.
  for (const [axis, u, v] of [["z", "x", "y"], ["y", "z", "x"], ["x", "y", "z"]] as const) {
    const angle = turn?.[axis];
    if (angle === undefined) continue;
    const part = (name: "cos" | "sin", length: IDetailForm.Length<D>) =>
      ({ operator: "*", left: { function: name, of: angle }, right: length }) as const;
    point = {
      ...point,
      [u]: difference(part("cos", point[u]), part("sin", point[v])),
      [v]: sum(part("sin", point[u]), part("cos", point[v])),
    };
  }
  const at = (axis: IDetailForm.Axis): IDetailForm.Length<D> => {
    const shift = offset?.[axis];
    if (shift === undefined) return point[axis];
    return point[axis] === 0 ? shift : sum(shift, point[axis]);
  };
  return { x: at("x"), y: at("y"), z: at("z") };
}
