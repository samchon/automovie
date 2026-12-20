import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import type { ArchetypePoint } from "../ArchetypePoint";
import { spanArchetypeParts } from "./spanArchetypeParts";

/** Find a named point on the model at its joint values. */
export function readArchetypePoint(
  model: AutoMovieArchetype,
  point: ArchetypePoint,
): IAutoMovieVector3 {
  if ("at" in point) return AutoMovieGeometryVector3.create(point.at.x, point.at.y, point.at.z);
  if ("centreOfMass" in point) return model.properties.centerOfMass;
  if ("site" in point) {
    const frame: IAutoMovieTransform =
      point.u === undefined && point.v === undefined
        ? model.affordance(point.site).frame
        : model.site(point.site, point.u, point.v);
    return AutoMovieGeometryVector3.add(
      frame.translation,
      AutoMovieGeometryQuaternion.rotateVector(
        frame.rotation,
        AutoMovieGeometryVector3.create(
          point.offset?.x,
          point.offset?.y,
          point.offset?.z,
        ),
      ),
    );
  }
  const { parts, align }: ArchetypePoint.IBounds = point;
  function place(axis: "x" | "y" | "z"): number {
    const [low, high]: readonly [number, number] = spanArchetypeParts(
      model,
      parts,
      { ...AutoMovieGeometryVector3.create(), [axis]: 1 },
    );
    const side: "min" | "center" | "max" = align?.[axis] ?? "center";
    return side === "min" ? low : side === "max" ? high : (low + high) / 2;
  }
  return AutoMovieGeometryVector3.create(place("x"), place("y"), place("z"));
}
