import type {
  IAutoMovieCompilerModel, IAutoMovieModelProducts, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { cross, length, subtract } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { modelDrivers } from "./modelDrivers";
import { modelGear } from "./modelGear";
import { restExtent } from "./restExtent";

export function modelProduct(
  record: IModelRecord, demand: IAutoMovieCompilerModel.IProduct[1],
): IAutoMovieModelProducts[keyof IAutoMovieModelProducts] {
  const { model, scene } = record;
  switch (demand.type) {
    case "features": return record.features;
    case "body": return scene.body;
    case "restExtent": return restExtent(model.parts);
    case "scene": return scene;
    case "contacts": return record.contacts;
    case "affordances": return model.affordances;
    case "sites": return model.entity?.sites ?? [];
    case "entity": return model.entity;
    case "properties": return model.properties;
    case "masses": return model.masses;
    case "convexCells": return model.cells;
    case "solids": return record.solids;
    case "fixedParts": return model.parts.filter((part) => !Object.hasOwn(record.links, part.id)).map((part) => part.id);
    case "joints": return record.joints;
    case "drivenParts": return modelDrivers(record);
    case "lines": return model.spans;
    case "beams": return model.stems;
    case "runningGear": return modelGear(record);
    case "friction": {
      const surface = Object.hasOwn(model.surfaces, demand.part) && model.surfaces[demand.part];
      if (!surface) return new ModelIssues().fail("model.friction", "reference", ["part"],
        "The selected part has no stated surface.", demand.part);
      // OpenStax University Physics Volume 1, Table 6.1. Use the named dry condition.
      const source = "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction";
      const pair: string = [surface, demand.against].sort().join("/");
      switch (pair) {
        case "steel/steel": return { static: 0.6, kinetic: 0.3, source };
        case "wood/wood": return { static: 0.5, kinetic: 0.3, source };
        case "concrete/rubber": return { static: 1, kinetic: 0.7, source };
        case "steel/teflon": return { static: 0.04, kinetic: 0.04, source };
        case "ice/steel": return { static: 0.04, kinetic: 0.02, source };
        case "ice/ice": return { static: 0.1, kinetic: 0.03, source };
        default: return new ModelIssues().fail("model.friction", "unsupported", ["friction"],
          `No measured friction for ${surface} against ${demand.against}.`, demand.against);
      }
    }
    case "surface":
      if (Object.hasOwn(model.surfaces, demand.part)) return model.surfaces[demand.part]!;
      throw new RangeError(`No measured surface for ${demand.part}`);
    case "moment": return moment(Object.keys(record.moments), demand.point, demand.direction);
    case "jointMoment":
    case "jointResistance": {
      const joint = record.joints.find((j) => j.id === demand.joint);
      const axis = joint?.axes.find((a) => a.channel === demand.channel);
      if (!joint || axis?.unit !== "deg") throw new RangeError("Select a rotating joint axis");
      const frames: Map<string, IAutoMovieTransform> = new Map();
      for (const j of record.joints)
        frames.set(j.id, j.parent === null ? j.rest : compose(frames.get(j.parent)!, j.rest));
      const frame: IAutoMovieTransform = frames.get(joint.id)!;
      const direction: IAutoMovieVector3 = rotateVector(frame.rotation, axis.direction);
      const inertia: number = moment(modelDrivers(record)[joint.id]!, frame.translation, direction);
      if (demand.type === "jointMoment") return inertia;
      const site = model.affordances.find((a) => a.id === demand.site);
      if (!site || !(demand.force >= 0)) throw new RangeError("Missing pull site or invalid tangential force");
      const radius: number = length(cross(direction, subtract(site.frame.translation, frame.translation)));
      const frictionTorque: number = radius * demand.force;
      if (!(radius > 0 && Number.isFinite(frictionTorque))) throw new RangeError("Invalid pull arm or torque");
      return { inertia, frictionTorque };
    }
    case "dimensions": return model.dimensions;
    case "provenance": return model.provenance;
    case "acoustic": return model.acoustic;
    case "restitution": return model.restitution;
    case "drag": return model.drag;
    case "outcome": return model.contact;
    default: throw new RangeError(`No evidence for ${demand.type} on ${model.id}`);
  }

  function moment(ids: readonly string[], point: IAutoMovieVector3, direction: IAutoMovieVector3): number {
    if (!(Math.abs(length(direction) - 1) <= 8 * Number.EPSILON)) throw new RangeError("Expected a unit axis");
    const rows = ids.filter((id: string): boolean => Object.hasOwn(record.moments, id)).map((id) => record.moments[id]!);
    if (!rows.length) throw new RangeError("No measured mass on this axis");
    const tensor: number[][] = preparePhysicalInertiaTensor(rows)(rows, point);
    const vector: number[] = [direction.x, direction.y, direction.z];
    let value: number = 0;
    for (const [i, row] of tensor.entries())
      for (const [j, element] of row.entries()) value += vector[i]! * element * vector[j]!;
    if (!Number.isFinite(value) || value < 0) throw new RangeError("Invalid projected inertia");
    return value;
  }
}
