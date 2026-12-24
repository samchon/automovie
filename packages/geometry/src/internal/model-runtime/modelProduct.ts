import type {
  AutoMovieModelMaterial, IAutoMovieCompilerModel, IAutoMovieModelProducts, IAutoMovieModelSubstance,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { COMMON_MATERIALS } from "../physical-material/COMMON_MATERIALS";
import { materialId } from "../physical-material/materialId";
import { physicalMaterial } from "../physical-material/physicalMaterial";
import type { IContentAsk } from "./IContentAsk";
import type { IModelRecord } from "./IModelRecord";
import { MODEL_CONTENTS } from "./MODEL_CONTENTS";
import { ModelIssues } from "./ModelIssues";
import { assumedFriction } from "./assumedFriction";
import { contentProduct } from "./contentProduct";
import { modelFriction } from "./modelFriction";

export function modelProduct(
  record: IModelRecord, demand: IAutoMovieCompilerModel.IProduct[1], issues: ModelIssues = new ModelIssues(),
): IAutoMovieModelProducts[keyof IAutoMovieModelProducts] {
  const { model, scene } = record;
  switch (demand.type) {
    case "features": return record.features;
    case "body": return scene.body;
    case "scene": return scene;
    case "contacts": return record.contacts;
    case "affordances": return model.affordances;
    case "sites": return record.sites;
    case "entity": return model.entity;
    case "statedRig": return record.statedRig ?? null;
    case "properties": return model.properties;
    case "masses": return model.masses;
    case "moments": return record.moments;
    case "unweighed": return record.unweighed;
    case "convexCells": return model.cells;
    case "solids": return record.solids;
    case "fixedParts": {
      const lines = new Set(model.spans.map((line) => line.id));
      return model.parts.filter((part) => !lines.has(part.id) && !Object.hasOwn(record.links, part.id)).map((part) => part.id);
    }
    case "joints": return record.joints;
    case "lines": return model.spans;
    case "beams": return model.stems;
    case "friction": {
      const against: string = materialId(demand.against);
      const own = demand.part !== null && Object.hasOwn(model.frictions, demand.part)
        ? model.frictions[demand.part]!.find((pair) => pair.against === against) : undefined;
      if (own) return { static: own.static, kinetic: own.kinetic, source: own.source };
      const surface = demand.part === null ? record.rests
        : Object.hasOwn(model.surfaces, demand.part) && surfaceOf(demand.part);
      if (!surface) return issues.fail("model.friction", "reference", ["part"],
        demand.part === null ? "No resting material was declared." : "The selected part has no stated surface.", demand.part);
      const measured = modelFriction(surface, demand.against);
      if (measured) return measured;
      const reason: string = `No measured friction for ${materialId(surface)} against ${against}.`;
      const assumed = assumedFriction(surface, demand.against);
      if (!assumed) return issues.fail("model.friction", "unsupported", ["against"], reason, against);
      issues.warnings.push(familyFinding("model.friction", "missing", ["against"], against,
        `${reason} ${assumed.source}.`, "State the measured pair on one of the two materials."));
      return assumed;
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
    case "drivenParts":
    case "jointMoment":
    case "jointResistance":
    case "moment":
    case "restExtent":
    case "restLinks":
    case "runningGear":
      // The table of contents pairs each type with what it reads.
      return contentProduct({ type: demand.type, content: MODEL_CONTENTS[demand.type](record), demand } as IContentAsk);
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
}
