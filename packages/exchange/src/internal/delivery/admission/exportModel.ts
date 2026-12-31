import type {
  IAutoMovieExportModel,
  IAutoMovieExportSource,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { stateExportOptions } from "./stateExportOptions";
import { stateExportSource } from "./stateExportSource";

/** State the request and the source of one model from the model itself. */
export function exportModel(
  props: AutoMovieExport.IModelProps,
): AutoMovieExport.IProps {
  const { model, clips = [], generation }: AutoMovieExport.IModelProps = props;
  const revision: string = props.request?.revision ??
    [model.id, ...clips.map(({ id }: IAutoMovieExportSource.IClip): string => id)].join("/");
  const request: IAutoMovieExportModel = {
    type: "model",
    model: model.id,
    ...stateExportOptions([model], props),
    ...props.request,
    revision,
  };
  return {
    request,
    source: stateExportSource({
      revision,
      models: [model],
      scenes: [],
      clips,
      ...generation,
    }),
    ...(props.jointMapping === undefined
      ? {}
      : { jointMappings: { [model.id]: props.jointMapping } }),
  };
}
