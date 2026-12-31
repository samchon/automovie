import type { IAutoMovieColor, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import * as THREE from "three";

import type { IHumanAppearanceFinding } from "../../../internal/appearance-model/IHumanAppearanceFinding";
import { averageHumanHair } from "../../../internal/hair-material/averageHumanHair";
import { coverHumanScalp } from "../../../internal/scalp-hair/coverHumanScalp";
import { prepareHumanScalpTint } from "../../../internal/scalp-hair/prepareHumanScalpTint";
import { rideHumanBone } from "../../../internal/scalp-hair/rideHumanBone";
import { listHumanBodyPieces } from "../listHumanBodyPieces";
import type { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanScalpShade } from "./IHumanScalpShade";

/**
 * Tint and shade a drawn body's vertex colours under the hair it wears, as the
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
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "model">,
  readSource: ReturnType<typeof prepareHumanDrawSource>,
): IHumanScalpShade {
  const held: Map<THREE.BufferAttribute, THREE.TypedArray> = new Map();
  let findings: IHumanAppearanceFinding[] = [];
  let shown: IHumanHairDraw | null = null;
  let fit: ReturnType<typeof prepareHumanScalpTint> | undefined;
  let paint: ReturnType<ReturnType<typeof prepareHumanScalpTint>> | undefined;

  function lay(attribute: THREE.BufferAttribute, array: THREE.TypedArray): void {
    attribute.array = array;
    attribute.clearUpdateRanges();
    attribute.needsUpdate = true;
  }

  return {
    show(draw: IHumanHairDraw | null): readonly IHumanAppearanceFinding[] {
      if (draw === shown) return findings;
      if (draw === null) {
        for (const [attribute, array] of held) lay(attribute, array);
        held.clear();
        shown = null;
        paint = undefined;
        findings = [];
        return findings;
      }
      if (paint === undefined || draw.crop !== shown?.crop) {
        findings = [];
        fit ??= prepareHumanScalpTint(skin.bodyMesh, rideHumanBone(skin, "head"));
        paint = fit(draw.crop.shade.reach, coverHumanScalp(draw.crop.strands, draw.centre), findings);
      }
      const tint: IAutoMovieColor = averageHumanHair(draw.color);
      const seen: Set<THREE.BufferAttribute> = new Set();
      for (const piece of listHumanBodyPieces(body)) {
        if (!(piece instanceof THREE.SkinnedMesh)) continue;
        const attribute: unknown = piece.geometry.getAttribute("color");
        if (!(attribute instanceof THREE.BufferAttribute) || seen.has(attribute)) continue;
        seen.add(attribute);
        const source: Int32Array | undefined = readSource(piece.geometry) as Int32Array | undefined;
        const material = Array.isArray(piece.material) ? piece.material[0] : piece.material;
        const base: THREE.Color = material.color;
        const original: THREE.TypedArray = held.get(attribute) ?? attribute.array;
        held.set(attribute, original);
        const array: THREE.TypedArray = original.slice();
        paint.write(array, original, attribute.itemSize, source, [
          tint.r / base.r, tint.g / base.g, tint.b / base.b,
        ]);
        lay(attribute, array);
      }
      shown = draw;
      return findings;
    },
  };
}
