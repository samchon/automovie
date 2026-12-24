import type {
  IAutoMovieCompiledModel,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  scale,
  subtract,
} from "../vectors/vector3";
import { normalizationScale } from "../vectors/vector3/normalizationScale";
import type { IResolvedLine } from "./IResolvedLine";

// MuJoCo da8449a12f4c src/engine/engine_core_smooth.c:789-854 (unwrapped
// site pair), test/engine/engine_core_smooth_test.cc:217-267,341-369.
// Both grips face from first to last. Their tails extend in opposite directions.
export function measureLine(
  line: IAutoMovieCompiledModel.ILine,
  part: (id: string) => IAutoMovieTransform | null | undefined,
  site: (id: string) => IAutoMovieTransform | undefined,
): IResolvedLine {
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const a: IAutoMovieVector3 = anchor(line.from);
  const b: IAutoMovieVector3 = anchor(line.to);
  const delta: IAutoMovieVector3 = subtract(b, a);
  const gap: number = length(delta);
  // Own anchor separation norm can overflow binary64.
  if (gap <= 0 || gap === Infinity)
    throw new RangeError(`Line ${line.id} needs distinct anchors at a representable distance`);
  const direction: IAutoMovieVector3 = normalizationScale(delta)
    ? normalize(delta)
    : scale(delta, 1 / gap);
  const across: IAutoMovieVector3 | null = line.section &&
    carried(line.from, line.section.across);
  // Two unit directions in one line keep a cross product of their rounding alone.
  if (across && length(cross(direction, across)) < 1e-9)
    throw new RangeError(`The width of line ${line.id} lies along the line`);
  const from: IAutoMovieVector3 = extend(line.from, a, -1);
  const to: IAutoMovieVector3 = extend(line.to, b, 1);
  const metres: number = from === a && to === b ? gap : distance(from, to);
  // Own overhang span distance can overflow binary64.
  if (metres <= 0 || metres === Infinity)
    throw new RangeError(`Line ${line.id} overhang exceeds the representable span`);
  const slack: boolean = line.length !== null && metres < line.length;
  return {
    span: { from, to, length: metres, slack },
    direction,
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
    end: IAutoMovieCompiledModel.ILineEnd, point: IAutoMovieVector3, sign: number,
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
