import { AutoMovieGeometryArrayArchiveOperations } from "@automovie/geometry";
import type { IAutoMovieModelProducts } from "@automovie/interface";

import { skinArchiveMetadata } from "../skin-rig/archive/skinArchiveMetadata";

/** Validate the envelope of a budget-admitted local archive without restoring the mesh. */
export function verifyHumanArchive(
  preparation: Pick<IAutoMovieModelProducts.ISkinPreparation, "identity"> &
    Partial<Pick<IAutoMovieModelProducts.ISkinPreparation, "construction">>,
  archive: Uint8Array,
): boolean {
  try {
    const document = AutoMovieGeometryArrayArchiveOperations.describeArrayArchive(
      {
        bytes: archive,
        metadata: skinArchiveMetadata(preparation.identity),
      },
    ).document as IDescribedSkin | null;
    if (!document || typeof document !== "object" ||
        !("bodyMesh" in document &&
          "model" in document &&
          "restBones" in document &&
          "coordinates" in document &&
          Array.isArray(document.owners) &&
          document.stationSpans?.type === "Float64Array" &&
          document.stationSpans.length === 2 * document.owners.length))
      return false;
    // A generic archive can carry an independent revision. Registered
    // publications must also agree with the requested chart and contact.
    if (!preparation.construction) return true;
    const { detail } = preparation.construction;
    const { positions, contact } = document.bodyMesh;
    const { length } = positions;
    return document.revision === preparation.identity &&
      length > 0 && length % 3 === 0 &&
      document.coordinates.length === (detail === "draw" ? 0 : length) &&
      (detail !== "contact" || (!!contact && contact.regions.length > 0 &&
        contact.vertexRegions.length === length / 3));
  } catch {
    return false;
  }
}

/** What of a described skin is compared, with the length of each array in its place. */
interface IDescribedSkin {
  readonly revision: string;
  readonly owners: readonly string[];
  readonly stationSpans: AutoMovieGeometryArrayArchiveOperations.IDescription;
  readonly coordinates: AutoMovieGeometryArrayArchiveOperations.IDescription;
  readonly bodyMesh: {
    readonly positions: AutoMovieGeometryArrayArchiveOperations.IDescription;
    readonly contact?: {
      readonly regions: readonly unknown[];
      readonly vertexRegions: AutoMovieGeometryArrayArchiveOperations.IDescription;
    };
  };
}
