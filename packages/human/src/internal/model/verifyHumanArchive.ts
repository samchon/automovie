import type { IAutoMovieModelProducts } from "@automovie/interface";

import { HumanSkinTensorReader } from "../skin-rig/archive/HumanSkinTensorReader";
import { readSkinEnvelope } from "../skin-rig/archive/readSkinEnvelope";

/** Validate the envelope of a budget-admitted local archive without restoring the mesh. */
export function verifyHumanArchive(
  preparation: Pick<IAutoMovieModelProducts.ISkinPreparation, "identity">,
  archive: Uint8Array,
): boolean {
  try {
    const { header, start, end }: ReturnType<typeof readSkinEnvelope> =
      readSkinEnvelope(archive, preparation.identity, archive.byteLength);
    const tensors: HumanSkinTensorReader = new HumanSkinTensorReader(header, end - start);
    const metadata: unknown = JSON.parse(header.__metadata__.skin!, (key: string, item: unknown): unknown => {
      if (item && typeof item === "object" && "tensor" in item && typeof item.tensor === "string")
        tensors.read(key, item.tensor, "encoding" in item ? item.encoding : undefined);
      return item;
    });
    tensors.finish();
    return typeof metadata === "object" && metadata !== null &&
      "bodyMesh" in metadata && "model" in metadata && "skeleton" in metadata && "coordinates" in metadata;
  } catch {
    return false;
  }
}
