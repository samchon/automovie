import type { AutoMovieArchetypeTable as Table } from "../../furniture/AutoMovieArchetypeTable";
import { prepareArchetypeReader } from "../model-assembly/prepareArchetypeReader";
import type { ITableDraw } from "./ITableDraw";
import type { ITableSnapshot } from "./ITableSnapshot";
import { prepareTableSnapshot } from "./prepareTableSnapshot";
import { readTableOutput } from "./readTableOutput";

/** Capture table edits and reuse only admitted facts whose source fields agree. */
export function prepareTableArchetype(): Table.IReader {
  return prepareArchetypeReader<
    Table.IParams,
    ITableDraw["fields"] & { id?: string },
    ITableSnapshot,
    Table.Affordance,
    Table.Dimension
  >(
    ({ kind, size, height, length, depth, mass, id }) => ({
      kind,
      size,
      height,
      length,
      depth,
      mass,
      id,
    }),
    prepareTableSnapshot,
    readTableOutput,
  );
}
