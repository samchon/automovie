import type { IAutoMovieHumanTrunkClosure, IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkKeys, IAutoMovieHumanTrunkState, IAutoMovieLoftRelief } from "@automovie/interface";
import { AutoMovieHumanTrunkFeatures } from "../../../generation/AutoMovieHumanTrunkFeatures";
import { AutoMovieHumanTrunkKeys } from "../../../generation/AutoMovieHumanTrunkKeys";
import { AutoMovieHumanTrunkSolve } from "../../../generation/AutoMovieHumanTrunkSolve";
import { AutoMovieHumanTrunkTapes } from "../../../generation/AutoMovieHumanTrunkTapes";

import { girthAt } from "./girthAt";
import { optional } from "./optional";

export function tapes(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): void {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  const h: IAutoMovieHumanTrunkKeys.Heights = AutoMovieHumanTrunkKeys.heights(
    ctx,
    st,
  );
  const none: IAutoMovieHumanTrunkClosure.Reliefs =
    (): IAutoMovieLoftRelief[] => [];
  function close(
    name: keyof IAutoMovieHumanTrunkState["widths"],
    tape: number,
    y: number,
    reliefs: IAutoMovieHumanTrunkClosure.Reliefs,
  ): void {
    st.widths[name] = AutoMovieHumanTrunkTapes.solve(
      tape,
      (w: number): number => {
        st.widths[name] = w;

        return girthAt(ctx, st, y, reliefs);
      },
      st.widths[name],
    );
  }

  close("waist", inputs.waist, h.waist, none);
  close("highHip", inputs.highHip, h.highHip, none);
  close("fold", inputs.underbust, h.fold, none);

  // The chest tape passes over the breasts and the blades, both standing on
  // the wall, which a man's chest tape measures whole. A woman's wall at the
  // bust row is the thorax the underbust tape closes at the fold, carried
  // up: the size of the breasts is the chest tape's excess over the
  // underbust (EN 13402-3 sizes a bra by those two girths), so the breasts
  // close all of that excess. The tape bridges between the bust points, so
  // the domes' projection is what their hull adds that excess with, not the
  // excess spread round the torso.
  function chest(
    col: IAutoMovieHumanTrunkColumn.IColumn,
  ): IAutoMovieLoftRelief[] {
    const sites: IAutoMovieHumanTrunkFeatures.ISites =
      AutoMovieHumanTrunkKeys.sites(ctx, st, col);

    return [
      ...optional("trunk.breast", (): IAutoMovieLoftRelief[] =>
        AutoMovieHumanTrunkFeatures.breasts(col, sites),
      ),
      ...optional("trunk.scapula", (): IAutoMovieLoftRelief[] =>
        AutoMovieHumanTrunkFeatures.scapulae(col, sites),
      ),
    ];
  }
  const wall: number = inputs.underbust;
  st.projection = 0;
  close(
    "bust",
    inputs.female ? Math.min(inputs.chest, wall) : inputs.chest,
    h.bust,
    chest,
  );
  if (inputs.female && inputs.chest > girthAt(ctx, st, h.bust, chest))
    st.projection = AutoMovieHumanTrunkSolve.bisect(
      0,
      inputs.chest / (2 * Math.PI),
      (p: number): number => {
        st.projection = p;

        return girthAt(ctx, st, h.bust, chest) - inputs.chest;
      },
      1,
    );
  close(
    "buttock",
    inputs.hip,
    ctx.buttock,
    (col: IAutoMovieHumanTrunkColumn.IColumn): IAutoMovieLoftRelief[] =>
      optional("trunk.buttock", (): IAutoMovieLoftRelief[] =>
        AutoMovieHumanTrunkFeatures.buttocks(
          col,
          AutoMovieHumanTrunkKeys.sites(ctx, st, col),
        ),
      ),
  );
}
