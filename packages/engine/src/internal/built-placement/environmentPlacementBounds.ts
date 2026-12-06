import type {
  IAutoMovieBuiltEnvironmentPlacementBounds,
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementBounds,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { environmentElementPartBounds } from "./environmentElementPartBounds";
import { resolvePlacementBody } from "./resolvePlacementBody";

export function environmentPlacementBounds(
  props: IAutoMovieBuiltEnvironmentPlacementBounds.IProps,
): IAutoMovieBuiltPlacementBounds | null {
  const body: IAutoMovieBuiltPlacementBody | null = resolvePlacementBody(
    {
      environment: props.environment,
      target: props.target,
      parts: (elementId: string): IAutoMovieSubjectBox[] | null =>
        environmentElementPartBounds(props.environment, elementId),
    },
  );
  return body === null ? null : body.bounds;
}
