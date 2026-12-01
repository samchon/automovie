import type { IAutoMovieMotionTrajectory } from "@automovie/interface";
import { motionTrajectoryRatio } from "./motionTrajectoryRatio";
import { refuseTrajectory } from "./refuseTrajectory";

/*
 * A trajectory's path: its legs measured, eased where it asks, and laid end to end
 * from its start, and the place, heading and curvature a distance along a row
 * reaches.
 *
 * Each leg lays as one row, or, with a `transition`, as up to three: a
 * half-clothoid in from the join before, the leg's own shape shortened, and a
 * half-clothoid out to the join after. The two halves at a join run the
 * curvature linearly from the leg before's end to the leg after's start
 * through their mean, so curvature is continuous there and each leg keeps its
 * horizontal length. Between straights and turns this keeps the total heading
 * change too: the two halves turn `(κa + κb) L / 2`, what the legs turned over
 * the same `L`.
 *
 * A straight and an arc are placed in closed form, as the archetype trajectory
 * placed them, so a trajectory without clothoids keeps its bits. A clothoid row is
 * cut at preparation into pieces over which the heading varies by at most half
 * a radian, each piece's start placed once; a read integrates `(sin θ, cos θ)`
 * from its piece's start by ten-point Gauss-Legendre quadrature (Abramowitz
 * and Stegun, Handbook of Mathematical Functions, 1964, 25.4.30 and table
 * 25.4). On so short a piece the integrand is entire with a phase change of at
 * most 0.5, so the rule's error, of order `0.5^20 / 20!`, is far below a
 * double's precision: the result is the Fresnel integral of the clothoid (DLMF
 * 7.2) to rounding.
 *
 * A Bloss easement runs its curvature on `3t² − 2t³` of its share instead, so
 * its rate is continuous and 0 at both ends. Its heading is the closed-form
 * integral `κa s + Δκ L (t³ − t⁴ / 2)`, a quartic in `s`, and it is placed by
 * the same pieces and quadrature, whose integrand stays entire. A transition's
 * two halves are the two halves of one Bloss easement over the whole
 * transition, each knowing its offset in it, so the rate is continuous at the
 * join too.
 */
export namespace motionTrajectoryPath {
  /* The shape a row lays. */
  export type Shape = IStraightShape | ITurnShape | IClothoidShape;

  /* A straight row. */
  export interface IStraightShape {
    type: "straight";
  }

  /* A circular row, placed by the archetype trajectory's closed form. */
  export interface ITurnShape {
    type: "turn";

    /* 1 for a left turn, -1 for a right one, relative to travel. */
    side: number;

    /* The radius, metres. */
    radius: number;
  }

  /* A clothoid row. */
  export interface IClothoidShape {
    type: "clothoid";

    /* The curvature at the row's start, one over metres. */
    start: number;

    /* The curvature's rate per horizontal metre. */
    rate: number;

    /* The pieces, each with its start placed. */
    pieces: readonly IPiece[];

    /* Whether `transition` inserted it, else an explicit clothoid leg. */
    inserted: boolean;

    /* The Bloss easement it is part of; a linear clothoid when absent. */
    bloss?: IBloss;
  }

  /*
   * A Bloss easement a row lies on: the whole easement's ground length, the
   * row's offset in it and its whole curvature change. The row's `start` is the
   * curvature at its own start.
   */
  export interface IBloss {
    full: number;
    offset: number;
    change: number;
  }

  /* A clothoid piece's start: ground covered in the row, place and travel angle. */
  export interface IPiece {
    ground: number;
    x: number;
    z: number;
    angle: number;
  }

  /* One row with where it starts. */
  export interface IRow {
    /* The index of the leg it belongs to. */
    index: number;

    /* The leg. */
    leg: IAutoMovieMotionTrajectory.ILeg;

    /* Its shape. */
    shape: Shape;

    /* Distance along the path at which the row starts, metres. */
    from: number;

    /* The row's length along the path, metres: its run lengthened by its grade. */
    span: number;

    /* Its run on the ground, metres. */
    run: number;

    /* Metres it gains, 0 when level. */
    rise: number;

    /* Whether the entity goes backward along it. */
    reverse: boolean;

    /* The signed distance rolled where the row starts, metres. */
    progress: number;

    /* The root's X, height and Z where the row starts, metres. */
    x: number;
    y: number;
    z: number;

    /* The heading faced where the row starts, degrees. */
    heading: number;
  }

  /* One leg's stretch of the path. */
  export interface ILegRow {
    leg: IAutoMovieMotionTrajectory.ILeg;
    from: number;
    span: number;
  }

  /* A join where the curvature jumps. */
  export interface IJoin {
    /* The leg after the join. */
    index: number;
    distance: number;
    before: number;
    after: number;
  }

  /*
   * A place on the path, the heading faced, the curvature there, its rate per
   * metre of ground and that rate's own rate.
   */
  export interface IPose {
    x: number;
    y: number;
    z: number;
    heading: number;
    curvature: number;
    rate: number;
    second: number;
  }

  /* The laid path. */
  export interface ILayResult {
    rows: IRow[];
    legs: ILegRow[];
    joins: IJoin[];
    length: number;
  }

  /*
   * A trajectory's legs measured, eased and laid end to end from its start.
   * Refuses a leg whose length or radius is not positive, a turn of no angle,
   * a path length that is unrepresentable, and a transition that is not
   * positive or longer than a leg can give.
   */
  export function lay(
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  ): ILayResult {
    const fix: string =
      "give the trajectory a start, positive lengths, radii, speeds and rates, and nonzero turns";
    const measures: IMeasure[] = trajectory.legs.map(
      (leg: IAutoMovieMotionTrajectory.ILeg, index: number): IMeasure => {
        const size: number = leg.kind === "turn" ? leg.radius : leg.length;
        if (size <= 0)
          refuseTrajectory(
            `trajectory.legs[${index}]`,
            size,
            "a leg's length or radius must be positive",
            fix,
          );
        if (leg.kind === "turn" && leg.angle === 0)
          refuseTrajectory(
            `trajectory.legs[${index}].angle`,
            leg.angle,
            "a turn must change the heading",
            fix,
          );
        return {
          run:
            leg.kind === "turn"
              ? leg.radius * Math.abs(leg.angle) * DEGREE
              : leg.length,
          start: 0,
          end: 0,
        };
      },
    );
    // Curvature at each leg's ends: a clothoid starts where the leg before ends.
    let before: number = 0;
    trajectory.legs.forEach(
      (leg: IAutoMovieMotionTrajectory.ILeg, index: number): void => {
        const measure: IMeasure = measures[index]!;
        if (leg.kind === "turn") {
          measure.start = Math.sign(leg.angle) / leg.radius;
          measure.end = measure.start;
        } else if (leg.kind === "clothoid") {
          measure.start = before;
          measure.end = leg.curvature;
        }
        before = measure.end;
      },
    );

    // The halves each join's easement takes from the legs on either side.
    const transition: number | undefined = trajectory.transition;
    if (transition !== undefined && transition <= 0)
      refuseTrajectory(
        "trajectory.transition",
        transition,
        "a transition must be positive",
        "give the transition's length in metres, or leave it out",
      );
    const half: number = (transition ?? 0) / 2;
    const bloss: boolean = trajectory.easement === "bloss";
    const steps: boolean[] = measures.map(
      (measure: IMeasure, index: number): boolean =>
        index > 0 && measures[index - 1]!.end !== measure.start,
    );
    if (transition !== undefined) {
      let longest: number = Infinity;
      measures.forEach((measure: IMeasure, index: number): void => {
        const ends: number =
          (steps[index] ? 1 : 0) + (steps[index + 1] === true ? 1 : 0);
        if (ends > 0) longest = Math.min(longest, (2 * measure.run) / ends);
      });
      if (transition > longest)
        refuseTrajectory(
          "trajectory.transition",
          transition,
          `a ${transition} m transition takes more than a leg's length from it`,
          "shorten the transition or lengthen the legs beside a curvature change",
          { type: "range", minimum: 0, maximum: longest, unit: "m" },
        );
    }

    const rows: IRow[] = [];
    const legs: ILegRow[] = [];
    const joins: IJoin[] = [];
    const cursor: ICursor = {
      x: trajectory.start.x,
      y: 0,
      z: trajectory.start.z,
      heading: trajectory.start.heading,
      length: 0,
      progress: 0,
    };
    trajectory.legs.forEach(
      (leg: IAutoMovieMotionTrajectory.ILeg, index: number): void => {
        const measure: IMeasure = measures[index]!;
        const legFrom: number = cursor.length;
        const eased: boolean = transition !== undefined;
        const inward: number = eased && steps[index] ? half : 0;
        const outward: number = eased && steps[index + 1] === true ? half : 0;
        if (!eased && steps[index])
          joins.push({
            index,
            distance: cursor.length,
            before: measures[index - 1]!.end,
            after: measure.start,
          });

        // The core keeps the leg's own shape; a clothoid core keeps its start and rate.
        const coreRun: number = measure.run - inward - outward;
        const rate: number =
          leg.kind === "clothoid"
            ? (measure.end - measure.start) / measure.run
            : 0;
        const own: IBloss | undefined =
          leg.kind === "clothoid" && leg.easement === "bloss"
            ? {
                full: measure.run,
                offset: 0,
                change: measure.end - measure.start,
              }
            : undefined;
        const coreEnd: number =
          leg.kind === "clothoid"
            ? own === undefined
              ? measure.start + rate * coreRun
              : curvatureAt(
                  {
                    type: "clothoid",
                    start: measure.start,
                    rate,
                    pieces: [],
                    inserted: false,
                    bloss: own,
                  },
                  coreRun,
                )
            : measure.end;
        if (inward > 0) {
          const middle: number = (measures[index - 1]!.end + measure.start) / 2;
          push(rows, cursor, index, leg, measure.run, inward, {
            type: "clothoid",
            start: middle,
            rate: (measure.start - middle) / inward,
            pieces: [],
            inserted: true,
            ...(bloss
              ? {
                  bloss: {
                    full: 2 * half,
                    offset: half,
                    change: measure.start - measures[index - 1]!.end,
                  },
                }
              : {}),
          });
        }
        if (coreRun > 0 || (inward === 0 && outward === 0))
          push(
            rows,
            cursor,
            index,
            leg,
            measure.run,
            coreRun,
            leg.kind === "straight"
              ? { type: "straight" }
              : leg.kind === "turn"
                ? {
                    type: "turn",
                    side: Math.sign(leg.angle),
                    radius: leg.radius,
                  }
                : {
                    type: "clothoid",
                    start: measure.start,
                    rate,
                    pieces: [],
                    inserted: false,
                    ...(own === undefined ? {} : { bloss: own }),
                  },
          );
        if (outward > 0) {
          const middle: number = (coreEnd + measures[index + 1]!.start) / 2;
          push(rows, cursor, index, leg, measure.run, outward, {
            type: "clothoid",
            start: coreEnd,
            rate: (middle - coreEnd) / outward,
            pieces: [],
            inserted: true,
            ...(bloss
              ? {
                  bloss: {
                    full: 2 * half,
                    offset: 0,
                    change: measures[index + 1]!.start - coreEnd,
                  },
                }
              : {}),
          });
        }
        legs.push({ leg, from: legFrom, span: cursor.length - legFrom });
      },
    );
    return { rows, legs, joins, length: cursor.length };
  }

  /*
   * Where a row has taken the root after a distance along it, from 0 to its
   * span.
   */
  export function advance(row: IRow, along: number): IPose {
    // The ground covered and the height gained, in the grade's proportion; a level row covers what it travels.
    const ground: number =
      row.rise === 0 ? along : gradedComponent(row.run, along, row.span);
    const height: number =
      row.rise === 0
        ? row.y
        : row.y + gradedComponent(row.rise, along, row.span);

    // A reversed row travels opposite to the heading it faces.
    const travel: number = row.reverse ? row.heading + 180 : row.heading;
    const h: number = travel * DEGREE;
    const shape: Shape = row.shape;
    if (shape.type === "straight")
      return {
        x: row.x + ground * Math.sin(h),
        y: height,
        z: row.z + ground * Math.cos(h),
        heading: row.heading,
        curvature: 0,
        rate: 0,
        second: 0,
      };
    if (shape.type === "turn") {
      // Forward is (sin h, cos h) on (X, Z) and left is (cos h, -sin h); the centre lies a radius to the turning side of the way the root travels.
      const side: number = shape.side;
      const swept: number = (side * ground) / shape.radius;
      const cx: number = row.x + side * shape.radius * Math.cos(h);
      const cz: number = row.z - side * shape.radius * Math.sin(h);
      return {
        x: cx - side * shape.radius * Math.cos(h + swept),
        y: height,
        z: cz + side * shape.radius * Math.sin(h + swept),
        heading: row.heading + swept / DEGREE,
        curvature: side / shape.radius,
        rate: 0,
        second: 0,
      };
    }

    // The piece holding the ground, then the quadrature from its start.
    const pieces: readonly IPiece[] = shape.pieces;
    let low: number = 0;
    let high: number = pieces.length;
    while (high - low > 1) {
      const middle: number = (low + high) >>> 1;
      if (pieces[middle]!.ground <= ground) low = middle;
      else high = middle;
    }
    const piece: IPiece = pieces[low]!;
    const end: IPiece = integrate(shape, h, piece, ground);
    return {
      x: end.x,
      y: height,
      z: end.z,
      heading: row.heading + (end.angle - h) / DEGREE,
      curvature: curvatureAt(shape, ground),
      rate: rateAt(shape, ground),
      second: secondAt(shape, ground),
    };
  }

  /*
   * A clothoid or Bloss row's curvature at a ground distance into it.
   */
  export function curvatureAt(shape: IClothoidShape, ground: number): number {
    const bloss: IBloss | undefined = shape.bloss;
    if (bloss === undefined) return shape.start + shape.rate * ground;
    return (
      shape.start +
      bloss.change *
        (smooth((bloss.offset + ground) / bloss.full) -
          smooth(bloss.offset / bloss.full))
    );
  }

  /*
   * A clothoid or Bloss row's curvature rate per metre of ground at a ground
   * distance into it: constant on a clothoid, `Δκ / L · 6t(1 − t)` on Bloss.
   */
  export function rateAt(shape: IClothoidShape, ground: number): number {
    const bloss: IBloss | undefined = shape.bloss;
    if (bloss === undefined) return shape.rate;
    const share: number = (bloss.offset + ground) / bloss.full;
    return (bloss.change / bloss.full) * 6 * share * (1 - share);
  }

  /*
   * The rate of a clothoid or Bloss row's curvature rate per metre of ground:
   * 0 on a clothoid, `Δκ / L² · 6(1 − 2t)` on Bloss.
   */
  export function secondAt(shape: IClothoidShape, ground: number): number {
    const bloss: IBloss | undefined = shape.bloss;
    if (bloss === undefined) return 0;
    const share: number = (bloss.offset + ground) / bloss.full;
    return (bloss.change / (bloss.full * bloss.full)) * 6 * (1 - 2 * share);
  }

  /*
   * A row's greatest curvature rate in magnitude, signed: a clothoid's
   * constant, or a Bloss row's at the share nearest the easement's middle.
   */
  export function steepestRate(shape: IClothoidShape, run: number): number {
    const bloss: IBloss | undefined = shape.bloss;
    if (bloss === undefined) return shape.rate;
    const middle: number = Math.min(
      run,
      Math.max(0, bloss.full / 2 - bloss.offset),
    );
    return rateAt(shape, middle);
  }

  /* A leg's run and its end curvatures. */
  interface IMeasure {
    run: number;
    start: number;
    end: number;
  }

  /* Where laying has reached. */
  interface ICursor {
    x: number;
    y: number;
    z: number;
    heading: number;
    length: number;
    progress: number;
  }

  /*
   * Lay one row of a leg over `run` of its horizontal length and move the
   * cursor to its end. A row is the whole leg unless a transition cut it, and
   * takes the leg's grade, so its rise is the leg's in proportion.
   */
  function push(
    rows: IRow[],
    cursor: ICursor,
    index: number,
    leg: IAutoMovieMotionTrajectory.ILeg,
    legRun: number,
    run: number,
    shape: Shape,
  ): void {
    const legRise: number = leg.rise ?? 0;
    const rise: number =
      legRise === 0 ? 0 : run === legRun ? legRise : (legRise * run) / legRun;
    const grade: number = rise === 0 ? 0 : rise / run;
    const ordinary: number =
      rise === 0 ? run : run * Math.sqrt(1 + grade * grade);
    const span: number =
      Math.abs(ordinary) === Infinity ? Math.hypot(run, rise) : ordinary;
    const next: number = cursor.length + span;
    if (next <= cursor.length || Math.abs(next) === Infinity)
      refuseTrajectory(
        `trajectory.legs[${index}]`,
        span,
        "the trajectory must gain a representable distance along each leg",
        "give the trajectory a start, positive lengths, radii, speeds and rates, and nonzero turns",
      );
    const row: IRow = {
      index,
      leg,
      shape,
      from: cursor.length,
      span,
      run,
      rise,
      reverse: leg.reverse === true,
      progress: cursor.progress,
      x: cursor.x,
      y: cursor.y,
      z: cursor.z,
      heading: cursor.heading,
    };
    if (shape.type === "clothoid") prepare(row, shape);
    rows.push(row);
    const end: IPose = advance(row, span);
    cursor.x = end.x;
    cursor.y = end.y;
    cursor.z = end.z;
    cursor.heading = end.heading;
    cursor.length = next;
    cursor.progress += row.reverse ? -span : span;
  }

  /*
   * Cut a clothoid row into pieces of at most half a radian of heading change
   * and place each piece's start by quadrature from the one before.
   */
  function prepare(row: IRow, shape: IClothoidShape): void {
    const steepest: number = Math.max(
      Math.abs(shape.start),
      Math.abs(shape.start + shape.rate * row.run),
    );
    const count: number = Math.max(1, Math.ceil((steepest * row.run) / 0.5));
    const h: number = (row.reverse ? row.heading + 180 : row.heading) * DEGREE;
    const pieces: IPiece[] = [{ ground: 0, x: row.x, z: row.z, angle: h }];
    for (let k: number = 1; k < count; k++)
      pieces.push(integrate(shape, h, pieces[k - 1]!, (row.run * k) / count));
    shape.pieces = pieces;
  }

  /*
   * The travel angle at a ground distance into a clothoid or Bloss row,
   * radians, from its start angle `h`: `h + κ0 u + c u² / 2` on a clothoid,
   * and on Bloss `h + κ0 u + Δκ (L (B(t1) − B(t0)) − b(t0) u)` with
   * `b = 3t² − 2t³`, `B = t³ − t⁴ / 2` its integral, `t0` the row's offset
   * share and `t1` the share at `u`.
   */
  function angleAt(shape: IClothoidShape, h: number, ground: number): number {
    const bloss: IBloss | undefined = shape.bloss;
    // The clothoid keeps its original sum order, so a trajectory without Bloss
    // easements places its rows to the same bits as before they existed.
    if (bloss === undefined)
      return h + shape.start * ground + (shape.rate * ground * ground) / 2;
    const from: number = bloss.offset / bloss.full;
    const to: number = (bloss.offset + ground) / bloss.full;
    return (
      h +
      (shape.start * ground +
        bloss.change *
          (bloss.full * (integral(to) - integral(from)) -
            smooth(from) * ground))
    );
  }

  /*
   * The place and travel angle at `ground` along a clothoid or Bloss row, from
   * a piece's start: `(x, z) += ∫ (sin θ, cos θ) du`.
   */
  function integrate(
    shape: IClothoidShape,
    h: number,
    piece: IPiece,
    ground: number,
  ): IPiece {
    const half: number = (ground - piece.ground) / 2;
    const middle: number = (ground + piece.ground) / 2;
    let x: number = 0;
    let z: number = 0;
    for (const [node, weight] of GAUSS_LEGENDRE_10) {
      const angle: number = angleAt(shape, h, middle + half * node);
      x += weight * Math.sin(angle);
      z += weight * Math.cos(angle);
    }
    return {
      ground,
      x: piece.x + x * half,
      z: piece.z + z * half,
      angle: angleAt(shape, h, ground),
    };
  }

  /*
   * Project one component without prematurely rounding the product to zero or
   * infinity.
   */
  function gradedComponent(
    component: number,
    along: number,
    span: number,
  ): number {
    if (component === 0 || along === 0) return 0;
    const product: number = component * along;
    const magnitude: number = Math.abs(product);
    // Below the least normal value an intermediate product loses significand bits.
    if (magnitude >= 2 ** -1022 && Math.abs(magnitude) !== Infinity)
      return product / span;
    return (
      Math.sign(component) *
      motionTrajectoryRatio(Math.abs(component), along, span)
    );
  }
}

/* Radians per degree. */
const DEGREE: number = Math.PI / 180;

/*
 * Bloss's curvature share at a share of the easement, `3t² − 2t³`: 0 and 1 at
 * the ends with zero slope there.
 */
function smooth(share: number): number {
  return share * share * (3 - 2 * share);
}

/*
 * The integral of `smooth` from 0, `t³ − t⁴ / 2`.
 */
function integral(share: number): number {
  return share * share * share * (1 - share / 2);
}

/*
 * Ten-point Gauss-Legendre nodes on [-1, 1] and weights (Abramowitz and
 * Stegun, table 25.4), exact for polynomials to degree nineteen.
 */
const GAUSS_LEGENDRE_10: readonly (readonly [number, number])[] = [
  [-0.9739065285171717, 0.06667134430868814],
  [-0.8650633666889845, 0.1494513491505806],
  [-0.6794095682990244, 0.21908636251598204],
  [-0.4333953941292472, 0.26926671930999635],
  [-0.14887433898163122, 0.29552422471475287],
  [0.14887433898163122, 0.29552422471475287],
  [0.4333953941292472, 0.26926671930999635],
  [0.6794095682990244, 0.21908636251598204],
  [0.8650633666889845, 0.1494513491505806],
  [0.9739065285171717, 0.06667134430868814],
];
