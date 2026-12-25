import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionProfileBody,
} from "../../geometry/construction/IAutoMovieConstructionProfileBody";
import { AutoMovieGeometrySolidBodyMerge } from "../../geometry/solid/AutoMovieGeometrySolidBodyMerge";
import { AutoMovieGeometrySolidMeshConstraints } from "../../geometry/solid/AutoMovieGeometrySolidMeshConstraints";
import { AutoMovieGeometrySolidMeshTessellate } from "../../geometry/solid/AutoMovieGeometrySolidMeshTessellate";
import { AutoMovieGeometrySolidMeshWrite } from "../../geometry/solid/AutoMovieGeometrySolidMeshWrite";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

export function constructionProfileSkin(
  body: IAutoMovieSolidBody.IBody,
  ends: readonly IAutoMovieConstructionProfileBody.IEnd[],
  open: readonly (readonly IAutoMovieSolidMesh.IOpen[])[],
  report: (
    node: string,
    contract: string,
    detail: string,
    findings?: IAutoMovieConstructionDiagnostic["findings"],
  ) => void,
): void {
  if (ends.length === 0) return;
  const pairs: Set<string>[] = open.map(
    (list: readonly IAutoMovieSolidMesh.IOpen[]): Set<string> => {
      const edges: Set<string> = new Set();
      for (const boundary of list)
        for (let k: number = 0; k < boundary.vertices.length; k++)
          edges.add(
            AutoMovieGeometrySolidMeshConstraints.pairKey(
              boundary.vertices[k]!,
              boundary.vertices[(k + 1) % boundary.vertices.length]!,
            ),
          );
      return edges;
    },
  );
  for (const end of ends) {
    const first: number = Math.min(end.station, end.regular);
    const last: number = Math.max(end.station, end.regular);
    const faces: Set<number> = new Set(
      end.checks.map((arc: (typeof end.checks)[number]): number => arc.face),
    );
    if (
      [...faces].some((face: number): boolean =>
        body.faces[face]!.cycles.some(
          (cut: (typeof body.faces)[number]["cycles"][number]): boolean =>
            cut.chart.some(
              (p: AutoMovieVector2Tuple, i: number): boolean =>
                Math.min(p[0], cut.chart[(i + 1) % cut.chart.length]![0]) <=
                  last &&
                Math.max(p[0], cut.chart[(i + 1) % cut.chart.length]![0]) >=
                  first,
            ),
        ),
      )
    ) {
      report(
        end.surface.name,
        "profile pole",
        "A cut runs through the tip, where the profile closes to a point and has no direction round it. Move the cut or the tip, so that the cut passes beside it.",
      );
      continue;
    }
    const kept: boolean[] = [];
    for (const arc of end.checks) {
      const result = AutoMovieGeometrySolidBodyMerge.kept(
        body.faces[arc.face]!,
        end.station,
        arc.phase,
      );
      if (!result.success) {
        for (const error of result.errors)
          report(end.surface.name, "profile pole", error.reason, [error]);
        break;
      }
      kept.push(result.value);
    }
    if (kept.length !== end.checks.length) continue;
    if (kept.every((value: boolean): boolean => !value)) continue;
    if (
      !kept.every(Boolean) ||
      end.checks.some(
        (arc: (typeof end.checks)[number]): boolean =>
          !pairs[arc.face]?.has(
            AutoMovieGeometrySolidMeshConstraints.pairKey(arc.from, arc.to),
          ),
      )
    ) {
      report(
        end.surface.name,
        "profile pole",
        "The actual collapsed tip has no complete retained source ring in the drawn faces.",
      );
      continue;
    }
    const point = end.surface.point?.(end.station, 0);
    if (point === undefined) {
      report(
        end.surface.name,
        "profile pole",
        "The original tip has no Point0.",
      );
      continue;
    }
    if (!point.success) {
      for (const error of point.errors)
        report(end.surface.name, "profile pole", error.reason, [error]);
      continue;
    }
    const owner: number = AutoMovieGeometrySolidMeshWrite.owner(
      body.mesh,
      end.surface,
    );
    const apex: number = AutoMovieGeometrySolidMeshWrite.vertex(
      body.mesh,
      point.value,
      owner,
      end.station,
      0,
    );
    const triangles: AutoMovieVector3Tuple[] = end.vertices.map(
      (id: number, k: number): AutoMovieVector3Tuple => [
        id,
        end.vertices[(k + 1) % end.vertices.length]!,
        apex,
      ],
    );
    AutoMovieGeometrySolidMeshTessellate.close(
      body.mesh,
      triangles,
      end.surface,
      false,
    );
  }
}
