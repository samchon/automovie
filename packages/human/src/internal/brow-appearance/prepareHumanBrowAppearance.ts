import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanBrowAppearance,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanLidBoundaries } from "../eye-rig/IHumanLidBoundaries";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanBrowBinding } from "./IHumanBrowBinding";
import type { IHumanBrowField } from "./IHumanBrowField";
import type { IHumanBrowProfile } from "./IHumanBrowProfile";
import type { IHumanBrowRidge } from "./IHumanBrowRidge";
import type { IHumanBrowSkin } from "./IHumanBrowSkin";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";
import { deriveHumanBrowRidge } from "./deriveHumanBrowRidge";
import { prepareHumanBrowField } from "./prepareHumanBrowField";

/**
 * Bind authored paint to one immutable prepared skin. No added geometry
 * or alterations to the orbital surface. Retain only the last active
 * field and mask per side. Renderer and posed readers use body vertex IDs.
 */
export function prepareHumanBrowAppearance(
  skin: IHumanBrowSkin,
  profile?: IHumanBrowProfile,
): (
  pair?: IAutoMovieHumanAppearance["browPair"],
) => readonly IHumanBrowBinding[] {
  const revision: string = skin.revision;
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  let surface: IHumanBrowSurface | undefined;
  let boundaries: IHumanLidBoundaries | undefined;
  const left: ReturnType<typeof prepare> = prepare("left");
  const right: ReturnType<typeof prepare> = prepare("right");
  return (
    pair?: IAutoMovieHumanAppearance["browPair"],
  ): readonly IHumanBrowBinding[] => {
    if (pair === undefined) return [];
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale brow skin generation");
    const first: IHumanBrowBinding | undefined = left(pair.left);
    const second: IHumanBrowBinding | undefined = right(pair.right);
    if (first === undefined) return second === undefined ? [] : [second];
    return second === undefined ? [first] : [first, second];
  };

  function prepare(
    side: "left" | "right",
  ): (
    appearance: IAutoMovieHumanBrowAppearance,
  ) => IHumanBrowBinding | undefined {
    let ridge: IHumanBrowRidge | undefined;
    let field: IHumanBrowField | undefined;
    let binding: IHumanBrowBinding | undefined;
    let width: number | undefined;
    let opacity: number | undefined;
    return (
      appearance: IAutoMovieHumanBrowAppearance,
    ): IHumanBrowBinding | undefined => {
      const thickness: number = appearance.thickness ?? 1;
      const density: number = appearance.density ?? 0.85;
      if (!(thickness >= 0.3 && thickness <= 2))
        throw new RangeError(side + " brow thickness outside the appearance contract");
      if (!(density >= 0 && density <= 1))
        throw new RangeError(side + " brow density outside the appearance contract");
      if (density === 0) return undefined;
      if (surface === undefined) {
        const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
          skin.bodyMesh,
        );
        const positions: ArrayLike<number> = buffers?.positions ??
          skin.bodyMesh.positions;
        const indices: ArrayLike<number> | null = buffers?.indices ??
          skin.bodyMesh.indices;
        if (!indices || indices.length % 3 !== 0 || positions.length % 3 !== 0 ||
            positions.length !== skin.coordinates.length)
          throw new Error("Brow attachment needs an indexed skin with aligned charts");
        surface =
          { positions, indices, coordinates: skin.coordinates, owners: skin.owners };
      }
      if (boundaries === undefined) {
        boundaries = deriveHumanLidMargins(surface, skin.lidMargins);
        if (profile) ++profile.margins;
      }
      if (ridge === undefined) {
        ridge = deriveHumanBrowRidge(skin, surface, boundaries, side);
        if (profile) ++profile.ridges;
      }
      if (field === undefined || width !== thickness) {
        field = prepareHumanBrowField(skin, surface, side, ridge, thickness);
        width = thickness;
        binding = undefined;
        if (profile) ++profile.fields;
      }
      if (binding === undefined || density !== opacity) {
        const coverage: Float32Array = Float32Array.from(
          field.envelope,
          (value: number): number => value * density,
        );
        binding = {
          bodyMesh,
          side,
          color: appearance.color,
          vertices: field.vertices,
          coverage,
          direction: field.direction,
        };
        opacity = density;
        if (profile) ++profile.masks;
      } else if (binding.color !== appearance.color)
        binding = { ...binding, color: appearance.color };
      return binding;
    };
  }
}
