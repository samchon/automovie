import type { IAutoMovieHumanTrunkClosure, IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkContext, IAutoMovieHumanTrunkFeatures, IAutoMovieHumanTrunkInputs, IAutoMovieHumanTrunkKeys, IAutoMovieHumanTrunkState, IAutoMovieLoftRelief } from "@automovie/interface";
import { humanTrunkClosureGirthAt } from "./humanTrunkClosureGirthAt";
import { humanTrunkClosureOptional } from "./humanTrunkClosureOptional";
import { humanTrunkFeaturesBreasts } from "../trunk-features/humanTrunkFeaturesBreasts";
import { humanTrunkFeaturesButtocks } from "../trunk-features/humanTrunkFeaturesButtocks";
import { humanTrunkFeaturesScapulae } from "../trunk-features/humanTrunkFeaturesScapulae";
import { humanTrunkKeysHeights } from "../trunk-keys/humanTrunkKeysHeights";
import { humanTrunkKeysSites } from "../trunk-keys/humanTrunkKeysSites";
import { humanTrunkSolveBisect } from "../trunk-solve/humanTrunkSolveBisect";
import { humanTrunkTapesSolve } from "../trunk-tapes/humanTrunkTapesSolve";


/**
 * Close every tape at its site on its own section.
 *
 * @param ctx The context.
 * @param st The state, whose widths are moved.
 */
export function humanTrunkClosureTapes(
  ctx: IAutoMovieHumanTrunkContext,
  st: IAutoMovieHumanTrunkState,
): void {
  const inputs: IAutoMovieHumanTrunkInputs = ctx.fixed.inputs;
  const h: IAutoMovieHumanTrunkKeys.Heights = humanTrunkKeysHeights(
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
    st.widths[name] = humanTrunkTapesSolve(
      tape,
      (w: number): number => {
        st.widths[name] = w;

        return humanTrunkClosureGirthAt(ctx, st, y, reliefs);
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
      humanTrunkKeysSites(ctx, st, col);

    return [
      ...humanTrunkClosureOptional("trunk.breast", (): IAutoMovieLoftRelief[] =>
        humanTrunkFeaturesBreasts(col, sites),
      ),
      ...humanTrunkClosureOptional("trunk.scapula", (): IAutoMovieLoftRelief[] =>
        humanTrunkFeaturesScapulae(col, sites),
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
  if (inputs.female && inputs.chest > humanTrunkClosureGirthAt(ctx, st, h.bust, chest))
    st.projection = humanTrunkSolveBisect(
      0,
      inputs.chest / (2 * Math.PI),
      (p: number): number => {
        st.projection = p;

        return humanTrunkClosureGirthAt(ctx, st, h.bust, chest) - inputs.chest;
      },
      1,
    );
  close(
    "buttock",
    inputs.hip,
    ctx.buttock,
    (col: IAutoMovieHumanTrunkColumn.IColumn): IAutoMovieLoftRelief[] =>
      humanTrunkClosureOptional("trunk.buttock", (): IAutoMovieLoftRelief[] =>
        humanTrunkFeaturesButtocks(
          col,
          humanTrunkKeysSites(ctx, st, col),
        ),
      ),
  );
}
