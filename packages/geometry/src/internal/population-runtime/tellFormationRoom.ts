import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationLayout,
} from "@automovie/interface";

import type { TellPopulation } from "./TellPopulation";

/**
 * Tell where a formation's members and its layout's places do not agree. Every
 * member is placed: those past the last place continue the layout.
 */
export function tellFormationRoom(
  formation: IAutoMovieFormationDesign,
  tell: TellPopulation,
): void {
  function measure(
    layout: IAutoMovieFormationLayout,
    count: number,
    path: string,
  ): void {
    if (layout.kind !== "line" && layout.kind !== "column") return;
    const room: number = layout.ranks * layout.files;
    if (count > room)
      tell({
        kind: "range",
        path: `${path}count`,
        message: `Formation "${formation.id}" lays ${count} members in a ${layout.kind} of ${room} places. The others continue it.`,
        value: count,
      });
  }
  const blocks = formation.blocks ?? [];
  if (blocks.length === 0)
    return measure(formation.layout, formation.count, "");
  blocks.forEach(({ layout, count }, index): void =>
    measure(layout, count, `blocks[${index}].`),
  );
  const placed: number = blocks.reduce(
    (sum, { count }): number => sum + count,
    0,
  );
  if (placed !== formation.count)
    tell({
      kind: "range",
      path: "blocks",
      message: `Formation "${formation.id}" has ${formation.count} members and blocks for ${placed}. ` +
        (placed < formation.count ? "The last block takes the others." : "The last places stay empty."),
      value: placed,
    });
}
