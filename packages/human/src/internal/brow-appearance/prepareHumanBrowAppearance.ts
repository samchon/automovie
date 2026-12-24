import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBrowAppearance,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanValue } from "../appearance-model/settleHumanValue";
import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanBrowHairs } from "./IHumanBrowHairs";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowSet } from "./IHumanBrowSet";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { fitHumanBrowLine } from "./fitHumanBrowLine";
import { prepareHumanBrowHairs } from "./prepareHumanBrowHairs";

/**
 * Grow authored brows on one immutable prepared skin.
 *
 * The corners of an eye place its brow, which grows hair by hair, and the
 * skin itself is left alone. The reader keeps each side's last hairs, so an edit of one
 * side rebuilds only that side, and a colour edit rebuilds none.
 *
 * @param skin Immutable prepared skin.
 * @param profile Counters to raise as work is done.
 * @returns A reader of authored pairs, left first. Zero density leaves a side
 *   out, and so does a head without the corners of that eye or a forehead over
 *   it. The reader adds what it changed or could not draw to its second argument,
 *   and takes the person's seed as its third.
 */
export function prepareHumanBrowAppearance(
  skin: IHumanBrowSkin,
  profile?: IHumanBrowProfile,
): (
  pair?: IAutoMovieHumanAppearance["browPair"],
  findings?: IHumanAppearanceFinding[],
  seed?: number,
) => readonly IHumanBrowSet[] {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let surface: IHumanBrowSurface | undefined;
  let boundaries: IHumanLidBoundaries | undefined;
  const left: ReturnType<typeof prepare> = prepare("left");
  const right: ReturnType<typeof prepare> = prepare("right");
  return (
    pair?: IAutoMovieHumanAppearance["browPair"],
    findings: IHumanAppearanceFinding[] = [],
    seed: number = 0,
  ): readonly IHumanBrowSet[] => {
    if (pair === undefined) return [];
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale brow skin generation");
    return [left(pair.left, findings, seed), right(pair.right, findings, seed)].filter(
      (set: IHumanBrowSet | undefined): set is IHumanBrowSet => set !== undefined,
    );
  };

  function read(): IHumanBrowSurface {
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
      bodyMesh,
    );
    const positions: ArrayLike<number> = buffers?.positions ??
      bodyMesh.positions;
    const indices: ArrayLike<number> | null = buffers?.indices ??
      bodyMesh.indices;
    if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
        positions.length !== skin.coordinates.length)
      throw new Error("Brow attachment needs an indexed skin with aligned charts");
    return {
      positions,
      indices,
      coordinates: skin.coordinates,
      owners: skin.owners,
    };
  }

  function prepare(
    side: "left" | "right",
  ): (
    appearance: IAutoMovieHumanBrowAppearance,
    findings: IHumanAppearanceFinding[],
    seed: number,
  ) => IHumanBrowSet | undefined {
    const path: string = `browPair.${side}`;
    let line: IHumanBrowLine | null | undefined;
    let hairs: { readonly thickness: number; readonly density: number; readonly seed: number; readonly value: IHumanBrowHairs | null } | undefined;
    let last: IHumanBrowSet | undefined;
    return (
      appearance: IAutoMovieHumanBrowAppearance,
      findings: IHumanAppearanceFinding[],
      seed: number,
    ): IHumanBrowSet | undefined => {
      const thickness: number = settleHumanValue(
        `${path}.thickness`,
        appearance.thickness ?? 1,
        0.3,
        2,
        findings,
      );
      const density: number = settleHumanValue(
        `${path}.density`,
        appearance.density ?? 0.85,
        0,
        1,
        findings,
      );
      if (density === 0) return undefined;
      surface ??= read();
      if (boundaries === undefined) {
        boundaries = deriveHumanLidMargins(surface, skin.lidMargins);
        if (profile) ++profile.margins;
      }
      if (line === undefined) {
        line = fitHumanBrowLine(skin, surface, boundaries, side);
        if (profile) ++profile.lines;
      }
      if (line === null) {
        findings.push({
          path,
          reason: "The head has no corners of this eye to place a brow by. None is drawn.",
        });
        return undefined;
      }
      if (line.strays)
        findings.push({ path, reason: "The brow does not stand over its eye. It is drawn where it falls." });
      if (hairs?.thickness !== thickness || hairs.density !== density || hairs.seed !== seed) {
        hairs = {
          thickness,
          density,
          seed,
          value: prepareHumanBrowHairs(
            surface, line, side, thickness, density, seed,
          ),
        };
        last = undefined;
        if (profile) ++profile.hairs;
      }
      if (hairs.value === null) {
        findings.push({
          path,
          reason: "No skin lies behind the brow. None is drawn.",
        });
        return undefined;
      }
      const { missing, count }: IHumanBrowHairs = hairs.value;
      if (missing > 0)
        findings.push({ path, reason: `${missing} of ${count} points have no skin behind them and are drawn on the nearest.` });
      if (last === undefined || last.color !== appearance.color)
        last = { ...hairs.value, side, color: appearance.color };
      return last;
    };
  }
}
