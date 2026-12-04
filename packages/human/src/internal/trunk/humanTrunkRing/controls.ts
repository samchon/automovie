import type { IAutoMovieHumanArmRootArc, IAutoMovieHumanTrunkAssembly, IAutoMovieHumanTrunkGuides, IAutoMovieHumanTrunkSection } from "@automovie/interface";
import { AutoMovieHumanTrunkAssembly } from "../../../generation/AutoMovieHumanTrunkAssembly";
import { AutoMovieHumanTrunkGuides } from "../../../generation/AutoMovieHumanTrunkGuides";

import { speeds } from "./speeds";

export function controls(
  s: IAutoMovieHumanTrunkSection,
  arc?: IAutoMovieHumanArmRootArc,
): number[] {
  const section: IAutoMovieHumanTrunkSection =
    arc === undefined
      ? s
      : { ...s, anterior: arc.anterior, posterior: arc.posterior };
  const v: number[] = speeds(section, arc);
  const guides: IAutoMovieHumanTrunkAssembly.IGuide[] =
    AutoMovieHumanTrunkGuides.ORDER.map(
      (
        g: IAutoMovieHumanTrunkGuides.Guide,
        j: number,
      ): IAutoMovieHumanTrunkAssembly.IGuide => ({
        knot: AutoMovieHumanTrunkGuides.KNOT[g],
        jet:
          arc !== undefined && j >= 2 && j <= 4
            ? arc.guides[j - 2]!
            : AutoMovieHumanTrunkGuides.jet(g, section),
        speed: v[j]!,
      }),
    );
  const sectors: IAutoMovieHumanTrunkAssembly.Sector[] =
    AutoMovieHumanTrunkGuides.SECTORS.map(
      (
        sector: IAutoMovieHumanTrunkGuides.ISector,
        j: number,
      ): IAutoMovieHumanTrunkAssembly.Sector => {
        if (arc !== undefined && j === 2)
          return arc.front([v[j]!, v[j + 1]!]);
        if (arc !== undefined && j === 3) return arc.back([v[j]!, v[j + 1]!]);

        return AutoMovieHumanTrunkGuides.sector(sector, section, [
          v[j]!,
          v[j + 1]!,
        ]);
      },
    );

  return AutoMovieHumanTrunkAssembly.controls(guides, sectors);
}
