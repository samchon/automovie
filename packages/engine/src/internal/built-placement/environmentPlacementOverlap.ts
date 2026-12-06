import type {
  IAutoMovieBuiltEnvironmentPlacementOverlap,
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementOverlapResult,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { AutoMovieEngineProp } from "../../film/AutoMovieEngineProp";
import { environmentElementPartBounds } from "./environmentElementPartBounds";
import { resolvePlacementBody } from "./resolvePlacementBody";

export function environmentPlacementOverlap(
  props: IAutoMovieBuiltEnvironmentPlacementOverlap.IProps,
): IAutoMovieBuiltPlacementOverlapResult {
  function parts(elementId: string): IAutoMovieSubjectBox[] | null {
    return environmentElementPartBounds(props.environment, elementId);
  }
  const left: IAutoMovieBuiltPlacementBody | null = resolvePlacementBody(
    {
      environment: props.environment,
      target: props.left,
      parts,
    },
  );
  const right: IAutoMovieBuiltPlacementBody | null = resolvePlacementBody(
    {
      environment: props.environment,
      target: props.right,
      parts,
    },
  );
  const unresolved: ("left" | "right")[] = [];
  if (left === null) unresolved.push("left");
  if (right === null) unresolved.push("right");
  return {
    status:
      left === null || right === null
        ? "unresolved"
        : left.solids.some((leftPart: IAutoMovieSubjectBox): boolean =>
              right.solids.some((rightPart: IAutoMovieSubjectBox): boolean =>
                AutoMovieEngineProp.propBoundsOverlap(leftPart, rightPart),
              ),
            )
          ? "overlapping"
          : "separate",
    unresolved,
    leftBasis: left?.bounds.basis ?? null,
    rightBasis: right?.bounds.basis ?? null,
  };
}
