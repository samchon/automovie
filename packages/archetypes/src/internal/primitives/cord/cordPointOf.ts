import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point =
  | readonly [Measure, Measure, Measure]
  | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;
type BoundPoint = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

/**
 * Read the point of a point tuple or vector, or of a plain local offset anchor.
 *
 * Any other anchor semantics return `null` because the engine alone resolves them.
 */
export function cordPointOf(point: Point): BoundPoint;
export function cordPointOf(end: Point | Anchor): BoundPoint | null;
export function cordPointOf(value: Point | Anchor): BoundPoint | null {
  const isTuple = (
    candidate: Point | Anchor,
  ): candidate is readonly [Measure, Measure, Measure] => Array.isArray(candidate);
  if (isTuple(value)) return { x: value[0], y: value[1], z: value[2] };
  if (!("part" in value)) return { x: value.x, y: value.y, z: value.z };
  if (
    value.part !== null ||
    value.copy !== undefined ||
    value.align !== undefined ||
    value.station !== undefined ||
    value.limb !== undefined ||
    value.contact !== undefined ||
    value.touch !== undefined ||
    value.cast !== undefined ||
    value.nearest !== undefined ||
    value.farthest !== undefined ||
    value.spread !== undefined ||
    value.moves !== undefined ||
    value.turn !== undefined ||
    value.facing !== undefined ||
    value.until !== undefined ||
    value.reach !== undefined ||
    value.axes !== undefined
  ) {
    return null;
  }
  return {
    x: value.offset?.x ?? 0,
    y: value.offset?.y ?? 0,
    z: value.offset?.z ?? 0,
  };
}
