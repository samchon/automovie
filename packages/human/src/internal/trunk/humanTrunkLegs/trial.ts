import type { IAutoMovieHumanSourceDefinition, IAutoMovieHumanTrunkLegs, IAutoMovieHumanTrunkSectionFamily, IAutoMovieHumanTrunkTape, IAutoMovieHumanTrunkViews } from "@automovie/interface";
import { AutoMovieHumanGlutealCut } from "../../../generation/AutoMovieHumanGlutealCut";
import { AutoMovieHumanTrunkTape } from "../../../generation/AutoMovieHumanTrunkTape";
import { AutoMovieHumanTrunkViewPart } from "../../../generation/AutoMovieHumanTrunkViewPart";

import { pair } from "./pair";

export function trial(
  input: IAutoMovieHumanTrunkLegs.IInput,
  site: IAutoMovieHumanTrunkViews.ISite,
  shoulder: number,
  sections: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane>,
): NonNullable<IAutoMovieHumanTrunkTape.IInput["parents"]> {
  const parent: IAutoMovieHumanSourceDefinition =
    AutoMovieHumanTrunkViewPart.define(
      {
        ...input.views,
        sites: input.views.sites.map(
          (
            row: IAutoMovieHumanTrunkViews.ISite,
          ): IAutoMovieHumanTrunkViews.ISite =>
            row.site === site.site
              ? { ...row, fullness: { type: "shoulder", shoulder } }
              : row,
        ),
      },
      input.top,
      sections,
    );
  const legs: IAutoMovieHumanTrunkLegs.IInput["legs"] = pair(input, parent);
  return (["left", "right"] as const).map(
    (
      side: "left" | "right",
    ): NonNullable<IAutoMovieHumanTrunkTape.IInput["parents"]>[number] => {
      const leg: IAutoMovieHumanSourceDefinition | undefined = legs?.[side];
      return AutoMovieHumanTrunkTape.parent(
        leg?.part?.name ?? `leg.${side}`,
        leg?.part === undefined || leg.part === null
          ? {
              success: false,
              reason: `The coupled leg original is unavailable: ${JSON.stringify(leg?.diagnostics ?? [])}`,
            }
          : AutoMovieHumanGlutealCut.records(
              leg.part,
              site.y,
              AutoMovieHumanTrunkTape.PHASES,
            ),
      );
    },
  );
}
