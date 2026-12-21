import type {
  IAutoMovieRecoverySectionsInput,
  IAutoMovieRecoverySourceLineage,
} from "@automovie/interface";
import { AutoMovieRecoveryObservation } from "@automovie/recovery";

/**
 * Cut a posed skin in its bone frame. Keep the same source triangle IDs
 * across poses, including where the limb and trunk form a single contour.
 * A loop belongs to the limb only if every segment came from its patch.
 * Retain mixed loops for port inspection and preserve all fit diagnostics.
 *
 * @param input Millimetre vertices relative to the proximal joint, with
 *   the distal direction as axis and a transported in-plane reference.
 * @param faces Original triangle IDs of the limb in the neutral mesh.
 */
export function observeHumanBoneSections(
  input: IAutoMovieRecoverySectionsInput,
  faces: ReadonlySet<number>,
) {
  const lineage: IAutoMovieRecoverySourceLineage[] = [];
  const observation = AutoMovieRecoveryObservation.observeSections(
    { ...input, includeExactSourceLineage: true },
    {
      curveFormat: "hermite",
      onSourceLineage(row): void {
        lineage.push(row);
      },
    },
  );
  const contours = lineage.map((row) => {
    const ids = row.exactSourceTriangleIds;
    if (!ids?.length) return { ...row, owner: "unknown" as const };
    const owned: number = ids.reduce(
      (count, id) => count + Number(faces.has(id)),
      0,
    );
    const owner = owned === 0 ? "other" : owned === ids.length ? "limb" : "shared";
    return { ...row, owner } as const;
  });
  return { observation, contours };
}
