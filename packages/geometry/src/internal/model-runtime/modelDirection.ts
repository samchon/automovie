import type {
  IAutoMovieModelDirectionRequest,
  IAutoMovieModelDirectionSample,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { axis, identity } from "../rigid-transforms/transform";
import { cross, dot, length, normalize, subtract } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import type { poseModel } from "./poseModel";
import { posedPoint } from "./posedPoint";

/** Read a direction of the posed model, and its angle to a second one. `tell` is that of `posedPoint`. */
export function modelDirection(
  record: IModelRecord,
  posed: ReturnType<ReturnType<typeof poseModel>>, sites: ReadonlySet<string>, input: IAutoMovieModelDirectionRequest,
  tell?: (reason: string, id: string) => void,
): IAutoMovieModelDirectionSample {
  const unit: IAutoMovieVector3 = direction(input.from);
  if (!input.to) {
    if (input.around)
      throw new RangeError("An oriented angle needs a second direction");
    return { type: "direction", unit, angleDegrees: null };
  }
  const to: IAutoMovieVector3 = direction(input.to);
  let angle: number;
  if (input.around) {
    const normal: IAutoMovieVector3 = direction(input.around);
    const a = checked(cross(normal, unit));
    const b = checked(cross(normal, to));
    angle = atan2Binary64(dot(normal, cross(a, b)), dot(a, b));
  } else angle = atan2Binary64(length(cross(unit, to)), dot(unit, to));
  const degrees: number = angle * (180 / Math.PI);
  return {
    type: "direction",
    unit,
    angleDegrees: degrees < 0 ? (degrees + 360) % 360 : degrees || 0,
  };

  function direction(
    value: IAutoMovieModelDirectionRequest.Direction,
  ): IAutoMovieVector3 {
    if (typeof value === "string") return axis(identity(), value);
    if ("site" in value) return axis(site(value.site), value.axis);
    return checked(
      subtract(
        posedPoint(record, posed, sites, value.to, tell),
        posedPoint(record, posed, sites, value.from, tell),
      ),
    );
  }

  function site(id: string): IAutoMovieTransform {
    if (!sites.has(id)) throw new RangeError(`Unprepared site ${id}`);
    const index: number = record.model.affordances.findIndex((a) => a.id === id);
    const found = index >= 0
      ? (posed.site ? posed.site(index) : posed.affordances[index])
      : posed.affordances.find((a) => a.id === id);
    if (!found) throw new RangeError(`Missing site ${id}`);
    return found.frame;
  }

  function checked(value: IAutoMovieVector3): IAutoMovieVector3 {
    const normal = normalize(value);
    if (!(length(normal) >
      0))
      throw new RangeError("Vanishing direction or axial projection");
    return normal;
  }
}
