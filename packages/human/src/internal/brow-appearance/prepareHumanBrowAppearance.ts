import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBrowAppearance,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";
import { settleHumanFields } from "../appearance-model/settleHumanFields";
import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { prepareHumanEyeRanges } from "../eye-rig/prepareHumanEyeRanges";
import { prepareHumanLidBoundaries } from "../eye-rig/prepareHumanLidBoundaries";
import { settleHumanHairColor } from "../hair-material/settleHumanHairColor";
import { deriveHumanSeed } from "../skin-appearance/deriveHumanSeed";
import type { IHumanBrowHairs } from "./IHumanBrowHairs";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowSet } from "./IHumanBrowSet";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { fitHumanBrowLine } from "./fitHumanBrowLine";
import { gapHumanBrow } from "./gapHumanBrow";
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
 * @param edges Reader of that skin's lid edges, to share with what else reads them.
 * @param ranges Search over the skin shared by both eyes.
 * @returns A reader of authored pairs, left first. Zero density leaves a side
 *   out, and so does a head without the corners of that eye or a forehead over
 *   it. The reader adds what it changed or could not draw to its second argument,
 *   and takes the person's seed as its third, or the one of the skin.
 */
export function prepareHumanBrowAppearance(
  skin: IHumanBrowSkin,
  profile?: IHumanBrowProfile,
  edges: () => IHumanLidBoundaries = prepareHumanLidBoundaries(skin),
  ranges: ReturnType<typeof prepareHumanEyeRanges> = prepareHumanEyeRanges(
    skin.bodyMesh,
  ),
): (
  pair?: Partial<IAutoMovieHumanAppearance["browPair"]>,
  findings?: IHumanAppearanceFinding[],
  seed?: number,
) => readonly IHumanBrowSet[] {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let surface: IHumanBrowSurface | undefined;
  const rows: { head?: number[] } = {};
  let fitted = 0;
  let boundaries: IHumanLidBoundaries | undefined;
  const left: ReturnType<typeof prepare> = prepare("left");
  const right: ReturnType<typeof prepare> = prepare("right");
  return (
    pair?: Partial<IAutoMovieHumanAppearance["browPair"]>,
    findings: IHumanAppearanceFinding[] = [],
    seed: number = deriveHumanSeed(revision),
  ): readonly IHumanBrowSet[] => {
    if (pair === undefined) return [];
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale brow skin generation");
    return [
      pair.left && left(pair.left, findings, seed),
      pair.right && right(pair.right, findings, seed),
    ].filter(
      (set: IHumanBrowSet | undefined): set is IHumanBrowSet => set !== undefined,
    );
  };

  function read(): IHumanBrowSurface {
    const positions: ArrayLike<number> = bodyMesh.positions;
    const indices: ArrayLike<number> | null = bodyMesh.indices;
    if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
        positions.length !== skin.coordinates.length)
      throw new Error("Brow attachment needs an indexed skin with aligned charts");
    return {
      positions,
      indices,
      ranges,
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
    let hairs: { readonly key: string; readonly value: IHumanBrowHairs | null } | undefined;
    let last: IHumanBrowSet | undefined;
    return (
      appearance: IAutoMovieHumanBrowAppearance,
      findings: IHumanAppearanceFinding[],
      seed: number,
    ): IHumanBrowSet | undefined => {
      const { thickness = 1, density = 0.85, lengthMm, gapMm }: IAutoMovieHumanBrowAppearance = settleHumanFields(
        path,
        appearance,
        {
          thickness: [0.3, 2],
          density: [0, 1],
          lengthMm: [1, 30],
          gapMm: [0, 40],
        },
        findings,
      );
      if (density === 0) return undefined;
      const color: IHumanBrowSet["color"] = settleHumanHairColor(
        `${path}.color`,
        appearance.color,
        findings,
      );
      surface ??= read();
      if (boundaries === undefined) {
        boundaries = edges();
        if (profile) ++profile.margins;
      }
      if (line === undefined) {
        line = fitHumanBrowLine(skin, surface, boundaries, side, rows);
        if (++fitted === 2) delete rows.head;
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
      const key: string = [thickness, density, seed, lengthMm, gapMm].join();
      if (hairs?.key !== key) {
        hairs = {
          key,
          value: prepareHumanBrowHairs(
            surface,
            gapMm === undefined ? line : { ...line, stations: gapHumanBrow(line.stations, gapMm / 2000) },
            side, thickness, density, seed, lengthMm,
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
      if (last === undefined || last.color !== color)
        last = { ...hairs.value, side, color };
      return last;
    };
  }
}
