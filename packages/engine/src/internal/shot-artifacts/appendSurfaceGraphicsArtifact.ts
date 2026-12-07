import type {
  IAutoMovieSceneNode,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { IAppendSurfaceGraphicsArtifactCameras } from "./IAppendSurfaceGraphicsArtifactCameras";
import type { SurfaceGraphicModel } from "./SurfaceGraphicModel";
import { appendSurface } from "./appendSurface";
import { appendSurfaceGraphicArtifact } from "./appendSurfaceGraphicArtifact";

/**
 * Check shot-local surface graphic tracks, appending findings under
 * `$input.surfaceGraphics`.
 *
 * Structurally, every track names a staged node and a surface id, no node and
 * surface pair repeats, its keys open at zero and strictly increase inside [0,
 * duration), and every graphic is in range. When the model registry is
 * supplied, each surface must also be a `surface` affordance of the node's
 * registered model with positive finite `width` and `depth`. An articulated
 * surface must resolve to one rigid carrier. An omitted registry is the structural
 * shot artifact boundary. When `fonts` is supplied, every text layer must name
 * one of its ids; when `cameras` is supplied, every feed layer must name one of
 * its ids other than the shot's own camera.
 */
export function appendSurfaceGraphicsArtifact(
  tracks: readonly IAutoMovieSurfaceGraphicTrack[] | undefined,
  sceneNodes: readonly Pick<IAutoMovieSceneNode, "id" | "model">[],
  duration: number,
  collector: IAutoMovieViolationCollector,
  models?: readonly SurfaceGraphicModel[],
  fonts?: ReadonlySet<string>,
  cameras?: IAppendSurfaceGraphicsArtifactCameras,
): void {
  const root: string = "$input.surfaceGraphics";
  if (tracks === undefined || tracks.length === 0) return;

  const nodes: Map<string, string> = new Map(
    sceneNodes.map(
      (node: Pick<IAutoMovieSceneNode, "id" | "model">): [string, string] => [
        node.id,
        node.model,
      ],
    ),
  );
  const registry: Map<string, SurfaceGraphicModel> | undefined =
    models === undefined
      ? undefined
      : new Map(
          models.map(
            (model: SurfaceGraphicModel): [string, SurfaceGraphicModel] => [
              model.id,
              model,
            ],
          ),
        );
  const targets: Set<string> = new Set();

  tracks.forEach(
    (track: IAutoMovieSurfaceGraphicTrack, index: number): void => {
      const path: string = `${root}[${index}]`;
      const modelId: string | undefined = nodes.get(track.node);
      if (modelId === undefined)
        collector.push(
          "type",
          `${path}.node`,
          "must name a staged prop node",
          track.node,
        );
      const pair: string = JSON.stringify([track.node, track.surface]);
      if (targets.has(pair))
        collector.push(
          "type",
          `${path}.surface`,
          "one surface graphic track per node and surface",
          track.surface,
        );
      targets.add(pair);
      if (modelId !== undefined && registry !== undefined)
        appendSurface(
          registry.get(modelId),
          modelId,
          track.surface,
          `${path}.surface`,
          collector,
        );

      const keysPath: string = `${path}.keys`;
      if (track.keys.length === 0)
        collector.push(
          "type",
          keysPath,
          "must start with a key at shot time zero",
          track.keys.length,
        );
      let previous: number = -Infinity;
      track.keys.forEach(
        (
          key: IAutoMovieSurfaceGraphicTrack["keys"][number],
          keyIndex: number,
        ): void => {
          const keyPath: string = `${keysPath}[${keyIndex}]`;
          const time: number = key.time;
          if (
            (keyIndex === 0 && time !== 0) ||
            time <= previous ||
            time < 0 ||
            time >= duration
          )
            collector.push(
              "range",
              `${keyPath}.time`,
              "first time must be zero and times must strictly increase within [0, duration)",
              time,
            );
          else previous = time;
          appendSurfaceGraphicArtifact(
            key.graphic,
            `${keyPath}.graphic`,
            collector,
            {
              fonts,
              ...(cameras === undefined
                ? {}
                : {
                    cameras: cameras.ids,
                    ...(cameras.shot === undefined
                      ? {}
                      : { camera: cameras.shot }),
                  }),
            },
          );
        },
      );
    },
  );
}
