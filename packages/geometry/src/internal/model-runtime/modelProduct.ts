import type {
  AutoMovieModelMaterial, IAutoMovieCompilerModel, IAutoMovieModelProducts, IAutoMovieModelSubstance,
  IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { prepareEntity } from "../entity-preparation/prepareEntity";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { materialId } from "../physical-material/materialId";
import { physicalMaterial } from "../physical-material/physicalMaterial";
import { cross, length, subtract } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { modelDrivers } from "./modelDrivers";
import { modelFriction } from "./modelFriction";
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
    case "sites": return record.sites;
    case "entity": return model.entity;
    case "restLinks": return model.entity ? prepareEntity(model.entity).pose({
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      links: {}, travels: {},
    }).links : null;
    case "statedRig": return record.statedRig ?? null;
    case "properties": return model.properties;
    case "masses": return model.masses;
    case "moments": return record.moments;
    case "convexCells": return model.cells;
    case "solids": return record.solids;
    case "fixedParts": {
      const lines = new Set(model.spans.map((line) => line.id));
      return model.parts.filter((part) => !lines.has(part.id) && !Object.hasOwn(record.links, part.id)).map((part) => part.id);
    }
    case "joints": return record.joints;
    case "drivenParts": return modelDrivers(record);
    case "lines": return model.spans;
    case "beams": return model.stems;
    case "runningGear": return modelGear(record);
    case "friction": {
      const against: string = materialId(demand.against);
      const own = demand.part !== null && Object.hasOwn(model.frictions, demand.part)
        ? model.frictions[demand.part]!.find((pair) => pair.against === against) : undefined;
      if (own) return { static: own.static, kinetic: own.kinetic, source: own.source };
      const surface = demand.part === null ? record.rests
        : Object.hasOwn(model.surfaces, demand.part) && surfaceOf(demand.part);
      if (!surface) return new ModelIssues().fail("model.friction", "reference", ["part"],
        demand.part === null ? "No resting material was declared." : "The selected part has no stated surface.", demand.part);
      return modelFriction(surface, demand.against) ?? new ModelIssues().fail("model.friction", "unsupported", ["against"],
        `No measured friction for ${materialId(surface)} against ${against}.`, against);
    }
    case "surface":
      if (Object.hasOwn(model.surfaces, demand.part)) return surfaceOf(demand.part);
      throw new RangeError(`No measured surface for ${demand.part}`);
    case "substances": {
      // A supplied model names materials on its solids alone, and only a common name has a record.
      const solid: readonly string[] = Object.values(record.solids).flatMap((shapes) => shapes.map((shape) => shape.material))
        .filter((id) => Object.hasOwn(COMMON_MATERIALS, id));
      return Object.fromEntries([...new Set([...Object.values(model.surfaces), ...solid])].map((id) => [id, substanceOf(id)]));
    }
    case "frictions": return model.frictions;
    case "yields": return model.yields;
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
      if (!site || demand.force < 0) throw new RangeError("Missing pull site or invalid tangential force");
      const radius: number = length(cross(direction, subtract(site.frame.translation, frame.translation)));
      const frictionTorque: number = radius * demand.force;
      // Multiplying moment arm by tangential force can overflow to Infinity.
      if (radius <= 0 || Math.abs(frictionTorque) === Infinity) throw new RangeError("Invalid pull arm or torque");
      return { inertia, frictionTorque };
    }
    case "dimensions": return model.dimensions;
    case "provenance": return model.provenance;
    case "acoustic": return model.acoustic;
    case "restitution": return model.restitution;
    case "drag": return model.drag;
    case "outcome": return model.contact;
    case "anthropometry":
    case "tailorMeasurements":
    case "bodySections":
    case "appearance":
    case "bodyMeasure":
    case "control":
    case "cut":
    case "dressed":
    case "fit":
    case "garmentMeasurements":
    case "humanSegments":
    case "humanoid":
    case "humanoidSite":
    case "jointTable":
    case "kinematics":
    case "layers":
    case "measure":
    case "polygon":
    case "polygonBind":
    case "polygonModules":
    case "profile":
    case "rig":
    case "section":
    case "skeleton":
    case "skin":
    case "skinPreparation":
    case "wearer":
    case "wearerSkin": throw new RangeError(`No evidence for ${demand.type} on ${model.id}`);
  }

  // A material the model states itself reads as its record, a common one by name.
  function surfaceOf(part: string): AutoMovieModelMaterial {
    const id: string = model.surfaces[part]!;
    return model.substances && Object.hasOwn(model.substances, id) ? model.substances[id]! : id;
  }

  function substanceOf(id: string): IAutoMovieModelSubstance {
    return model.substances && Object.hasOwn(model.substances, id) ? model.substances[id]! : physicalMaterial(id);
  }

  function moment(ids: readonly string[], point: IAutoMovieVector3, direction: IAutoMovieVector3): number {
    if (Math.abs(length(direction) - 1) > 8 * Number.EPSILON) throw new RangeError("Expected a unit axis");
    const rows = ids.filter((id: string): boolean => Object.hasOwn(record.moments, id)).map((id) => record.moments[id]!);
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
