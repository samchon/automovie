import type { IAutoMovieModelProducts } from "@automovie/interface";

import { HumanSkinTensorReader } from "../skin-rig/archive/HumanSkinTensorReader";
import { readSkinEnvelope } from "../skin-rig/archive/readSkinEnvelope";

/** Validate the envelope of a budget-admitted local archive without restoring the mesh. */
export function verifyHumanArchive(
  preparation: Pick<IAutoMovieModelProducts.ISkinPreparation, "identity"> &
    Partial<Pick<IAutoMovieModelProducts.ISkinPreparation, "construction">>,
  archive: Uint8Array,
): boolean {
  try {
    const { header, start, end }: ReturnType<typeof readSkinEnvelope> =
      readSkinEnvelope(archive, preparation.identity, archive.byteLength);
    const tensors: HumanSkinTensorReader = new HumanSkinTensorReader(
      header,
      end - start,
    );
    const counts: Map<unknown, number> = new Map();
    const metadata: IArchive = JSON.parse(
      header.__metadata__.skin!,
      (key: string, item: unknown): unknown => {
        if (
          item && typeof item === "object" && "tensor" in item && typeof item.tensor === "string"
        ) {
          const encoding: unknown = "encoding" in item
            ? item.encoding
            : undefined;
          const tensor: ReturnType<typeof tensors.read> = tensors.read(
            key,
            item.tensor,
            encoding,
          );
          if (
            key === "coordinates" || key === "positions" || key === "vertexRegions"
          ) {
            const count: unknown = encoding === undefined
              ? tensor.shape[0]
              : "count" in item
                ? item.count
                : null;
            if (Number.isSafeInteger(count)) counts.set(item, count as number);
          }
        }
        return item;
      },
    );
    tensors.finish();
    if (!metadata || typeof metadata !== "object" ||
        !("bodyMesh" in metadata &&
          "model" in metadata &&
          "skeleton" in metadata &&
          "coordinates" in metadata))
      return false;
    // A generic archive can carry an independent revision. Registered
    // publications must also agree with the requested chart and contact.
    if (!preparation.construction) return true;
    const { detail } = preparation.construction;
    const { positions, contact } = metadata.bodyMesh;
    const components: number | undefined = counts.get(positions);
    return metadata.revision === preparation.identity &&
      components !== undefined && components > 0 && components % 3 === 0 &&
      counts.get(metadata.coordinates) === (detail === "draw" ? 0 : components) &&
      (detail !== "contact" || (!!contact && contact.regions.length > 0 &&
        counts.get(contact.vertexRegions) === components / 3));
  } catch {
    return false;
  }
}

interface IArchive {
  readonly revision: string;
  readonly coordinates: unknown;
  readonly bodyMesh: {
    readonly positions: unknown;
    readonly contact?: { readonly regions: readonly unknown[]; readonly vertexRegions: unknown };
  };
}
