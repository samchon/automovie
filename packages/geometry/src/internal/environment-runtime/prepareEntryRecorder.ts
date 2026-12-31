import type { IAutoMovieEnvironment } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import type { IEntryRecord } from "./IEntryRecord";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentState } from "./IEnvironmentState";
import { includeSpacePaths } from "./includeSpacePaths";

/**
 * Tell apart what each entry of a layout appends to its shared lists, and append it again.
 *
 * Rows belong to the entry that is at work when they are appended. The caller hands them over
 * with `take` whenever another entry goes on, so an entry drafted within another one keeps
 * its own.
 */
export function prepareEntryRecorder({ state, placements, spaces, couplings, tables }: {
  readonly state: IEnvironmentState;
  readonly placements: IAutoMovieEnvironment.IPlacement[];
  readonly spaces: IAutoMovieEnvironment.ISpace[];
  readonly couplings: IEnvironmentBuilder["couplings"];
  readonly tables: IEntryRecord.ITables;
}): prepareEntryRecorder.IRecorder {
  type Rows = IEntryRecord.IRows;
  const lists: Rows = {
    collisions: state.collisions,
    patches: state.patches,
    links: state.links,
    drawings: state.drawings,
    placements,
    spaces,
    grounds: state.grounds,
    terrain: state.terrain,
    instances: state.instances,
    props: state.props,
    portals: state.portals,
    layers: state.layers,
    rooms: state.rooms,
    regions: state.regions ?? [],
    waters: state.waters ?? [],
    mounts: state.mounts,
    leaves: state.sweeps.leaves,
    obstacles: state.sweeps.obstacles,
    joints: state.mechanism.joints,
    laws: state.mechanism.laws,
    slides: state.mechanism.slides,
    ways: state.mechanism.ways,
    couplings,
  };
  const names = Object.keys(lists) as (keyof Rows)[];
  const marks: Map<keyof Rows, number> = new Map();
  const planted: IEntryRecord.IPhase["prototypes"] = new Map();
  let surveyed: number = 0;
  return { phase, take, close, append, drawn, redo };

  function phase(): IEntryRecord.IPhase {
    return {
      settled: true,
      readings: [],
      trace: [],
      anchors: [],
      tables: { landings: new Map(), rooms: new Map(), footprints: new Map() },
      rows: {
        collisions: [], patches: [], links: [], drawings: [], placements: [], spaces: [], grounds: [],
        terrain: [], instances: [], props: [], portals: [], layers: [], rooms: [], regions: [], waters: [],
        mounts: [], leaves: [], obstacles: [], joints: [], laws: [], slides: [], ways: [], couplings: [],
      },
      prototypes: new Map(),
      finishes: [],
      built: [],
      things: new Map(),
      actuators: new Map(),
      bodies: new Map(),
      definitions: new Map(),
      extents: new Map(),
    };
  }

  function take(notes: IEntryRecord.IPhase | undefined): boolean {
    let found: boolean = false;
    for (const name of names) {
      const list: readonly unknown[] = lists[name];
      const from: number = marks.get(name) ?? 0;
      if (list.length === from) continue;
      found = true;
      marks.set(name, list.length);
      if (!notes) continue;
      const own: unknown[] = notes.rows[name];
      for (let i: number = from; i < list.length; ++i) own.push(list[i]);
    }
    return found;
  }

  function drawn(notes: IEntryRecord.IPhase): number {
    return notes.rows.drawings.length + lists.drawings.length - (marks.get("drawings") ?? 0);
  }

  function close(id: string, notes: IEntryRecord.IPhase): void {
    take(notes);
    const { rows, prototypes, finishes, extents } = notes;
    if (state.buildingFinish?.size)
      for (const { model } of rows.drawings)
        for (const material of model.materials)
          if (state.buildingFinish.has(material.id)) finishes.push(material.id);
    for (const row of rows.placements) {
      const extent = state.extents?.get(row.id);
      if (extent) extents.set(row.id, extent);
    }
    // The list names a model at the first entry that plants it. This one may
    // stand without that entry later.
    if (rows.instances.length) {
      survey();
      for (const row of rows.instances)
        for (const { model } of row.prototypes) {
          const known = planted.get(model.key);
          if (known) prototypes.set(known.key, known);
        }
    }
    // Host openings still write under the names of the entry, so keep the paths apart.
    notes.fixtures = branchOf(state.fixtures, id);
    notes.hosts = branchOf(state.hosts, id);
    notes.tracks = branchOf(state.tracks, id);
  }

  function append(id: string, notes: IEntryRecord.IPhase, retained: Set<unknown>): void {
    for (const name of names) {
      if (name === "regions") continue;
      const list: unknown[] = lists[name];
      for (const row of notes.rows[name]) list.push(row);
    }
    for (const row of notes.rows.regions)
      lists.regions.push({ ...row, declarationIndex: lists.regions.length });
    for (const name of ["collisions", "patches", "links", "drawings"] as const)
      for (const row of notes.rows[name]) retained.add(row);
    for (const [key, value] of notes.tables.landings) tables.landings.set(key, value);
    for (const [key, value] of notes.tables.rooms) tables.rooms.set(key, value);
    for (const [key, value] of notes.tables.footprints) tables.footprints.set(key, value);
    for (const [key, value] of notes.extents) state.extents?.set(key, value);
    for (const key of notes.finishes) (state.buildingFinish ??= new Map()).set(key, true);
    if (notes.prototypes.size && state.instanceModels) {
      survey();
      for (const [key, row] of notes.prototypes)
        if (!planted.has(key)) state.instanceModels.push(row);
    }
    const { fixtures, hosts, tracks } = notes;
    if (fixtures) state.fixtures.next.set(id, copyOf(fixtures));
    if (hosts) state.hosts.next.set(id, copyOf(hosts));
    if (tracks) state.tracks.next.set(id, copyOf(tracks));
    take(undefined);
  }

  function redo(operation: () => void): void {
    take(undefined);
    operation();
    for (const name of names) {
      const list: unknown[] = lists[name];
      list.length = marks.get(name) ?? 0;
    }
  }

  function survey(): void {
    const rows = state.instanceModels ?? [];
    for (; surveyed < rows.length; ++surveyed) planted.set(rows[surveyed]!.key, rows[surveyed]!);
  }
}

export namespace prepareEntryRecorder {
  export interface IRecorder {
    /** Notes of an entry that has given nothing yet. */
    readonly phase: () => IEntryRecord.IPhase;

    /** Hand the rows since the last call to `notes`, and answer whether there were any. */
    readonly take: (notes: IEntryRecord.IPhase | undefined) => boolean;

    /** How many drawings the entry has appended in this phase. */
    readonly drawn: (notes: IEntryRecord.IPhase) => number;

    /** Complete the notes of an entry whose phase has ended. */
    readonly close: (id: string, notes: IEntryRecord.IPhase) => void;

    /** Append the rows, tables and paths of a phase that stands again, and name the shared rows. */
    readonly append: (id: string, notes: IEntryRecord.IPhase, retained: Set<unknown>) => void;

    /** Run what repeats rows that stand already, and drop the repeated ones. */
    readonly redo: (operation: () => void) => void;
  }
}

/** The paths below one name, or nothing where the tree has none. */
function branchOf<T>(tree: IPathTree<string, T>, id: string): IPathTree<string, T> | undefined {
  const branch: IPathTree<string, T> | undefined = tree.next.get(id);
  return branch && copyOf(branch);
}

/** The same values under nodes of their own. */
function copyOf<T>(tree: IPathTree<string, T>): IPathTree<string, T> {
  const copy: IPathTree<string, T> = { next: new Map() };
  includeSpacePaths(copy, [], tree);
  return copy;
}
