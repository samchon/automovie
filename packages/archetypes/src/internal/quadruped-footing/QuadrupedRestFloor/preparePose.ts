import type { IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpan } from "../../../core/AutoMovieArchetypeSpan";

import type { PartFloor } from "./PartFloor";
import { prepare } from "./prepare";

/** Prepare indexed floor readers. Only a declared span changes its geometry. */
export function preparePose(
  source: Pick<AutoMovieArchetype, "parts" | "convexCells" | "spans">,
  parts: readonly IAutoMovieModelPart[] = source.parts,
): readonly PartFloor[] {
  const flexible: ReadonlySet<string> = new Set(
    source.spans.map((span: AutoMovieArchetypeSpan.ISpan): string => span.id),
  );
  return parts.map((part: IAutoMovieModelPart): PartFloor => {
    if (flexible.has(part.id))
      return (
        current: IAutoMovieModelPart,
        transform: IAutoMovieTransform | null,
      ): number => prepare(current)(transform);
    const lowest: ReturnType<typeof prepare> = prepare(part, source.convexCells);
    return (
      _current: IAutoMovieModelPart,
      transform: IAutoMovieTransform | null,
    ): number => lowest(transform);
  });
}
