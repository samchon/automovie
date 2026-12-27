import type { IHumanTexturePaint } from "./IHumanTexturePaint";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { coatHumanSkin } from "./coatHumanSkin";
import { paintHumanTexture } from "./paintHumanTexture";

/** Compose the wearer's skin and irises into a model with all its charts and pose data. */
export function prepareHumanTexturedSkin(
  prepared: Parameters<typeof paintHumanTexture>[0],
  author: Parameters<typeof paintHumanTexture>[1],
  size?: number,
): IHumanTexturedSkin {
  const paint: IHumanTexturePaint = paintHumanTexture(prepared, author, size);
  return {
    model: coatHumanSkin(prepared, paint, "drawing"),
    sources: paint.layout?.sources ?? Int32Array.from(
      { length: prepared.bodyMesh.positions.length / 3 }, (
        _: unknown,
        v: number,
      ): number => v,
    ),
    clipped: paint.clipped,
    findings: paint.findings,
  };
}
