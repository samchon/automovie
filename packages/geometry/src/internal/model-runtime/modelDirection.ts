import type {
  IAutoMovieModelDirectionRequest, IAutoMovieModelDirectionSample,
  IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { axis, identity } from "../rigid-transforms/transform";
import { cross, dot, length, normalize, subtract } from "../vectors/vector3";
import type { poseModel } from "./poseModel";
import { restExtent } from "./restExtent";

export function modelDirection(
  posed: ReturnType<ReturnType<typeof poseModel>>, sites: ReadonlySet<string>, input: IAutoMovieModelDirectionRequest,
): IAutoMovieModelDirectionSample {
  const unit: IAutoMovieVector3 = direction(input.from);
  if (!input.to) {
    if (input.around) throw new RangeError("An oriented angle needs a second direction");
    return { type: "direction", unit, angleDegrees: null };
  }
  const to: IAutoMovieVector3 = direction(input.to);
  let angle: number;
  if (input.around) {
    const normal: IAutoMovieVector3 = direction(input.around);
    const a = checked(cross(normal, unit));
    const b = checked(cross(normal, to));
    angle = Math.atan2(dot(normal, cross(a, b)), dot(a, b));
  } else angle = Math.atan2(length(cross(unit, to)), dot(unit, to));
  const degrees: number = angle * (180 / Math.PI);
  return { type: "direction", unit, angleDegrees: degrees < 0 ? (degrees + 360) % 360 : degrees || 0 };

  function direction(value: IAutoMovieModelDirectionRequest.Direction): IAutoMovieVector3 {
    if (typeof value === "string") return axis(identity(), value);
    if ("site" in value) return axis(site(value.site), value.axis);
    return checked(subtract(point(value.to), point(value.from)));
  }

  function point(value: IAutoMovieModelDirectionRequest.IBetween["from"]): IAutoMovieVector3 {
    if ("site" in value) return site(value.site).translation;
    const id: string = "part" in value ? value.part : value.center;
    const part = posed.parts.find((p) => p.id === id);
    if (!part) throw new RangeError(`Unknown posed part ${id}`);
    if ("part" in value) return (part.transform ?? identity()).translation;
    const { min, max } = restExtent([part]);
    return { x: min.x / 2 + max.x / 2, y: min.y / 2 + max.y / 2, z: min.z / 2 + max.z / 2 };
  }

  function site(id: string): IAutoMovieTransform {
    if (!sites.has(id)) throw new RangeError(`Unprepared site ${id}`);
    const found = posed.affordances.find((a) => a.id === id);
    if (!found) throw new RangeError(`Missing site ${id}`);
    return found.frame;
  }

  function checked(value: IAutoMovieVector3): IAutoMovieVector3 {
    const normal = normalize(value);
    if (!(length(normal) > 0)) throw new RangeError("Vanishing direction or axial projection");
    return normal;
  }
}
