import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanEyelash,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { HUMAN_LASH_LAW } from "./HUMAN_LASH_LAW";
import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashMargins } from "./IHumanLashMargins";
import type { IHumanLashOutcome } from "./IHumanLashOutcome";
import type { IHumanLashProfile } from "./IHumanLashProfile";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import type { IHumanLashSkin } from "./IHumanLashSkin";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { deriveHumanLashMargins } from "./deriveHumanLashMargins";
import { prepareHumanLashRow } from "./prepareHumanLashRow";
import { sampleHumanLashShafts } from "./sampleHumanLashShafts";

/**
 * Bind authored lashes to one immutable skin generation.
 *
 * `length` is the longest upper lash in millimetres, from 0 to 15. Zero
 * removes both rows of that side and reads nothing from the skin; the other
 * side is unaffected. The lower row is designed from it by the law's length
 * ratio, not authored. Colour never changes geometry.
 *
 * The margins are recovered once, when a side first needs them. Each side
 * keeps the rows of its last length and the set of its last colour, so an
 * unchanged side returns the identical set. Posed sampling prepares nothing.
 *
 * @param skin The rest generation.
 * @param profile Counts preparations when supplied.
 * @param law The lash law.
 * @returns A reader of authored pairs.
 */
export function prepareHumanEyelashes(
  skin: IHumanLashSkin,
  profile?: IHumanLashProfile,
  law: IHumanLashLaw = HUMAN_LASH_LAW,
): (pair?: IAutoMovieHumanAppearance["lashPair"]) => IHumanLashOutcome {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let surface: IHumanLashSurface | undefined;
  let margins: IHumanLashMargins | undefined;
  const left: ReturnType<typeof prepare> = prepare("left");
  const right: ReturnType<typeof prepare> = prepare("right");
  return (pair?: IAutoMovieHumanAppearance["lashPair"]): IHumanLashOutcome => {
    if (pair === undefined) return { success: true, value: [] };
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale lash skin generation");
    const diagnostics: IHumanLashDiagnostic[] = [];
    const value: IHumanLashSet[] = [];
    for (
      const set of
      [left(pair.left, diagnostics), right(pair.right, diagnostics)]
    )
      if (set !== undefined) value.push(set);
    return diagnostics.length === 0
      ? { success: true, value }
      : { success: false, value, diagnostics };
  };

  function read(): IHumanLashSurface {
    if (surface !== undefined) return surface;
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
      bodyMesh,
    );
    const positions: ArrayLike<number> = buffers?.positions ??
      bodyMesh.positions;
    const indices: ArrayLike<number> | null = buffers?.indices ??
      bodyMesh.indices;
    if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
        positions.length !== skin.coordinates.length)
      throw new Error("Lash attachment needs an indexed skin with aligned charts");
    const { coordinates, lidMargins, owners }: IHumanLashSkin = skin;
    surface = { positions, indices, coordinates, owners, lidMargins };
    return surface;
  }

  function prepare(
    side: "left" | "right",
  ): (
    lash: IAutoMovieHumanEyelash,
    diagnostics: IHumanLashDiagnostic[],
  ) => IHumanLashSet | undefined {
    let placed: IPlaced | IUnplaced | undefined;
    let set: IHumanLashSet | undefined;
    return (
      lash: IAutoMovieHumanEyelash,
      diagnostics: IHumanLashDiagnostic[],
    ): IHumanLashSet | undefined => {
      const validLength: boolean = lash.length >= 0 && lash.length <= 15;
      if (!validLength) {
        diagnostics.push({
          side,
          row: null,
          path: `$input.lashPair.${side}.length`,
          vertex: null,
          reason: "the longest lash must be a length from 0 to 15 mm",
        });
        return undefined;
      }
      if (lash.length === 0) return undefined;
      if (placed === undefined || placed.length !== lash.length) {
        placed = place(side, lash.length);
        set = undefined;
      }
      if (!placed.success) {
        diagnostics.push(...placed.diagnostics);
        return undefined;
      }
      if (set === undefined || set.color !== lash.color) {
        set = {
          side,
          color: lash.color,
          length: lash.length,
          rows: placed.rows,
          count: placed.count,
          segments: law.segments,
          vertices: placed.vertices,
          sample: placed.sample,
        };
        if (profile) ++profile.sets;
      }
      return set;
    };
  }

  function place(side: "left" | "right", length: number): IPlaced | IUnplaced {
    const { positions }: IHumanLashSurface = read();
    if (margins === undefined) {
      margins =
        deriveHumanLashMargins(read(), { left: centre("leftEye"), right: centre("rightEye") });
      if (profile) ++profile.margins;
    }
    const eye: IHumanLashMargins.ISide = margins[side];
    if (!eye.success)
      return { success: false, length, diagnostics: eye.diagnostics };
    const faults: IHumanLashDiagnostic[] = [];
    const upper: IHumanLashRow | null = prepareHumanLashRow(
      eye.upper,
      positions,
      law,
      length / 1000,
      faults,
    );
    const lower: IHumanLashRow | null = prepareHumanLashRow(
      eye.lower,
      positions,
      law,
      length / 1000,
      faults,
    );
    if (profile) profile.rows += 2;
    if (upper === null || lower === null)
      return { success: false, length, diagnostics: faults };
    const rows: readonly [IHumanLashRow, IHumanLashRow] = [upper, lower];
    const all: readonly IHumanLashRoot[] = [...upper.roots, ...lower.roots];
    const used: Set<number> = new Set();
    for (const root of all) {
      for (const vertex of root.edge) used.add(vertex);
      for (const vertex of root.posterior) used.add(vertex);
      for (const vertex of root.front ?? []) used.add(vertex);
      used.add(root.shelf);
    }
    const segments: number = law.segments;
    const points: number = 3 * (segments + 1) * all.length;
    return {
      success: true,
      length,
      rows,
      count: all.length,
      vertices: Uint32Array.from(used).sort((a: number, b: number): number => a - b),
      sample(
        current: ArrayLike<number>,
        out?: IHumanLashShafts,
      ): IHumanLashShafts {
        if (current.length !== positions.length)
          throw new Error("Lash sampling needs the skin generation it was bound to");
        const shafts: IHumanLashShafts = out ?? {
          points: new Float64Array(points),
          planes: new Float64Array(6 * all.length),
        };
        if (
          shafts.points.length !== points || shafts.planes.length !== 6 * all.length
        )
          throw new RangeError("Lash buffers do not match the set");
        sampleHumanLashShafts(rows, segments, current, shafts);
        return shafts;
      },
    };
  }

  function centre(
    bone: "leftEye" | "rightEye",
  ): AutoMovieVector3Tuple | undefined {
    const frames: IAutoMovieResolvedBone[] = skin.restBones.filter(
      (frame: IAutoMovieResolvedBone): boolean => frame.bone === bone,
    );
    if (frames.length !== 1) return undefined;
    const { x, y, z }: IAutoMovieVector3 = frames[0]!.worldPosition;
    return [x, y, z];
  }
}

/** One side's rows for one authored length. */
interface IPlaced {
  success: true;

  /** The authored length, millimetres. */
  length: number;

  /** The upper then the lower row. */
  rows: readonly [IHumanLashRow, IHumanLashRow];

  /** Lashes in both rows. */
  count: number;

  /** Body vertices the rows read, ascending. */
  vertices: Uint32Array;

  /** The shared posed sampler. */
  sample: IHumanLashSet["sample"];
}

/** Why one side has no rows for one authored length. */
interface IUnplaced {
  success: false;

  /** The authored length, millimetres. */
  length: number;

  /** The side's faults in recovery order. */
  diagnostics: IHumanLashDiagnostic[];
}
