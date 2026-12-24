import type { IModelContent } from "./IModelContent";
import type { IModelRecord } from "./IModelRecord";

/** Take from a record what its computed products read, with every name of the model itself left out. */
export function modelContent(
  { joints, links, moments, runningGear, vehicle, model }: IModelRecord,
): IModelContent {
  const { parts, affordances, dimensions, provenance, entity } = model;
  return {
    joints, links, moments, ...(runningGear && { runningGear }), ...(vehicle && { vehicle }),
    model: {
      parts: parts.map(({ id, geometry, transform }) => ({ id, geometry, transform })),
      affordances, dimensions, provenance: { units: provenance.units },
      // An entity and its rig carry the id of the model, and no product reads it.
      entity: entity && { ...entity, id: "", rig: { ...entity.rig, id: "" } },
    },
  };
}
