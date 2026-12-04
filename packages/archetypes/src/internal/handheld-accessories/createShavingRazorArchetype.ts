import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as GroomingPropDraw from "./GroomingPropDraw";

import { AutoMovieArchetypeShavingRazor } from "../../props/AutoMovieArchetypeShavingRazor";

/** Build a razor with the handle at Z zero and cartridge toward `+Z`. */
export function createShavingRazorArchetype(
  params: AutoMovieArchetypeShavingRazor.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShavingRazor.Affordance,
  AutoMovieArchetypeShavingRazor.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof GroomingPropDraw.prepare<AutoMovieArchetypeShavingRazor.Affordance>
  > = GroomingPropDraw.prepare<AutoMovieArchetypeShavingRazor.Affordance>(
    "razor",
    params,
    seed,
  );
  const length: number = d.length!;
  const width: number = d.width!;

  GroomingPropDraw.addHead(
    builder,
    {
      length,
      width,
      head: GroomingPropDraw.CARTRIDGE.depth,
      across: GroomingPropDraw.CARTRIDGE.width,
    },
    { handle: "#2c2f33", head: "#b9bcc0" },
  );
  return builder.build(d.mass!);
}
