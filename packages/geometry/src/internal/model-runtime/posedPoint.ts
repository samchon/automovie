import type {
  IAutoMovieModelDirectionRequest,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";
import { add, scale } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";
import type { poseModel } from "./poseModel";
import { posedParts } from "./posedParts";
import { restExtent } from "./restExtent";
import { siteFrame } from "./siteFrame";

/**
 * Read one place of the posed model.
 *
 * @param tell Hears of each part that is missing, and the place is that of the others.
 *   Without it the first one throws.
 */
export function posedPoint(
  record: IModelRecord, posed: ReturnType<ReturnType<typeof poseModel>>, sites: ReadonlySet<string>,
  value: IAutoMovieModelDirectionRequest.Point, tell?: (
    reason: string,
    id: string,
  ) => void,
): IAutoMovieVector3 {
  if ("at" in value) return { x: 0, y: 0, z: 0, ...value.at };
  if ("site" in value) {
    if (!sites.has(value.site))
      throw new RangeError(`Unprepared site ${value.site}`);
    const index: number = posed.pointIndex?.site(value.site) ??
      record.model.affordances.findIndex((a) => a.id === value.site);
    const site = index >= 0
      ? (posed.site ? posed.site(index) : posed.affordances[index])
      : posed.affordances.find((a) => a.id === value.site);
    if (!site)
      throw new RangeError(`Unprepared site ${value.site}`);
    return siteFrame(site, value).translation;
  }
  if ("part" in value) {
    const index: number = posed.pointIndex?.part(value.part) ??
      record.model.parts.findIndex((p) => p.id === value.part);
    const part = index >= 0
      ? (posed.part ? posed.part(index) : posed.parts[index])
      : posed.parts.find((p) => p.id === value.part);
    if (!part) throw new RangeError(`Unknown part ${value.part}`);
    return (part.transform ?? identity()).translation;
  }
  if ("centreOfMass" in value) {
    const properties = record.model.properties;
    if (!properties) throw new RangeError("No mass properties");
    if (!record.joints.length) return properties.centerOfMass;
    let first: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let mass: number = 0;
    let count: number = 0;
    for (const [i, part] of posed.parts.entries()) {
      if (!Object.hasOwn(record.moments, part.id)) continue;
      const row = record.moments[part.id]!;
      const delta: IAutoMovieTransform = compose(
        part.transform ?? identity(),
        posed.pointIndex?.inverse(i) ?? invertFrame(record.model.parts[i]!.transform ?? identity()),
      );
      const at = preparePoint({
        position: delta.translation,
        rotation: delta.rotation,
      });
      first = add(first, scale(at(row.centerOfMass), row.mass));
      mass += row.mass;
      ++count;
    }
    const massTol: number =
      (count + 2) * 4 * Number.EPSILON * Math.max(mass, properties.mass);
    if (mass <= 0 || Math.abs(mass - properties.mass) > massTol)
      throw new RangeError("Incomplete posed mass table");
    return scale(first, 1 / mass);
  }
  const ids = "parts" in value ? value.parts : [value.center];
  const align = "parts" in value ? value.align : undefined;
  const { min, max } = restExtent(posedParts(record, posed, ids, tell));
  const point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const key of ["x", "y", "z"] as const)
    point[key] =
      align?.[key] === "min" ? min[key] : align?.[key] === "max" ? max[key] : min[key] / 2 + max[key] / 2;
  return point;
}
