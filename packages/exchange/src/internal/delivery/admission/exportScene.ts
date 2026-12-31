import type {
  IAutoMovieExportScene,
  IAutoMovieExportSource,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { stateExportOptions } from "./stateExportOptions";
import { stateExportSource } from "./stateExportSource";

/** State the request and the source of one scene from the scene and its models. */
export function exportScene(
  props: AutoMovieExport.ISceneProps,
): AutoMovieExport.IProps {
  const { scene, models, clips = [], generation }: AutoMovieExport.ISceneProps = props;
  const revision: string = props.request?.revision ??
    [scene.id, ...clips.map(({ id }: IAutoMovieExportSource.IClip): string => id)].join("/");
  const request: IAutoMovieExportScene = {
    type: "scene",
    scene: scene.id,
    ...stateExportOptions(models, props),
    ...props.request,
    revision,
  };
  return {
    request,
    source: stateExportSource({
      revision,
      models,
      scenes: [scene],
      clips,
      ...generation,
    }),
    ...(props.jointMappings === undefined
      ? {}
      : { jointMappings: props.jointMappings }),
  };
}
