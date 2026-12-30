import type { IModelRecord } from "./IModelRecord";
import type { IModelTables } from "./IModelTables";
import { statedLaws } from "./statedLaws";

/**
 * Lay the tables that a provider calculated over the record of its drawing.
 *
 * A drawing without an entity knows no joints, no sites on a link and no mass of a part, so
 * its record alone would pose a model of such a provider as one rigid piece.
 */
export function layModelTables(
  record: IModelRecord,
  tables: IModelTables,
): IModelRecord {
  const { model } = record;
  const joints: IModelRecord["joints"] = tables.joints ?? record.joints;
  const statedRig: IModelRecord["statedRig"] = tables.statedRig ?? record.statedRig;
  const laws: IModelRecord["laws"] =
    tables.joints !== undefined || tables.statedRig !== undefined
      ? statedLaws(joints, statedRig ?? null)
      : record.laws;
  return {
    ...record,
    model: {
      ...model,
      affordances: [...(tables.affordances ?? model.affordances)],
      cells: tables.convexCells ?? model.cells,
      masses: tables.masses ?? model.masses,
      properties: tables.properties === undefined ? model.properties : tables.properties,
      dimensions: tables.dimensions ?? model.dimensions,
      frictions: tables.frictions ?? model.frictions,
      yields: tables.yields ?? model.yields,
      fractures: tables.fractures ?? model.fractures,
      spans: tables.lines ?? model.spans,
      stems: tables.beams ?? model.stems,
      drag: tables.drag ?? model.drag,
      contact: tables.outcome ?? model.contact,
      restitution: tables.restitution ?? model.restitution,
    },
    features: tables.features ?? record.features,
    solids: tables.solids ?? record.solids,
    ...(tables.forms && { forms: tables.forms }),
    joints,
    ...(laws !== undefined && { laws }),
    links: tables.joints
      ? Object.fromEntries(joints.flatMap(({ id, parts }) => parts.map((part) => [part, id])))
      : record.links,
    sites: tables.sites ?? record.sites,
    contacts: tables.contacts ?? record.contacts,
    moments: tables.moments ?? record.moments,
    unweighed: tables.unweighed ?? record.unweighed,
    ...(tables.substances && { substances: tables.substances }),
    ...(statedRig && { statedRig }),
  };
}
