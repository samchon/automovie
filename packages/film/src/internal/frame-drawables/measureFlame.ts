import type { IAutoMovieFlameCue, IAutoMovieMesh } from "@automovie/interface";

import { prepareFlameSurface } from "../lighting/prepareFlameSurface";
import type { IFrameDrawable } from "./IFrameDrawable";
import { meshBytes } from "./meshBytes";

/** Measure a flame by the mesh it draws. Its counts are the same in every frame. */
export function measureFlame(
  owner: string,
  cue: IAutoMovieFlameCue,
): IFrameDrawable.IMeasure {
  const mesh: IAutoMovieMesh = prepareFlameSurface(cue).read(0).mesh;
  const vertices: number = mesh.positions.length / 3;
  const triangles: number = (mesh.indices?.length ??
    mesh.positions.length / 3) /
    3;
  return {
    costs: {
      triangles,
      vertices,
      drawCalls: 1,
      geometryBytes: meshBytes(vertices, triangles, 0),
      nodes: 1,
    },
    materials: [{ material: null, owner, cited: `flame "${cue.id}"` }],
    gap: null,
  };
}
