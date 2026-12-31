import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentWallReference,
  IAutoMoviePartOpening,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { EnvironmentFault } from "../environment-runtime/EnvironmentFault";
import type { IEnvironmentState } from "../environment-runtime/IEnvironmentState";
import { environmentKind } from "../environment-runtime/environmentKind";
import { environmentLayout } from "../environment-runtime/environmentLayout";
import { faceRectangle } from "../environment-runtime/faceRectangle";
import { holdsChoice } from "../family/holdsChoice";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { of } from "../rigid-transforms/transform/of";
import type { ILaidPartSpace } from "./ILaidPartSpace";

/**
 * Cut the installed openings into the layout of a space and read the frame of each from
 * the environment's own layout.
 *
 * Only the buildings that hold one and what these stand on are laid out, without a solid.
 *
 * @param cuts The ring of each opening, metres in the plane of its wall, by its index in
 *   `openings`. An opening without one is left out.
 */
export function layPartSpace(
  layout: IAutoMovieEnvironmentDeclaration,
  openings: readonly IAutoMoviePartOpening[],
  cuts: ReadonlyMap<number, readonly IAutoMovieVector2[]>,
): ILaidPartSpace {
  const faults: ILaidPartSpace.IFault[] = [];
  if (openings.length === 0) return { layout, openings: new Map(), faults };
  const asked: IPathTree<string, number> = { next: new Map() };
  for (const [index, opening] of openings.entries())
    pathNode(asked, opening.path).value ??= index;

  // Entries that never stand together may share an id, so choose before cutting.
  const standing: Map<string, IAutoMovieEnvironmentEntry> = new Map();
  const chosen: Set<IAutoMovieEnvironmentEntry> = new Set();
  for (const [i, entry] of layout.entries.entries()) {
    const stands: boolean = holdsChoice(
      layout.choices ?? {},
      entry.when,
      ({ finding }): void => {
        if (!asked.next.has(entry.id)) return;
        const { kind, segments, reason } = finding("model.space", ["layout", "entries", i]);
        faults.push({ kind, segments, reason, value: entry.id });
      },
    );
    if (!stands || standing.has(entry.id)) continue;
    standing.set(entry.id, entry);
    chosen.add(entry);
  }

  /** The wall of each installed opening, by the index of the opening. */
  const walls: Map<number, IAutoMovieEnvironmentWallReference> = new Map();
  let removed = false;
  const needed: Set<string> = new Set();
  const entries: IAutoMovieEnvironmentEntry[] = layout.entries.map((entry) => {
    if (!chosen.has(entry)) return entry;
    const installed: IAutoMovieEnvironmentEntry = install(entry);
    standing.set(entry.id, installed);
    return installed;
  });
  for (const index of cuts.keys()) {
    if (walls.has(index)) continue;
    const { path } = openings[index]!;
    faults.push({
      kind: "reference",
      segments: ["openings", index, "path"],
      reason: `The layout has no building opening ${JSON.stringify(path)}. Name the entry, the storey and the opening.`,
      value: path.join("/"),
    });
  }
  if (walls.size === 0)
    return { layout: removed ? { ...layout, entries } : layout, openings: new Map(), faults };

  // A set visits what is added while it is read, so this follows every support to its end.
  for (const id of needed) {
    const entry: IAutoMovieEnvironmentEntry | undefined = standing.get(id);
    for (const support of entry ? supports(entry) : []) needed.add(support);
  }
  const source: IAutoMovieEnvironmentEntry[] = [...standing.values()].filter(
    ({ id }) => needed.has(id),
  );

  const state: IEnvironmentState = environmentLayout(
    {
      source: {
        type: "environment",
        id: layout.id,
        entries: source,
        seed: layout.seed,
        frame: layout.frame,
      },
      scope: [],
      models: { next: new Map() },
      // The environment's own query tells of the models that it places.
      unavailable: [...needed],
    },
    (): string => "",
    tell,
    true,
  );
  const frames: IPathTree<string, ILaidPartSpace.IOpening["frame"]> = {
    next: new Map(),
  };
  for (const { path, frame } of state.anchors)
    pathNode(frames, path).value = of(frame.position, frame.rotation);

  const laid: Map<number, ILaidPartSpace.IOpening> = new Map();
  for (const [index, wall] of walls) {
    const { path } = openings[index]!;
    const frame = pathValue(frames, path);
    // Its fault is told where the wall was looked for.
    if (!frame) continue;
    const storey: readonly string[] = path.slice(0, -1);
    laid.set(index, {
      frame,
      wallThickness: pathValue(state.hosts, path)!,
      endpoints: [
        [...storey, wall.from],
        wall.to === null ? null : [...storey, wall.to],
      ],
    });
  }
  return { layout: { ...layout, entries }, openings: laid, faults };

  function install(entry: IAutoMovieEnvironmentEntry): IAutoMovieEnvironmentEntry {
    if (entry.type !== "place" || entry.content.type !== "building") return entry;
    const storeys: IPathTree<string, number> | undefined = asked.next.get(entry.id);
    if (!storeys) return entry;
    const levels = entry.content.levels.map((level) => {
      const named: IPathTree<string, number> | undefined = storeys.next.get(level.id);
      if (!named || !level.openings) return level;
      const filled = level.openings.flatMap((bare) => {
        const index: number | undefined = named.next.get(bare.id)?.value;
        // A rejected installation must not leave a passable void in its wall.
        if (index !== undefined && !cuts.has(index)) {
          removed = true;
          return [];
        }
        return index === undefined || walls.has(index)
          ? bare
          : cut(bare, index, entry.id);
      });
      return { ...level, openings: filled };
    });
    return { ...entry, content: { ...entry.content, levels } };
  }

  function cut(
    bare: IAutoMovieEnvironmentOpening,
    index: number,
    entry: string,
  ): IAutoMovieEnvironmentOpening {
    walls.set(index, bare.wall);
    needed.add(entry);
    const outline: readonly IAutoMovieVector2[] = cuts.get(index)!;
    const { left, right, bottom, top } = faceRectangle(outline);
    const cutWidth: number = right - left;
    const cutHeight: number = top - bottom;
    if (bare.fill.type === "void")
      return {
        ...bare,
        outline,
        fill: {
          ...bare.fill,
          width: cutWidth,
          height: cutHeight,
        },
      };
    faults.push({
      kind: "conflict",
      segments: ["openings", index, "path"],
      reason: `The opening ${bare.id} of the layout holds a model already. The space's own one takes its place. Leave the opening of the layout void.`,
      value: bare.id,
    });
    return {
      ...bare,
      outline,
      fill: {
        type: "void",
        width: cutWidth,
        height: cutHeight,
      },
    };
  }

  /** The entries whose anchors an entry reads. */
  function supports(entry: IAutoMovieEnvironmentEntry): string[] {
    if (entry.type === "connect") {
      const { from, to, over } = entry.content;
      // A missing end needs no entry. The layout tells of it at its own field.
      return [from, to, ...(over ?? []).map((stop) => stop?.at)].flatMap((path) => path?.[0] ?? []);
    }
    const rooms = environmentKind(entry.content.type)?.rooms?.(
      entry.content,
      standing.values(),
    );
    return [
      ...(entry.place?.on ? [entry.place.on[0]] : []),
      ...(rooms ?? []).map(([id]) => id),
    ];
  }

  function tell({ segments, message, measured, origin }: EnvironmentFault): void {
    const last: string | number | undefined = segments.at(-1);
    faults.push({
      // An opening tells its unknown room at the side and its missing wall at the wall.
      kind: segments.at(-2) === "wall" ? "reference" : last === "wall" ? "conflict" : "range",
      segments: ["layout", ...segments],
      reason: origin ? `${message}: ${origin.message}` : message,
      value: measured ?? null,
    });
  }
}
