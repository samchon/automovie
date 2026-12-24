import type { IAutoMovieModelProducts, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { prepareEntity } from "../entity-preparation/prepareEntity";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { cross, length, subtract } from "../vectors/vector3";
import type { ContentDemand } from "./ContentDemand";
import type { IModelContent } from "./IModelContent";
import { modelDrivers } from "./modelDrivers";
import { modelGear } from "./modelGear";
import { restExtent } from "./restExtent";

/** Compute a product that reads no id, name or look of the model. */
export function contentProduct(
  content: IModelContent, demand: ContentDemand,
): IAutoMovieModelProducts[ContentDemand["type"]] {
  const { model } = content;
  switch (demand.type) {
    case "restExtent": return restExtent(model.parts);
    case "restLinks": return model.entity ? prepareEntity(model.entity).pose({
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      links: {}, travels: {},
    }).links : null;
    case "drivenParts": return modelDrivers(content);
    case "runningGear": return modelGear(content);
    case "moment": return moment(Object.keys(content.moments), demand.point, demand.direction);
    case "jointMoment":
    case "jointResistance": {
      const joint = content.joints.find((j) => j.id === demand.joint);
      const axis = joint?.axes.find((a) => a.channel === demand.channel);
      if (!joint || axis?.unit !== "deg") throw new RangeError("Select a rotating joint axis");
      const frames: Map<string, IAutoMovieTransform> = new Map();
      for (const j of content.joints)
        frames.set(j.id, j.parent === null ? j.rest : compose(frames.get(j.parent)!, j.rest));
      const frame: IAutoMovieTransform = frames.get(joint.id)!;
      const direction: IAutoMovieVector3 = rotateVector(frame.rotation, axis.direction);
      const inertia: number = moment(modelDrivers(content)[joint.id]!, frame.translation, direction);
      if (demand.type === "jointMoment") return inertia;
      const site = model.affordances.find((a) => a.id === demand.site);
      if (!site || demand.force < 0) throw new RangeError("Missing pull site or invalid tangential force");
      const radius: number = length(cross(direction, subtract(site.frame.translation, frame.translation)));
      const frictionTorque: number = radius * demand.force;
      // Multiplying moment arm by tangential force can overflow to Infinity.
      if (radius <= 0 || Math.abs(frictionTorque) === Infinity) throw new RangeError("Invalid pull arm or torque");
      return { inertia, frictionTorque };
    }
  }

  function moment(ids: readonly string[], point: IAutoMovieVector3, direction: IAutoMovieVector3): number {
    if (Math.abs(length(direction) - 1) > 8 * Number.EPSILON) throw new RangeError("Expected a unit axis");
    const rows = ids.filter((id: string): boolean => Object.hasOwn(content.moments, id)).map((id) => content.moments[id]!);
    if (!rows.length) throw new RangeError("No measured mass on this axis");
    const tensor: number[][] = preparePhysicalInertiaTensor(rows)(rows, point);
    const vector: number[] = [direction.x, direction.y, direction.z];
    let value: number = 0;
    for (const [i, row] of tensor.entries())
      for (const [j, element] of row.entries()) value += vector[i]! * element * vector[j]!;
    // Projected inertia quadratic form can overflow to Infinity.
    if (Math.abs(value) === Infinity || value < 0) throw new RangeError("Invalid projected inertia");
    return value;
  }
}
