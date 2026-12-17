import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeArticulation } from "../../core/AutoMovieArchetypeArticulation";
import { AutoMovieArchetypeSite } from "../../core/AutoMovieArchetypeSite";
import type { AutoMovieArchetypeTable as Table } from "../../furniture/AutoMovieArchetypeTable";
import type { ArchetypePartMassReader } from "../model-assembly/ArchetypePartMassReader";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSnapshot } from "./ITableSnapshot";
import type { ITableTopFace } from "./ITableTopFace";
import { TABLE_AFFORDANCES } from "./TABLE_AFFORDANCES";
import { TABLE_NAMES } from "./TABLE_NAMES";
import { buildTableArchetype } from "./buildTableArchetype";
import { readTableMass } from "./readTableMass";
import { selectTableTopFace } from "./selectTableTopFace";
import { tableAffordance } from "./tableAffordance";
import { tableSolidSources } from "./tableSolidSources";

/** Evaluate a typed request after the selected catalogue and bands succeeded. */
export function readTableOutput<K extends keyof Table.IOutputs>(
  candidate: ITableSnapshot,
  fields: { id?: string },
  request: Table.IRequest<K>,
  partMass?: ArchetypePartMassReader,
): AutoMovieArchetype.IAdmission<Table.IOutputs[K]> {
  const table: ITableDraw = candidate.table;
  function missing(site: string) {
    return refuseArchetypeOperation({
      kind: "affordance",
      archetype: "table",
      axis: "affordance",
      value: site,
      feasible: { kind: "alternatives", values: [...TABLE_AFFORDANCES] },
      reason: `${TABLE_NAMES[table.kind]} has no affordance "${site}"`,
      fix: "name one of the affordances this archetype declares",
    });
  }
  const type: K = request?.type;
  let top: ITableTopFace | undefined = candidate.top;
  function selectedMass(part: string): AutoMovieArchetype.IAdmission<number> {
    return readTableMass(candidate, top!).part(part);
  }
  const handlers: {
    [P in keyof Table.IOutputs]: (input: Table.IRequest<P>) =>
      AutoMovieArchetype.IAdmission<Table.IOutputs[P]>;
  } = {
    model: () => ({
      success: true,
      value: buildTableArchetype(
        table,
        top!,
        fields.id,
        readTableMass(candidate, top!),
      ),
    }),
    totalMass: () => ({ success: true, value: table.mass }),
    projection: ({ state }) => {
      const travels = AutoMovieArchetypeArticulation.travels(state);
      const affordances = TABLE_AFFORDANCES.map((site) =>
        tableAffordance(top!, site),
      );
      return AutoMovieArchetypeArticulation.preparePose("table", { parts: [], affordances }).project(
        travels,
      );
    },
    properties: () => ({
      success: true,
      value: readTableMass(candidate, top!).properties(),
    }),
    centerOfMass: () => ({
      success: true,
      value: readTableMass(candidate, top!).centre(),
    }),
    partMass: ({ part }) =>
      partMass === undefined || candidate.binding?.slots.has("resolved")
        ? selectedMass(part)
        : partMass(part, selectedMass),
    affordance: ({ id: site }) =>
      TABLE_AFFORDANCES.includes(site)
        ? { success: true, value: tableAffordance(top!, site) }
        : missing(site),
    site: ({ id: site, u, v }) =>
      TABLE_AFFORDANCES.includes(site)
        ? AutoMovieArchetypeSite.at("table", tableAffordance(top!, site), u, v)
        : missing(site),
  };
  if (typeof type !== "string" || !Object.hasOwn(handlers, type))
    return refuseArchetypeVariant("table", "request.type", type, handlers);
  if (type !== "totalMass" && top === undefined) {
    const selected: ReturnType<typeof selectTableTopFace> =
      selectTableTopFace(table, tableSolidSources(table.kind));
    if (!selected.success) return selected;
    top = selected.value;
    candidate.top = top;
  }
  return handlers[type](request);
}
