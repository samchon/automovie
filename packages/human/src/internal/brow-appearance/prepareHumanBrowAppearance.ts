import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBrowAppearance,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanBrowLine } from "./IHumanBrowLine";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowSet } from "./IHumanBrowSet";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowStrips } from "./IHumanBrowStrips";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { fitHumanBrowLine } from "./fitHumanBrowLine";
import { prepareHumanBrowStrips } from "./prepareHumanBrowStrips";

/**
 * Grow authored brows on one immutable prepared skin.
 *
 * Each brow is a set of hair cards that the corners of its eye place, and the
 * skin itself is left alone. The reader keeps each side's last strips, so an edit of one
 * side rebuilds only that side, and a colour or density edit rebuilds none.
 *
 * @param skin Immutable prepared skin.
 * @param profile Counters to raise as work is done.
 * @returns A reader of authored pairs, left first. Zero density leaves a side
 *   out. It throws a RangeError outside the authored ranges, and an Error on a
 *   head whose eye corners or forehead cannot carry one.
 */
export function prepareHumanBrowAppearance(
  skin: IHumanBrowSkin,
  profile?: IHumanBrowProfile,
): (
  pair?: IAutoMovieHumanAppearance["browPair"],
) => readonly IHumanBrowSet[] {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let surface: IHumanBrowSurface | undefined;
  let boundaries: IHumanLidBoundaries | undefined;
  const left: ReturnType<typeof prepare> = prepare("left");
  const right: ReturnType<typeof prepare> = prepare("right");
  return (
    pair?: IAutoMovieHumanAppearance["browPair"],
  ): readonly IHumanBrowSet[] => {
    if (pair === undefined) return [];
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale brow skin generation");
    return [left(pair.left), right(pair.right)].filter(
      (set: IHumanBrowSet | undefined): set is IHumanBrowSet => set !== undefined,
    );
  };

  function read(): IHumanBrowSurface {
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
      bodyMesh,
    );
    const positions: ArrayLike<number> = buffers?.positions ?? bodyMesh.positions;
    const indices: ArrayLike<number> | null = buffers?.indices ?? bodyMesh.indices;
    if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
        positions.length !== skin.coordinates.length)
      throw new Error("Brow attachment needs an indexed skin with aligned charts");
    return { positions, indices, coordinates: skin.coordinates, owners: skin.owners };
  }

  function prepare(
    side: "left" | "right",
  ): (
    appearance: IAutoMovieHumanBrowAppearance,
  ) => IHumanBrowSet | undefined {
    let line: IHumanBrowLine | undefined;
    let strips: { readonly thickness: number; readonly value: IHumanBrowStrips } | undefined;
    let last: IHumanBrowSet | undefined;
    return (
      appearance: IAutoMovieHumanBrowAppearance,
    ): IHumanBrowSet | undefined => {
      const thickness: number = appearance.thickness ?? 1;
      const density: number = appearance.density ?? 0.85;
      if (thickness < 0.3 || thickness > 2)
        throw new RangeError(side + " brow thickness outside the appearance contract");
      const validDensity: boolean = density >= 0 && density <= 1;
      if (!validDensity)
        throw new RangeError(side + " brow density outside the appearance contract");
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
      if (strips?.thickness !== thickness) {
        strips = {
          thickness,
          value: prepareHumanBrowStrips(
            surface, bodyMesh.targets ?? [], line, side, thickness,
          ),
        };
        last = undefined;
        if (profile) ++profile.strips;
      }
      if (last === undefined || last.color !== appearance.color || last.density !== density)
        last = { ...strips.value, side, color: appearance.color, density };
      return last;
    };
  }
}
