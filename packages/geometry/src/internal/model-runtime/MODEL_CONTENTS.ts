import type { ContentDemand } from "./ContentDemand";
import type { IModelContents } from "./IModelContents";
import type { IModelRecord } from "./IModelRecord";

/** Take from a record what each computed product reads. */
export const MODEL_CONTENTS: {
  readonly [Type in ContentDemand["type"]]: (
    record: IModelRecord
  ) => IModelContents[Type];
} = {
  drivenParts: (record) => ({ ...drive(record), joints: record.joints.map((
    { id, parent }
  ) => ({ id, parent })) }),
  jointMoment,
  jointResistance: (record) => ({
    ...jointMoment(record),
    affordances: record.model.affordances.map(({ id, follows, frame }) => ({ id, frame, ...(follows && { follows }) })),
  }),
  moment: ({ moments }) => ({ moments }),
  restExtent: ({ model }) => ({ parts: model.parts.map((
    { id, geometry, transform }
  ) => ({ id, geometry, transform })) }),
  // An entity and its rig carry the id of the model, and no product reads it.
  restLinks: ({ model: { entity } }) => ({ entity: entity && { ...entity, id: "", rig: { ...entity.rig, id: "" } } }),
  runningGear: (
    { joints, runningGear, vehicle, model: { affordances, dimensions, provenance } }
  ) => ({
    joints: joints.map(({ id }) => ({ id })), affordances, dimensions, units: provenance.units,
    ...(runningGear && { runningGear }), ...(vehicle && { vehicle }),
  }),
};

function jointMoment(record: IModelRecord): IModelContents["jointMoment"] {
  return { ...drive(record), joints: record.joints, moments: record.moments };
}

function drive(
  { links, model }: IModelRecord
): Omit<IModelContents.IDrive, "joints"> {
  return {
    links,
    partIds: model.parts.map(({ id }) => id),
    affordances: model.affordances.map(({ id, follows }) => ({
      id,
      ...(follows && { follows }),
    })),
  };
}
