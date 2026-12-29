import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import type { IEnvironmentInput } from "./IEnvironmentInput";

/** Supply terrain mouths before the parcel is graded, painted and planted. */
export function prepareTerrainCuts(source: IEnvironmentInput["source"], root: IAutoMovieRigidTransform) {
  const openings = source.openings ?? [];
  const byId = new Map<string, (typeof openings)[number][]>();
  const seen = new Set<string>();
  const entries = new Set(openings.length ? source.entries.map((e) => e.id) : []);
  const ids = new Map<string, string>();
  for (const id of entries)
    ids.set([source.id, id].map((s) => s.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/"), id);
  for (const opening of openings) {
    if (seen.has(opening.id)) continue;
    seen.add(opening.id);
    if (!opening.hostId || (opening.cutDepth ?? Infinity) < (opening.host?.thickness ?? 1)) continue;
    if ([opening.from, opening.to].some((end) => end && !entries.has(end[0]))) continue;
    const id = entries.has(opening.hostId) ? opening.hostId : ids.get(opening.hostId);
    if (!id) continue;
    let rows = byId.get(id);
    if (!rows) byId.set(id, rows = []);
    rows.push(opening);
  }
  return (id: string, frame: IAutoMovieRigidTransform): IAutoMovieVector3[][] => {
    const rings: IAutoMovieVector3[][] = [];
    for (const opening of byId.get(id) ?? []) {
      const fill = opening.fill;
      if (!opening.outline && fill.type !== "void") continue;
      const place = preparePoint(opening.host ? prepareCompose(root)(opening.host.frame) : frame);
      const w = fill.type === "void" ? fill.width / 2 : 0;
      const h = fill.type === "void" ? fill.height : 0;
      const low = opening.host ? -h / 2 : 0;
      const ring = opening.outline ?? [{ x: -w, y: low }, { x: w, y: low },
        { x: w, y: low + h }, { x: -w, y: low + h }];
      const normal = opening.host?.frame.rotation;
      const vertical = normal && (normal.x || normal.z);
      rings.push(ring.map(({ x, y }) => place(vertical ? { x, y, z: 0 } : { x, y: 0, z: y })));
    }
    return rings;
  };
}
