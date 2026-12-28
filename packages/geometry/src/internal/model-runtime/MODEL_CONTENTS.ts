import type { ContentDemand } from "./ContentDemand";
import type { IModelContents } from "./IModelContents";
import type { IModelRecord } from "./IModelRecord";
import { statedLaws } from "./statedLaws";
import { statedPoseCouplings } from "./statedPoseCouplings";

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
    affordances: record.model.affordances.map(({ id, frame }) => ({ id, frame })),
  }),
  moment: ({ moments }) => ({ moments }),
  restExtent: ({ model }) => ({ parts: model.parts.map((
    { id, geometry, transform }
  ) => ({ id, geometry, transform })) }),
  restLinks: ({ joints, model: { entity } }) => ({
    root: entity && entity.root,
    joints: entity ? joints.map(({ id, parent, rest }) => ({ id, parent, rest })) : [],
  }),
};

function jointMoment(record: IModelRecord): IModelContents["jointMoment"] {
  return { ...drive(record), joints: record.joints, moments: record.moments };
}

function drive(
  { laws, links, model, joints, statedRig }: IModelRecord
): Omit<IModelContents.IDrive, "joints"> {
  const resolvedLaws = laws ?? statedLaws(joints, statedRig ?? null);
  const extras = statedPoseCouplings(
    joints,
    statedRig ?? null,
    new Set(resolvedLaws.map(({ id }) => id)),
  );
  return {
    links,
    partIds: model.parts.map(({ id }) => id),
    laws: resolvedLaws,
    ...(extras.length > 0 && {
      poseCouplings: extras.map(({ id, leader }) => ({ id, leader })),
    }),
  };
}
