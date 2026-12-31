import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { isDeepStrictEqual } from "node:util";

import { assertDetailSurface } from "../../../internal/test/archetypes/assertDetailSurface";
import { measureDrawnExtent } from "../../../internal/test/archetypes/measureDrawnExtent";
import type { IPartDetailCheck } from "./IPartDetailCheck";

/**
 * Judge both drawings of a part: each is visible and as large as the part, both draw the same
 * pieces under the same names, and each surface that the high detail adds is closed.
 *
 * @param props.joined Whether the part states that several bodies draw a piece together.
 * @param props.open Pieces whose high drawing is a sheet that is open on purpose.
 * @param props.closed Surfaces that other choices of the same family drew closed, by the id of
 *   the piece. Those of this one are added.
 */
export function compareDrawnDetail(props: {
  readonly plain: IAutoMovieModelProducts.IExtent | null;
  readonly low: IAutoMovieModel;
  readonly high: IAutoMovieModel;
  readonly joined: (id: string) => boolean;
  readonly open?: (id: string) => boolean;
  readonly closed?: Map<string, IAutoMovieMesh[]>;
}): readonly Pick<IPartDetailCheck.IFinding, "kind" | "detail">[] {
  const { plain, low, high, joined, open, closed } = props;
  const findings: Pick<IPartDetailCheck.IFinding, "kind" | "detail">[] = [];
  if (plain !== null)
    for (const [detail, appearance] of [["low", low], ["high", high]] as const)
      for (const miss of measureDrawnExtent(plain, appearance).misses)
        findings.push({ kind: "extent-mismatch", detail: `${detail}: ${miss}` });

  const names = (model: IAutoMovieModel): readonly string[] => model.parts.map(({ id }) => id);
  if (!isDeepStrictEqual(names(low), names(high))) {
    const [before, after] = [new Set(names(low)), new Set(names(high))];
    findings.push({
      kind: "pieces-mismatch",
      detail:
        `low alone draws [${[...before].filter((id) => !after.has(id)).join(", ")}] and ` +
        `high alone [${[...after].filter((id) => !before.has(id)).join(", ")}], ` +
        `${low.parts.length} and ${high.parts.length} in all`,
    });
    return findings;
  }
  /** Copies of one use share their mesh. */
  const read: Set<IAutoMovieMesh> = new Set();
  for (const [index, { id, geometry }] of high.parts.entries()) {
    if (geometry.type !== "mesh" || open?.(id)) continue;
    const { mesh } = geometry;
    if (read.has(mesh) || isDeepStrictEqual(geometry, low.parts[index]!.geometry)) continue;
    read.add(mesh);
    const known: IAutoMovieMesh[] = closed?.get(id) ?? [];
    if (known.some((each) => isDeepStrictEqual(each, mesh))) continue;
    try {
      assertDetailSurface(mesh, id, joined(id));
      closed?.set(id, [...known, mesh]);
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      findings.push({ kind: "open-surface", detail: error.message.split("\n")[0]! });
    }
  }
  return findings;
}
