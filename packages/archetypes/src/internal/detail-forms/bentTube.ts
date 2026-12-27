import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

const AXES = ["x", "y", "z"] as const;

/**
 * Straight lengths joined by elbows, each a closed body of its own.
 *
 * An elbow leaves and meets its lengths in their own directions and passes the middle of
 * its arc. With `c` the cosine of half its turn, the middle lies `setback / (2 + 2c)`
 * times the difference of the two directions from the corner.
 */
export function bentTube<D extends string>(
  { start, runs, radius, setback = 0 }: AutoMovieArchetypeSketch.ITube<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IGroup, D> {
  type Length = IAutoMovieModelDeclaration.IExpression<D>;
  type Point = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>;
  type Body = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.IBody, D>;
  const along = (
    from: Point,
    direction: IAutoMovieVector3,
    length: Length,
  ): Point => {
    const [x, y, z] = AXES.map((axis): Length =>
      direction[axis] === 0
        ? from[axis]
        : sum(from[axis], scaled(direction[axis], length)),
    );
    return { x: x!, y: y!, z: z! };
  };
  const body = (
    points: readonly Point[],
    first: IAutoMovieVector3,
    last: IAutoMovieVector3,
  ): Body => {
    // The axis that the first direction leans on least is never along it.
    const least = AXES.reduce((a, b) =>
      Math.abs(first[b]) < Math.abs(first[a]) ? b : a,
    );
    return {
      form: {
        type: "sweep",
        sweep: {
          correspondence: "parameter",
          spine: {
            points,
            normal: { x: 0, y: 0, z: 0, [least]: 1 },
            tangents: { start: first, end: last },
          },
          stations: [
            {
              at: 0,
              section: {
                type: "superellipse",
                right: radius,
                left: radius,
                up: radius,
                down: radius,
                exponents: {
                  upperRight: 2,
                  upperLeft: 2,
                  lowerLeft: 2,
                  lowerRight: 2,
                },
              },
            },
          ],
        },
      },
    };
  };
  const bodies: Body[] = [];
  let corner: Point = start;
  for (const [i, { toward, length }] of runs.entries()) {
    const next = runs[i + 1];
    const end = along(corner, toward, length);
    const bent = setback !== 0;
    bodies.push(
      body(
        [
          i && bent ? along(corner, toward, setback) : corner,
          next && bent
            ? along(corner, toward, difference(length, setback))
            : end,
        ],
        toward,
        toward,
      ),
    );
    if (next && bent) {
      const cosine: number = AXES.reduce(
        (total, axis) => total + toward[axis] * next.toward[axis],
        0,
      );
      const share: number = 1 / (2 + 2 * Math.sqrt((1 + cosine) / 2));
      const inward = {
        x: next.toward.x - toward.x,
        y: next.toward.y - toward.y,
        z: next.toward.z - toward.z,
      };
      bodies.push(
        body(
          [
            along(end, toward, scaled(-1, setback)),
            along(end, inward, scaled(share, setback)),
            along(end, next.toward, setback),
          ],
          toward,
          next.toward,
        ),
      );
    }
    corner = end;
  }
  return { type: "group", bodies };
}
