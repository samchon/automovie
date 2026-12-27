import type {
  IAutoMovieCompiledModel,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { weldDistance } from "../mesh-topology/weldDistance";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axis } from "../rigid-transforms/transform/axis";
import {
  multiply,
  rotateVector,
  normalize as unitRotation,
} from "../rotation/quaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import {
  addScaled,
  cross,
  distance,
  equals,
  length,
  normalize,
  subtract,
} from "../vectors/vector3";
import type { ILaidLine } from "./ILaidLine";
import type { ILineStop } from "./ILineStop";
import type { IResolvedLine } from "./IResolvedLine";
import { layLine } from "./layLine";
import { lineClearance } from "./lineClearance";

/**
 * Lay a line of a model by the places of what it hangs on. Both grips face from the first end
 * to the last, and their tails run away from one another.
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): a tendon through sites and over round bodies in their order
 */
export function measureLine(
  line: IAutoMovieCompiledModel.ILine,
  part: (id: string) => IAutoMovieTransform | null | undefined,
  site: (id: string) => IAutoMovieTransform | undefined,
  weigh: boolean = false,
  path?: readonly (string | number)[],
): IResolvedLine {
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const a: IAutoMovieVector3 = anchor(line.from);
  const b: IAutoMovieVector3 = anchor(line.to);
  const stops: readonly ILineStop[] = [
    { type: "point", at: a },
    ...(line.through ?? []).map(({ at, round }): ILineStop => {
      const center: IAutoMovieVector3 = anchor(at);
      return round
        ? {
            type: "round",
            at: center,
            radius: round.radius + (round.clearance ?? 0),
            axis: round.axis && carried(at, round.axis),
            side: round.side && carried(at, round.side),
          }
        : { type: "point", at: center };
    }),
    { type: "point", at: b },
  ];
  const tails: number = (line.from.overhang ?? 0) + (line.to.overhang ?? 0);
  const laid: ILaidLine = layLine(
    stops,
    line.length === null ? null : line.length - tails,
    line.deviation ?? DRAWN_DEVIATION,
    line.hangs,
    weigh,
  );
  // Own anchor separation norm can overflow binary64.
  if (laid.taut <= 0 || laid.taut === Infinity)
    throw new RangeError(`Line ${line.id} needs distinct anchors at a representable distance`);
  const from: IAutoMovieVector3 = extend(line.from, a, laid.from, -1);
  const to: IAutoMovieVector3 = extend(line.to, b, laid.to, 1);
  const tail: number = (from === a ? 0 : distance(from, a)) +
    (to === b ? 0 : distance(b, to));
  const metres: number = laid.taut + tail;
  // Own overhang span distance can overflow binary64.
  if (metres === Infinity)
    throw new RangeError(`Line ${line.id} overhang exceeds the representable span`);
  // A straight line stays one bar with its tails.
  function withTails(
    path: readonly IAutoMovieVector3[],
  ): readonly IAutoMovieVector3[] {
    if (path.length === 2) return [from, to];
    if (from === a && to === b) return path;
    return [...(from === a ? [] : [from]), ...path, ...(to === b ? [] : [to])];
  }
  const points: readonly IAutoMovieVector3[] = withTails(laid.points);
  const across: IAutoMovieVector3 | null = line.section &&
    carried(line.from, line.section.across);
  // Two unit directions in one line keep a cross product of their rounding alone.
  if (across && points.some((point, i) =>
    i > 0 && length(cross(normalize(subtract(point, points[i - 1]!)), across)) <= weldDistance(1)))
    throw new RangeError(`The width of line ${line.id} lies along the line`);
  return {
    ...(path && { warnings: lineClearance(line, path, stops, points) }),
    span: {
      from,
      to,
      length: metres,
      slack: line.length !== null && metres < line.length,
    },
    direction: laid.from,
    points,
    bars: laid.bars && withTails(laid.bars),
    across,
    frames,
  };

  function carried(
    end: IAutoMovieCompiledModel.ILineEnd,
    way: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieTransform | null | undefined = end.type === "affordance"
      ? site(end.affordance)
      : end.part === null
        ? null
        : part(end.part);
    return frame ? rotateVector(frame.rotation, way) : way;
  }

  function anchor(end: IAutoMovieCompiledModel.ILineEnd): IAutoMovieVector3 {
    if (end.type === "affordance") {
      const frame: IAutoMovieTransform | undefined = site(end.affordance);
      if (!frame)
        throw new RangeError(`Line ${line.id} is missing site ${end.affordance}`);
      if (end.overhang !== undefined) frames.set(end.affordance, frame);
      return frame.translation;
    }
    if (end.part === null) return end.at;
    const frame: IAutoMovieTransform | null | undefined = part(end.part);
    if (frame === undefined)
      throw new RangeError(`Line ${line.id} is missing part ${end.part}`);
    return frame === null
      ? end.at
      : preparePoint({ position: frame.translation, rotation: frame.rotation })(
          end.at,
        );
  }

  function extend(
    end: IAutoMovieCompiledModel.ILineEnd, point: IAutoMovieVector3, direction: IAutoMovieVector3, sign: number,
  ): IAutoMovieVector3 {
    if (end.overhang === undefined) return point;
    if (end.overhang < 0)
      throw new RangeError(`Line ${line.id} needs a nonnegative overhang at ${end.affordance}`);
    const frame: IAutoMovieTransform = frames.get(end.affordance)!;
    const turn: IAutoMovieQuaternion = shortestArcBetween(
      axis(frame, "x"),
      direction,
    );
    frames.set(end.affordance, {
      ...frame,
      rotation: unitRotation(multiply(turn, frame.rotation)),
    });
    if (!end.overhang) return point;
    const tip: IAutoMovieVector3 = addScaled(
      point,
      direction,
      sign * end.overhang,
    );
    if (equals(tip, point))
      throw new RangeError(`Line ${line.id} overhang collapses at ${end.affordance}`);
    return tip;
  }
}
