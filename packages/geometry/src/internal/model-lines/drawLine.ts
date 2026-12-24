import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import { equals } from "../vectors/vector3";
import type { IResolvedLine } from "./IResolvedLine";
import { lineMesh } from "./lineMesh";
import { lineSection } from "./lineSection";

// MuJoCo da8449a12f4c src/engine/engine_vis_visualize.c:273-311,
// test/engine/engine_vis_visualize_test.cc:282-348. Our cylinder uses
// local Y and full height. Its mass stays with the rest assembly.
export function drawLine(
  part: IAutoMovieModelPart, line: IAutoMovieCompiledModel.ILine, resolved: IResolvedLine,
  turn: (direction: IAutoMovieVector3) => IAutoMovieQuaternion,
): IAutoMovieModelPart {
  if (resolved.points.length > 2) return {
    ...part,
    geometry: { type: "mesh", mesh: lineMesh(resolved.points, lineSection(line, resolved.across)) },
    transform: identity(),
  };
  const { from, to, length: height } = resolved.span;
  const center: IAutoMovieVector3 = {
    x: midpoint(from.x, to.x),
    y: midpoint(from.y, to.y),
    z: midpoint(from.z, to.z),
  };
  // Own midpoint calculation can overflow binary64 on extreme endpoints.
  if (
    equals(center, from) ||
    equals(center, to) ||
    Math.abs(center.x) === Infinity ||
    Math.abs(center.y) === Infinity ||
    Math.abs(center.z) === Infinity
  )
    throw new RangeError(`Line ${line.id} has no representable midpoint`);
  const { section } = line;
  if (section) return {
    ...part,
    geometry: { type: "primitive", shape: { type: "box", width: section.width, height, depth: section.thickness } },
    transform: facing(center, resolved.direction, resolved.across!),
  };
  return {
    ...part,
    geometry: {
      type: "primitive",
      shape: { type: "cylinder", radius: line.radius!, height },
    },
    transform: of(center, turn(resolved.direction)),
  };
}
