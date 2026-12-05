import { type IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

/** A point of the plane. */
type IPlanarPoint = IAutoMovieSolveHalfPlaneProgram.IPoint;

/** A half-plane: a directed line with its inside on the left. */
type IHalfPlane = IAutoMovieSolveHalfPlaneProgram.ILine;

/** Determinant below which two directions count as parallel. */
const PARALLEL_DETERMINANT: number = 1e-9;

/**
 * Squared-length gap from 1 inside which a direction is unit within 1e-6.
 *
 * (1 - 1e-6)^2 = 1 - 2e-6 + 1e-12 bounds it, less a margin far above
 * rounding.
 */
const UNIT_INSIDE: number = 1.99e-6;

/**
 * Squared-length gap from 1 beyond which a direction is not unit within 1e-6.
 *
 * (1 + 1e-6)^2 = 1 + 2e-6 + 1e-12 bounds it, plus the same margin.
 */
const UNIT_OUTSIDE: number = 2.01e-6;

/** Determinant of two plane vectors, `a.x b.y - a.y b.x`. */
function planarDeterminant(a: IPlanarPoint, b: IPlanarPoint): number {
  return a.x * b.y - a.y * b.x;
}

/** Dot product of two plane vectors. */
function planarDot(a: IPlanarPoint, b: IPlanarPoint): number {
  return a.x * b.x + a.y * b.y;
}

/** Prepare `a + s b`. */
function preparePointAlong(
  a: IPlanarPoint,
  b: IPlanarPoint,
): (s: number) => IPlanarPoint {
  return (s: number): IPlanarPoint => ({
    x: a.x + s * b.x,
    y: a.y + s * b.y,
  });
}

/**
 * Solve the one-dimensional program on line `index`; null when infeasible.
 *
 * Finds the line's point within the disc and the earlier half-planes nearest
 * the preferred point, or furthest along it when `directional`.
 */
function solveHalfPlaneLine(
  lines: readonly IHalfPlane[],
  index: number,
  radius: number,
  preferred: IPlanarPoint,
  directional: boolean,
): IPlanarPoint | null {
  const line: IHalfPlane = lines[index]!;
  const dotProduct: number = planarDot(line.point, line.direction);
  const discriminant: number =
    dotProduct * dotProduct +
    radius * radius -
    planarDot(line.point, line.point);
  if (discriminant < 0) return null;
  const root: number = Math.sqrt(discriminant);
  let left: number = -dotProduct - root;
  let right: number = -dotProduct + root;
  for (let i: number = 0; i < index; ++i) {
    const other: IHalfPlane = lines[i]!;
    const denominator: number = planarDeterminant(
      line.direction,
      other.direction,
    );
    const numerator: number = planarDeterminant(other.direction, {
      x: line.point.x - other.point.x,
      y: line.point.y - other.point.y,
    });
    if (Math.abs(denominator) <= PARALLEL_DETERMINANT) {
      // Parallel lines: this one is wholly outside the other, or the other adds nothing.
      if (numerator < 0) return null;
      continue;
    }
    const t: number = numerator / denominator;
    if (denominator >= 0) right = Math.min(right, t);
    else left = Math.max(left, t);
    if (left > right) return null;
  }
  const along: (s: number) => IPlanarPoint = preparePointAlong(
    line.point,
    line.direction,
  );
  if (directional)
    return along(planarDot(preferred, line.direction) > 0 ? right : left);
  const t: number = planarDot(line.direction, {
    x: preferred.x - line.point.x,
    y: preferred.y - line.point.y,
  });
  return along(Math.min(right, Math.max(left, t)));
}

/**
 * Solve the two-dimensional program over the disc and every half-plane.
 *
 * Finds the point nearest the preferred point, or furthest along it when
 * `directional`, and the half-plane it failed on, `lines.length` when none.
 */
function solveHalfPlanePlane(
  lines: readonly IHalfPlane[],
  radius: number,
  preferred: IPlanarPoint,
  directional: boolean,
): IProgram2Result {
  const length: number = Math.hypot(preferred.x, preferred.y);
  let point: IPlanarPoint = directional
    ? { x: preferred.x * radius, y: preferred.y * radius }
    : length > radius
      ? {
          x: (preferred.x / length) * radius,
          y: (preferred.y / length) * radius,
        }
      : { x: preferred.x, y: preferred.y };
  for (let i: number = 0; i < lines.length; ++i) {
    const line: IHalfPlane = lines[i]!;
    if (
      planarDeterminant(line.direction, {
        x: line.point.x - point.x,
        y: line.point.y - point.y,
      }) > 0
    ) {
      const next: IPlanarPoint | null = solveHalfPlaneLine(
        lines,
        i,
        radius,
        preferred,
        directional,
      );
      if (next === null) return { failed: i, point };
      point = next;
    }
  }
  return { failed: lines.length, point };
}

/**
 * Relax an infeasible program from the half-plane the planar solve failed on.
 *
 * Finds the disc point whose greatest signed distance into the half-planes is
 * least; each violated half-plane bounds the earlier ones by their bisector.
 * The first `hard` half-planes are carried unchanged, as the paper carries its
 * obstacles'.
 */
function relaxHalfPlanes(
  lines: readonly IHalfPlane[],
  begin: number,
  radius: number,
  start: IPlanarPoint,
  hard: number,
): IPlanarPoint {
  let point: IPlanarPoint = start;
  let distance: number = 0;
  for (let i: number = begin; i < lines.length; ++i) {
    const line: IHalfPlane = lines[i]!;
    if (
      planarDeterminant(line.direction, {
        x: line.point.x - point.x,
        y: line.point.y - point.y,
      }) <= distance
    )
      continue;
    const projected: IHalfPlane[] = lines.slice(0, hard);
    const along: (s: number) => IPlanarPoint = preparePointAlong(
      line.point,
      line.direction,
    );
    for (let j: number = hard; j < i; ++j) {
      const other: IHalfPlane = lines[j]!;
      const determinant: number = planarDeterminant(
        line.direction,
        other.direction,
      );
      let at: IPlanarPoint;
      if (Math.abs(determinant) <= PARALLEL_DETERMINANT) {
        // Parallel: opposite directions bound nothing new; the same direction is already implied.
        if (planarDot(line.direction, other.direction) > 0) continue;
        at = {
          x: 0.5 * (line.point.x + other.point.x),
          y: 0.5 * (line.point.y + other.point.y),
        };
      } else
        at = along(
          planarDeterminant(other.direction, {
            x: line.point.x - other.point.x,
            y: line.point.y - other.point.y,
          }) / determinant,
        );
      const dx: number = other.direction.x - line.direction.x;
      const dy: number = other.direction.y - line.direction.y;
      const norm: number = Math.hypot(dx, dy);
      if (norm <= PARALLEL_DETERMINANT) continue;
      projected.push({ point: at, direction: { x: dx / norm, y: dy / norm } });
    }
    const before: IPlanarPoint = point;
    const solved: IProgram3Solved = solveHalfPlanePlane(
      projected,
      radius,
      { x: -line.direction.y, y: line.direction.x },
      true,
    );
    // In principle the projected program cannot fail; a failure is rounding, and the point before it is kept.
    point = solved.failed < projected.length ? before : solved.point;
    distance = planarDeterminant(line.direction, {
      x: line.point.x - point.x,
      y: line.point.y - point.y,
    });
  }
  return point;
}

/** A planar solve's point and the half-plane it failed on. */
interface ISolveHalfPlaneProgramPlanar {
  failed: number;
  point: IPlanarPoint;
}

/** The two-dimensional program's point and failed half-plane. */
interface IProgram2Result {
  failed: number;
  point: IPlanarPoint;
}

/** The three-dimensional program's point and failed half-plane. */
interface IProgram3Solved {
  failed: number;
  point: IPlanarPoint;
}

/**
 * Find the disc point nearest a preferred point inside every half-plane.
 *
 * When none satisfies them all, returns the disc point violating the worst
 * least: the two- and three-dimensional programs of optimal reciprocal
 * collision avoidance (van den Berg, Guy, Lin and Manocha 2011, sections 5.2
 * and 5.3). A point `v` lies inside a half-plane when
 * `det(direction, point - v) <= 0`, on the direction's left. Half-planes are
 * added in their given order, Seidel's incremental algorithm made
 * deterministic.
 *
 * The first `hard` half-planes, the paper's obstacles, stay hard in the
 * fallback unless they leave no disc point between them, when every
 * half-plane is relaxed alike.
 *
 * @param radius The disc's radius about the origin.
 * @param hard Leading half-planes the fallback keeps, from 0 to their count.
 * @throws {Error} When the radius is not positive, `hard` is not a whole count
 *   within the half-planes, or a direction is not a unit vector.
 */
export function solveHalfPlaneProgram(
  lines: readonly IAutoMovieSolveHalfPlaneProgram.ILine[],
  radius: number,
  preferred: IAutoMovieSolveHalfPlaneProgram.IPoint,
  hard: number = 0,
): IAutoMovieSolveHalfPlaneProgram.IResult {
  if (radius <= 0)
    throw new Error(
      `solveAutoMovieHalfPlaneProgram: the radius ${radius} is not positive`,
    );
  if (hard < 0 || hard > lines.length)
    throw new Error(
      `solveAutoMovieHalfPlaneProgram: hard ${hard} is not a count within the ${lines.length} half-planes`,
    );
  // Every half-plane is admitted before any is used: its four values read
  // once each in order, with no record a half-plane.
  for (let i: number = 0; i < lines.length; ++i) {
    const line: IHalfPlane = lines[i]!;

    // The squared length decides a direction plainly inside or outside the
    // unit band (its square lies within 1 - 2e-6 + 1e-12 to 1 + 2e-6 + 1e-12),
    // with room to spare for the rounding of either form; only a square near
    // the band's edge takes the length itself.
    const dx: number = line.direction.x;
    const dy: number = line.direction.y;
    const square: number = dx * dx + dy * dy;
    if (Math.abs(square - 1) < UNIT_INSIDE) continue;
    if (
      Math.abs(square - 1) > UNIT_OUTSIDE ||
      Math.abs(Math.hypot(dx, dy) - 1) > 1e-6
    )
      throw new Error(
        `solveAutoMovieHalfPlaneProgram: half-plane ${i}'s direction is not a unit vector`,
      );
  }
  const planar: ISolveHalfPlaneProgramPlanar = solveHalfPlanePlane(
    lines,
    radius,
    preferred,
    false,
  );
  if (planar.failed >= lines.length)
    return { point: planar.point, feasible: true };
  return {
    point: relaxHalfPlanes(
      lines,
      planar.failed,
      radius,
      planar.point,
      planar.failed < hard ? 0 : hard,
    ),
    feasible: false,
  };
}
