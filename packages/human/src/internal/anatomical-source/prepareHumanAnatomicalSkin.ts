import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSkinInstance,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanResultFailure } from "../result/humanResultFailure";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { prepareHumanSkin } from "../skin-rig/prepareHumanSkin";
import type { IHumanAnatomicalBuild } from "./IHumanAnatomicalBuild";
import type { IHumanAnatomicalRequest } from "./IHumanAnatomicalRequest";
import type { IHumanAnatomicalRow } from "./IHumanAnatomicalRow";
import type { IHumanAnatomicalSkin } from "./IHumanAnatomicalSkin";
import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";
import { humanAnatomicalPhaseContains } from "./humanAnatomicalPhaseContains";

/**
 * Resolve explicit source rows against one skin preparation.
 *
 * Preflight chart ownership before skinning. Keep only requested entries of
 * the exact compaction map. A dropped row has no posed correspondence.
 */
export function prepareHumanAnatomicalSkin(
  build: IHumanAnatomicalBuild,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions,
  requests: readonly IHumanAnatomicalRequest[],
): IAutoMovieResult<IHumanAnatomicalSkin, IAutoMovieGeometryError, null> {
  const rows: IHumanAnatomicalRow[] = [];
  const checked = new Set<IHumanAnatomicalSource>();
  for (const request of requests) {
    const source: IHumanAnatomicalSource = request.source;
    const path: string = `requests[${rows.length}]`;
    const raw: number = request.raw;
    if (
      request.generation !== build.generation ||
      build.sources[source.ordinal] !== source
    )
      return humanResultFailure("Stale anatomical source.", path, source.ordinal, "this definition and trim generation");
    for (
      let item: IHumanAnatomicalSource | null = source;
      item !== null;
      item = item.ancestor
    ) {
      if (checked.has(item)) break;
      const frame: IAutoMovieHumanSegmentFrame | undefined = frames.get(
        item.segment,
      );
      if (
        frame === undefined ||
        !item.matches(frame) ||
        build.sources[item.ordinal] !== item
      )
        return humanResultFailure("Changed attachment frame.", path, item.segment, "the declared rest frame");
      checked.add(item);
    }
    if (!Number.isSafeInteger(raw) || raw < 0)
      return humanResultFailure("Invalid material point.", path, raw, "a nonnegative vertex ordinal");
    if (source.domain.type === "landmark") {
      const binding = build.mouth.get(source);
      if (binding === undefined || binding.raw !== raw)
        return humanResultFailure("Missing mouth point.", path, raw, "the registered part vertex");
      const { owner, piece } = binding;
      const pieces: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]> =
        options.mouthPieces ?? [];
      if (pieces[owner] !== piece || 3 * raw + 2 >= piece.positions.length)
        return humanResultFailure("Changed mouth part.", path, owner, "the registered part occurrence");
      // Both the registered clinical point and the ready skin refer to
      // the same binary32 vertex in figure metres.
      const rest: AutoMovieVector3Tuple = source.figure([
        ...source.domain.local,
      ]);
      for (let axis: number = 0; axis < 3; ++axis)
        if (
          Math.fround(rest[axis]! / 1000) !==
          Math.fround(piece.positions[3 * raw + axis]!)
        )
          return humanResultFailure("Changed oral landmark.", path, raw, "the declared rest position");
      if (pieces.some((item: typeof piece, index: number): boolean =>
        index !== owner && item.name === piece.name,
      ))
        return humanResultFailure("Ambiguous part reader.", path, owner, "a unique prepared mouth part");
      rows.push({
        ...request,
        owner,
        vertex: raw,
        part: piece.name,
        chart: null,
      });
    } else {
      const offset: number = 3 * raw;
      const owner: number | undefined = build.mesh.coordinates[offset];
      const emitted = build.points.get(raw);
      if (offset >= build.mesh.positions.length || owner === undefined ||
          build.mesh.owners[owner] === undefined || emitted?.source !== source || emitted.owner !== owner)
        return humanResultFailure("Missing chart owner.", path, raw, "a row emitted by this occurrence");
      const a: number = build.mesh.coordinates[offset + 1]!;
      const b: number = build.mesh.coordinates[offset + 2]!;
      if (emitted.chart[0] !== a || emitted.chart[1] !== b ||
          emitted.position.some((x: number, axis: number): boolean => x !== build.mesh.positions[offset + axis]))
        return humanResultFailure("Changed material point.", path, raw, "the emitted chart and position");
      const station: readonly [number, number] = source.domain.station;
      if (
        !(station[0] <= a &&
        a <= station[1] &&
        humanAnatomicalPhaseContains(source.domain, b))
      )
        return humanResultFailure("Point outside its chart.", path, raw, "a station and phase in the declared domain");
      rows.push({
        ...request,
        owner,
        vertex: raw,
        part: null,
        chart: Object.freeze([a, b] as const),
      });
    }
  }
  let missing: number = -1;
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    build.mesh,
    frames,
    options,
    (map: Int32Array | null): void => {
      if (map === null) return;
      for (let i: number = 0; i < rows.length; ++i) {
        const row: IHumanAnatomicalRow = rows[i]!;
        if (row.part !== null) continue;
        const vertex: number | undefined = map[row.raw];
        if (vertex === undefined || vertex < 0) {
          missing = i;
          return;
        }
        rows[i] = { ...row, vertex };
      }
    },
  );
  if (missing >= 0)
    return humanResultFailure("Trimmed source point.", `requests[${missing}]`, rows[missing]!.raw, "a retained vertex");
  for (const row of rows) {
    if (
      row.part !== null &&
      skin.mouthMeshes[row.owner]?.bone !== row.source.joint
    )
      return humanResultFailure("Changed oral attachment.", "joint", row.source.joint, "the prepared part joint");
    Object.freeze(row);
  }
  return {
    success: true,
    value: { skin, rows: Object.freeze(rows), position },
  };

  /** A skin instance owns reusable arrays. Return a detached sample. */
  function position(
    instance: IAutoMovieHumanSkinInstance,
    index: number,
  ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
    const row: IHumanAnatomicalRow | undefined = rows[index];
    if (instance.prepared !== skin || instance.disposed || row === undefined)
      return humanResultFailure("Unavailable posed point.", "row", index, "a retained row and a live instance of this skin");
    const xyz: Float64Array = row.part === null
      ? instance.positions()
      : instance.partPositions(row.part);
    const start: number = 3 * row.vertex;
    return {
      success: true,
      value: [xyz[start]!, xyz[start + 1]!, xyz[start + 2]!],
    };
  }
}
