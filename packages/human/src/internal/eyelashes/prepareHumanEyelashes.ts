import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanEyelash,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { prepareHumanEyeRanges } from "../eye-rig/prepareHumanEyeRanges";
import { prepareHumanLidBoundaries } from "../eye-rig/prepareHumanLidBoundaries";
import { traceHumanLidRing } from "../eye-rig/traceHumanLidRing";
import { settleHumanHairColor } from "../hair-material/settleHumanHairColor";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IHumanJointRecord } from "../model/IHumanJointRecord";
import { deriveHumanSeed } from "../skin-appearance/deriveHumanSeed";
import { HUMAN_LASH_LAW } from "./HUMAN_LASH_LAW";
import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashOutcome } from "./IHumanLashOutcome";
import type { IHumanLashProfile } from "./IHumanLashProfile";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import type { IHumanLashSkin } from "./IHumanLashSkin";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { prepareHumanLashRow } from "./prepareHumanLashRow";
import { sampleHumanLashShafts } from "./sampleHumanLashShafts";

/**
 * Bind authored lashes to one immutable skin generation.
 *
 * `length` is the longest upper lash in millimetres, from 0 to 15. Zero
 * removes both rows of that side and reads nothing from the skin; the other
 * side is unaffected. A length outside takes the nearest one inside and is named. The lower row is designed from it by the law's length
 * ratio, not authored, and so are its number of lashes and their curl. Colour never
 * changes geometry.
 *
 * The margins are recovered once, when a side first needs them. Each side
 * keeps the rows of its last shape and the set of its last colour, so an
 * unchanged side returns the identical set. Posed sampling prepares nothing.
 *
 * @param skin The rest generation.
 * @param profile Counts preparations when supplied.
 * @param law The lash law.
 * @param edges Reader of that skin's lid edges, to share with what else reads them.
 * @param ranges Search over the skin shared by both eyes.
 * @returns A reader of authored pairs, which takes the person's seed, or the one of the skin.
 */
export function prepareHumanEyelashes(
  skin: IHumanLashSkin,
  profile?: IHumanLashProfile,
  law: IHumanLashLaw = HUMAN_LASH_LAW,
  edges: () => IHumanLidBoundaries = prepareHumanLidBoundaries(skin),
  ranges: ReturnType<typeof prepareHumanEyeRanges> = prepareHumanEyeRanges(
    skin.bodyMesh,
  ),
): (
  pair?: Partial<IAutoMovieHumanAppearance["lashPair"]>,
  seed?: number,
) => IHumanLashOutcome {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let surface: IHumanLashSurface | undefined;
  let margins: IHumanLidBoundaries["margins"] | undefined;
  let recovered: IHumanLidBoundaries["margins"] | undefined;
  const eyes: Partial<Record<"left" | "right", IAutoMovieResolvedBone>> = {};
  let nextBone: number = 0;
  const left: ReturnType<typeof prepare> = prepare("left");
  const right: ReturnType<typeof prepare> = prepare("right");
  return (
    pair?: Partial<IAutoMovieHumanAppearance["lashPair"]>,
    seed: number = deriveHumanSeed(revision),
  ): IHumanLashOutcome => {
    if (pair === undefined) return { success: true, value: [] };
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale lash skin generation");
    const diagnostics: IHumanLashDiagnostic[] = [];
    const value: IHumanLashSet[] = [];
    for (
      const set of
      [pair.left && left(pair.left, seed, diagnostics), pair.right && right(pair.right, seed, diagnostics)]
    )
      if (set !== undefined) value.push(set);
    return diagnostics.length === 0
      ? { success: true, value }
      : { success: false, value, diagnostics };
  };

  function read(): IHumanLashSurface {
    if (surface !== undefined) return surface;
    const positions: ArrayLike<number> = bodyMesh.positions;
    const indices: ArrayLike<number> | null = bodyMesh.indices;
    if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
        positions.length !== skin.coordinates.length)
      throw new Error("Lash attachment needs an indexed skin with aligned charts");
    const { coordinates, owners }: IHumanLashSkin = skin;
    surface = { positions, indices, ranges, coordinates, owners };
    return surface;
  }

  function prepare(
    side: "left" | "right",
  ): (
    lash: IAutoMovieHumanEyelash,
    seed: number,
    diagnostics: IHumanLashDiagnostic[],
  ) => IHumanLashSet | undefined {
    let placed: IPlaced | IUnplaced | undefined;
    let grown: string | undefined;
    let set: IHumanLashSet | undefined;
    return (
      authored: IAutoMovieHumanEyelash,
      seed: number,
      diagnostics: IHumanLashDiagnostic[],
    ): IHumanLashSet | undefined => {
      const length: number = Math.min(15, Math.max(0, authored.length || 0));
      if (length !== authored.length)
        diagnostics.push({
          side,
          row: null,
          path: `$input.lashPair.${side}.length`,
          vertex: null,
          reason: `the longest lash is a length from 0 to 15 mm, and ${length} mm is drawn`,
        });
      if (length === 0) return undefined;
      const findings: IHumanAppearanceFinding[] = [];
      const { perMm = law.upper.perMm, curlDeg }: IAutoMovieHumanEyelash = settleHumanFields(
        `lashPair.${side}`,
        authored,
        { perMm: [0.5, 15], curlDeg: [0, 180] },
        findings,
      );
      const lash: IAutoMovieHumanEyelash = {
        length,
        color: settleHumanHairColor(
          `lashPair.${side}.color`,
          authored.color,
          findings,
        ),
      };
      for (const { path, reason } of findings)
        diagnostics.push({ side, row: null, path: `$input.${path}`, vertex: null, reason });
      const key: string = [length, seed, perMm, curlDeg].join();
      if (placed === undefined || grown !== key) {
        const curl: number = curlDeg === undefined
          ? law.upper.curl
          : curlDeg * Math.PI / 180;
        placed = place(side, length, seed, {
          ...law,
          upper: { ...law.upper, perMm, curl },
          lower: {
            ...law.lower,
            perMm: law.lower.perMm * (perMm / law.upper.perMm),
            curl: law.lower.curl * (curl / law.upper.curl),
          },
        });
        grown = key;
        set = undefined;
      }
      if (!placed.success) {
        diagnostics.push(...placed.diagnostics);
        return undefined;
      }
      for (const { row, roots, piercing } of placed.rows)
        if (piercing.length > 0)
          diagnostics.push({
            side, row, path: `$skin.eyelid.${side}.${row}`, vertex: roots[piercing[0]!]!.corners[0],
            reason: `${piercing.length} of ${roots.length} lashes pierce the skin before them`,
          });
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

  function place(
    side: "left" | "right",
    length: number,
    seed: number,
    own: IHumanLashLaw,
  ): IPlaced | IUnplaced {
    const skinned: IHumanLashSurface = read();
    const { positions }: IHumanLashSurface = skinned;
    if (margins === undefined) {
      // Drawn lids know their edges. The rim of the hollow runs behind the caruncle.
      margins = traceHumanLidRing({ ...skinned, stationSpans: skin.stationSpans });
      if (profile) ++profile.margins;
    }
    const sign: number = side === "right" ? 1 : -1;
    let lids: readonly [readonly number[], readonly number[]] | undefined = margins.get(sign);
    if (!lids) {
      recovered ??= edges().margins;
      lids = recovered.get(sign);
    }
    // The first eye joint on each side belongs to this skin generation.
    while (lids && !eyes[side] && nextBone < skin.restBones.length) {
      const entry: IAutoMovieResolvedBone = skin.restBones[nextBone++]!;
      const record: IHumanJointRecord | undefined = HUMAN_JOINT_TABLE.get(entry.bone);
      if (record?.part === "Eye" && (record.side === "left" || record.side === "right"))
        eyes[record.side] ??= entry;
    }
    const bone: IAutoMovieResolvedBone | undefined = eyes[side];
    if (lids === undefined || bone === undefined)
      return {
        success: false, diagnostics: [{
          side, row: null, path: `$skin.eyelid.${side}`, vertex: null,
          reason: lids === undefined ? "the eye has no lid margins" : "the eye has no joint",
        }],
      };
    const eye: AutoMovieVector3Tuple = [
      bone.worldPosition.x,
      bone.worldPosition.y,
      bone.worldPosition.z,
    ];
    // The margins run toward the wearer's right.
    const [first, second]: number[][] = lids.map(
      (path: readonly number[]): number[] =>
        side === "right" ? [...path] : [...path].reverse(),
    );
    function height(path: readonly number[]): number {
      return path.reduce((sum: number, vertex: number): number => sum + positions[3 * vertex + 1]!, 0) /
        path.length;
    }
    const raised: boolean = height(first!) > height(second!);
    const sizing: { readonly maxLength: number; scale?: number } = {
      maxLength: length / 1000,
    };
    const upper: IHumanLashRow | null =
      prepareHumanLashRow(
        skinned,
        raised ? first! : second!,
        eye,
        side,
        "upper",
        own,
        seed,
        sizing,
      );
    const lower: IHumanLashRow | null =
      prepareHumanLashRow(
        skinned,
        raised ? second! : first!,
        eye,
        side,
        "lower",
        own,
        seed,
        sizing.scale === undefined ? undefined : { scale: sizing.scale },
      );
    if (profile) profile.rows += 2;
    if (upper === null || lower === null)
      return {
        success: false, diagnostics: ([["upper", upper], ["lower", lower]] as const)
          .filter((
            [, grown]: readonly ["upper" | "lower", IHumanLashRow | null],
          ): boolean => grown === null)
          .map((
            [row]: readonly ["upper" | "lower", IHumanLashRow | null],
          ): IHumanLashDiagnostic => ({
            side, row, path: `$skin.eyelid.${side}.${row}`, vertex: null,
            reason: "the lid margin is shorter than its lash-free ends",
          })),
      };
    const rows: readonly [IHumanLashRow, IHumanLashRow] = [upper, lower];
    const all: readonly IHumanLashRoot[] = [...upper.roots, ...lower.roots];
    const used: Set<number> = new Set(
      all.flatMap((root: IHumanLashRoot): readonly number[] => root.corners),
    );
    const points: number = 3 * (law.segments + 1) * all.length;
    return {
      success: true,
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
        };
        if (shafts.points.length !== points)
          throw new RangeError("Lash buffers do not match the set");
        sampleHumanLashShafts(rows, current, shafts);
        return shafts;
      },
    };
  }
}

/** One side's rows for one authored shape. */
interface IPlaced {
  success: true;

  /** The upper then the lower row. */
  rows: readonly [IHumanLashRow, IHumanLashRow];

  /** Lashes in both rows. */
  count: number;

  /** Body vertices the rows read, ascending. */
  vertices: Uint32Array;

  /** The shared posed sampler. */
  sample: IHumanLashSet["sample"];
}

/** Why one side has no rows for one authored shape. */
interface IUnplaced {
  success: false;

  /** The side's faults in recovery order. */
  diagnostics: IHumanLashDiagnostic[];
}
