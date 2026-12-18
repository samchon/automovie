import type {
  IAutoMovieModelShapeTorus,
  IAutoMovieProfilePoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import type { IModelBar } from "./IModelBar";
import { createModelBar } from "./createModelBar";
import { createModelRod } from "./createModelRod";
import type { IModelTorusDivision } from "./IModelTorusDivision";
import { divideModelTorus } from "./divideModelTorus";
import { formModelRound } from "./formModelRound";
import { sampleModelArc } from "./sampleModelArc";

/**
 * A round bar bent about local Y: one straight bar for each segment, or one
 * convex cell when the bar has flat sides.
 *
 * Flat sides follow `torus` of OpenJSCAD `4375468d31` (`primitives/torus.js`),
 * which turns a polygon whose first corner points outward. Round segments stand
 * between two points each, as a composite cable's do in MuJoCo `3.3.0`
 * (`mjCComposite::AddCableBody`, `src/user/user_composite.cc`).
 *
 * @param turns Whole turns that lie one on another along `+Y`.
 * @throws {Error} If a radius or the arc is invalid, flat sides cross the axis or
 *   have round ends, or turns stack on a part of a circle.
 */
export function formModelTorus(
  shape: IAutoMovieModelShapeTorus,
  turns: number = 1,
): IModelSolid[] {
  const { radius, tube, sides } = shape;
  for (const value of [radius, tube])
    if (!(value > 0 && value < Infinity))
      throw new Error(`its radius of ${value} is no positive length`);
  if (shape.round === true && sides !== undefined)
    throw new Error("only a round bar has round ends");
  const division: IModelTorusDivision = divideModelTorus(shape);
  if (shape.winds !== undefined && !division.full)
    throw new Error("it winds more than one turn over a part of a circle");
  const first: IModelSolid[] =
    sides === undefined
      ? bars(shape, division)
      : formModelRound(
          { ...shape, segments: division.segments },
          [section(shape, sides)],
          false,
        );
  return Array.from(
    { length: turns },
    (_: unknown, turn: number): IModelSolid[] =>
      turn === 0
        ? first
        : first.map(
            (solid: IModelSolid): IModelSolid => ({
              ...solid,
              local: {
                ...solid.local,
                position: {
                  ...solid.local.position,
                  y: solid.local.position.y + 2 * tube * turn,
                },
              },
            }),
          ),
  ).flat();
}

/** A round bar from each point of the circle to the next. */
function bars(
  shape: IAutoMovieModelShapeTorus,
  { angles, segments, reach, full }: IModelTorusDivision,
): IModelSolid[] {
  const points: IAutoMovieVector3[] = angles.map(
    (angle: number): IAutoMovieVector3 => ({
      x: reach * Math.cos(angle),
      y: 0,
      z: reach * Math.sin(angle),
    }),
  );
  return Array.from({ length: segments }, (_: unknown, k: number): IModelSolid => {
    const bar: IModelBar = createModelBar(
      points[k]!,
      points[full ? (k + 1) % segments : k + 1]!,
    );
    return createModelRod(
      { radius: shape.tube, round: shape.round },
      bar.length,
      bar.frame,
    );
  });
}

/** The bar's regular section, first corner outward. */
function section(
  shape: IAutoMovieModelShapeTorus,
  sides: number,
): IAutoMovieProfilePoint[] {
  return sampleModelArc({
    center: { x: shape.radius, y: 0 },
    radii: { x: shape.tube, y: shape.tube },
    from: 0,
    to: 360,
    segments: sides,
  });
}
