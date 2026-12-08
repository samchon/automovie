import type {
  IAutoMovieConstructionState,
  IAutoMovieLoftChain,
  IAutoMovieSolidBody,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidMeshTessellate } from "../../geometry/AutoMovieEngineSolidMeshTessellate";
import { AutoMovieEngineSolidMeshWrite } from "../../geometry/AutoMovieEngineSolidMeshWrite";
import { closeConstructionSkinOwnedPoint } from "./closeConstructionSkinOwnedPoint";

export function closeConstructionSkin(
  body: IAutoMovieSolidBody.IBody,
  state: IAutoMovieConstructionState.IState,
  open: readonly (readonly IAutoMovieSolidMesh.IOpen[])[],
): void {
  const chainOf: Map<IAutoMovieSolidSurface, IAutoMovieLoftChain> = new Map(
    state.chainSurfaces.map(
      (
        s: IAutoMovieSolidSurface,
        i: number,
      ): [IAutoMovieSolidSurface, IAutoMovieLoftChain] => [
        s,
        state.chainList[i]!,
      ],
    ),
  );
  body.faces.forEach((f: IAutoMovieSolidBody.IFace, i: number): void => {
    const chain: IAutoMovieLoftChain | undefined = chainOf.get(f.surface);
    if (chain === undefined) return;
    const first: number = chain.layers[0]!.y;
    const last: number = chain.layers[chain.layers.length - 1]!.y;
    for (const boundary of open[i] ?? []) {
      const cycle: number[] = boundary.vertices;
      const end: "bottom" | "top" | null = boundary.end;
      if (cycle.length === 0 || end === null) continue;
      const pole: IAutoMovieLoftChain["pole"] =
        chain.pole?.end === end
          ? chain.pole
          : chain.opposite?.end === end
            ? chain.opposite
            : undefined;
      if (pole === undefined) continue;
      const station: number =
        pole.source?.station ?? (end === "bottom" ? first : last);
      const point: [number, number, number] =
        pole.source === undefined
          ? pole.point
          : closeConstructionSkinOwnedPoint(f.surface, station);
      const owner: number = AutoMovieEngineSolidMeshWrite.owner(body.mesh, f.surface);
      const apex: number = AutoMovieEngineSolidMeshWrite.vertex(
        body.mesh,
        point,
        owner,
        station,
        0,
      );
      const fan: [number, number, number][] = cycle.map(
        (v: number, k: number): [number, number, number] => [
          v,
          cycle[(k + 1) % cycle.length]!,
          apex,
        ],
      );
      AutoMovieEngineSolidMeshTessellate.close(
        body.mesh,
        fan,
        f.surface,
        f.inverted === true,
      );
    }
  });
}
