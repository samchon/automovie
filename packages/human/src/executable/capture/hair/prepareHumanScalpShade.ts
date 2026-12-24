import type { IAutoMovieHumanPreparedSkin, IAutoMovieMesh } from "@automovie/interface";
import * as THREE from "three";

import type { IHumanScalpHair } from "../../../internal/scalp-hair";
import { rideHumanBone } from "../../../internal/scalp-hair/rideHumanBone";
import { shadeHumanScalp } from "../../../internal/scalp-hair/shadeHumanScalp";
import { viewPreparedMesh } from "../../../internal/skin-rig/archive/viewPreparedMesh";
import type { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanScalpShade } from "./IHumanScalpShade";

/**
 * Darken a drawn body's vertex colours under the hair it wears, as the
 * delivered model carries them.
 *
 * The colours stand on whatever layer painted the body before. Their arrays may
 * be views of the prepared skin, so a copy replaces them until `show(null)`
 * brings them back. A piece without vertex colours keeps its light.
 *
 * @param body Drawn body, its moving regions among its children.
 * @param skin Prepared skin at rest that it draws.
 * @param readSource Prepared vertex behind each drawn one.
 */
export function prepareHumanScalpShade(
  body: THREE.SkinnedMesh,
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "skeleton">,
  readSource: ReturnType<typeof prepareHumanDrawSource>,
): IHumanScalpShade {
  const held: Map<THREE.BufferAttribute, THREE.TypedArray> = new Map();
  let shown: IHumanScalpHair | null = null;

  function lay(attribute: THREE.BufferAttribute, array: THREE.TypedArray): void {
    attribute.array = array;
    attribute.clearUpdateRanges();
    attribute.needsUpdate = true;
  }

  return {
    show(crop: IHumanScalpHair | null): void {
      if (crop === shown) return;
      for (const [attribute, array] of held) lay(attribute, array);
      held.clear();
      shown = crop;
      if (crop === null) return;
      const { positions, normals, indices }: IAutoMovieMesh = viewPreparedMesh(skin.bodyMesh);
      const light: number[] = shadeHumanScalp({ positions, normals, indices }, crop.shade.reach, rideHumanBone(skin, "head"));
      for (const piece of [body, ...body.children]) {
        if (!(piece instanceof THREE.SkinnedMesh)) continue;
        if (piece !== body && piece.userData.automovieMorphRegion !== true) continue;
        const attribute: unknown = piece.geometry.getAttribute("color");
        if (!(attribute instanceof THREE.BufferAttribute) || held.has(attribute)) continue;
        const source: Int32Array | undefined = readSource(piece.geometry) as Int32Array | undefined;
        held.set(attribute, attribute.array);
        lay(attribute, attribute.array.map((value: number, at: number): number => {
          const own: number = Math.floor(at / attribute.itemSize);
          return value * light[3 * (source === undefined ? own : source[own]!)]!;
        }));
      }
    },
  };
}
