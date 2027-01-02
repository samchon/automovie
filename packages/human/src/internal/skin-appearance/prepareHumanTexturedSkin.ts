import type { IHumanTexturePaint } from "./IHumanTexturePaint";
import type { IHumanTexturedSkin } from "./IHumanTexturedSkin";
import { coatHumanSkin } from "./coatHumanSkin";
import { paintHumanTexture } from "./paintHumanTexture";

/** Compose the wearer's skin and irises into a self-contained model without vertex splitting. */
export function prepareHumanTexturedSkin(
  prepared: Parameters<typeof paintHumanTexture>[0],
  author: Parameters<typeof paintHumanTexture>[1],
  size?: number,
): IHumanTexturedSkin {
  const paint: IHumanTexturePaint = paintHumanTexture(prepared, author, size);
  return {
    model: coatHumanSkin(prepared, paint, "drawing"),
    sources: Int32Array.from(
      { length: prepared.bodyMesh.positions.length / 3 },
      (_: unknown, v: number): number => v,
    ),
    clipped: paint.clipped,
    findings: paint.findings,
  };
}
