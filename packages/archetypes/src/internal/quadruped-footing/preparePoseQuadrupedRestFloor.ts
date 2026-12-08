import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import type { QuadrupedRestFloorPartFloor } from "./QuadrupedRestFloorPartFloor";
import { prepareQuadrupedRestFloor } from "./prepareQuadrupedRestFloor";

/** Prepare indexed floor readers. Only a declared span changes its geometry. */
export function preparePoseQuadrupedRestFloor(
  source: Pick<AutoMovieArchetype, "parts" | "convexCells"> & {
    readonly spans: readonly Pick<AutoMovieArchetypeSpan.ISpan, "id">[];
  },
  parts: readonly IAutoMovieModelPart[] = source.parts,
): readonly QuadrupedRestFloorPartFloor[] {
  const flexible: ReadonlySet<string> = new Set(
    source.spans.map(
      (span: Pick<AutoMovieArchetypeSpan.ISpan, "id">): string => span.id,
    ),
  );
  return parts.map((part: IAutoMovieModelPart): QuadrupedRestFloorPartFloor => {
    if (flexible.has(part.id))
      return (
        current: IAutoMovieModelPart,
        transform: IAutoMovieTransform | null,
      ): number => prepareQuadrupedRestFloor(current)(transform);
    const lowest: ReturnType<typeof prepareQuadrupedRestFloor> = prepareQuadrupedRestFloor(part, source.convexCells);
    return (
      _current: IAutoMovieModelPart,
      transform: IAutoMovieTransform | null,
    ): number => lowest(transform);
  });
}
