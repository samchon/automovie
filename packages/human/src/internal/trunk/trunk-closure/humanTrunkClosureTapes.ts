import type {
  IAutoMovieHumanTrunkClosure,
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkContext,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieHumanTrunkInputs,
  IAutoMovieHumanTrunkKeys,
  IAutoMovieHumanTrunkSection,
  IAutoMovieHumanTrunkState,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkFeaturesBaseSurface } from "../trunk-features/humanTrunkFeaturesBaseSurface";
import { humanTrunkFeaturesBreasts } from "../trunk-features/humanTrunkFeaturesBreasts";
import { humanTrunkFeaturesButtocks } from "../trunk-features/humanTrunkFeaturesButtocks";
import { humanTrunkFeaturesScapulae } from "../trunk-features/humanTrunkFeaturesScapulae";
import { humanTrunkKeysColumn } from "../trunk-keys/humanTrunkKeysColumn";
import { humanTrunkKeysHeights } from "../trunk-keys/humanTrunkKeysHeights";
import { humanTrunkKeysSites } from "../trunk-keys/humanTrunkKeysSites";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { humanTrunkSolveBisect } from "../trunk-solve/humanTrunkSolveBisect";
import { humanTrunkTapesHull } from "../trunk-tapes/humanTrunkTapesHull";
import { humanTrunkTapesPoints } from "../trunk-tapes/humanTrunkTapesPoints";
import { humanTrunkTapesSolve } from "../trunk-tapes/humanTrunkTapesSolve";
import { humanTrunkClosureGirthAt } from "./humanTrunkClosureGirthAt";
import { humanTrunkClosureOptional } from "./humanTrunkClosureOptional";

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
  const h: IAutoMovieHumanTrunkKeys.Heights = humanTrunkKeysHeights(ctx, st);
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
  // A zero projection gives every dome control zero height. Only the
  // shoulder blades change the tape while the wall width is being fitted.
  function blades(
    col: IAutoMovieHumanTrunkColumn.IColumn,
    sites: IAutoMovieHumanTrunkFeatures.ISites,
  ): IAutoMovieLoftRelief[] {
    return humanTrunkClosureOptional("trunk.scapula", (): IAutoMovieLoftRelief[] =>
      humanTrunkFeaturesScapulae(col, sites),
    );
  }
  st.projection = 0;
  close(
    "bust",
    inputs.female ? Math.min(inputs.chest, inputs.underbust) : inputs.chest,
    h.bust,
    (col: IAutoMovieHumanTrunkColumn.IColumn): IAutoMovieLoftRelief[] =>
      blades(col, humanTrunkKeysSites(ctx, st, col)),
  );
  if (inputs.female) {
    // Projection moves the domes alone. Keep the same wall and scapulae
    // for every trial, adding displacements in their original order.
    const col: IAutoMovieHumanTrunkColumn.IColumn = humanTrunkKeysColumn(ctx, st);
    const sites: IAutoMovieHumanTrunkFeatures.ISites = humanTrunkKeysSites(ctx, st, col);
    const base = humanTrunkFeaturesBaseSurface(col);
    const back: IAutoMovieLoftRelief[] = blades(col, sites);
    const section: IAutoMovieHumanTrunkSection = col.at(h.bust);
    const controls: number[] = humanTrunkRingControls(section);
    function girth(reliefs: IAutoMovieLoftRelief[]): number {
      return humanTrunkTapesHull(humanTrunkTapesPoints(section, reliefs, undefined, controls));
    }
    if (inputs.chest > girth(back))
      st.projection = humanTrunkSolveBisect(
        0,
        inputs.chest / (2 * Math.PI),
        (projection: number): number => {
          const front: IAutoMovieLoftRelief[] = humanTrunkClosureOptional(
            "trunk.breast",
            (): IAutoMovieLoftRelief[] =>
              humanTrunkFeaturesBreasts(col, { ...sites, projection }, undefined, controls, base),
          );
          return girth([...front, ...back]) - inputs.chest;
        },
        1,
      );
  }
  close(
    "buttock",
    inputs.hip,
    ctx.buttock,
    (col: IAutoMovieHumanTrunkColumn.IColumn): IAutoMovieLoftRelief[] =>
      humanTrunkClosureOptional("trunk.buttock", (): IAutoMovieLoftRelief[] => {
        const sites: IAutoMovieHumanTrunkFeatures.ISites = humanTrunkKeysSites(ctx, st, col);
        // The gluteal dome adds nothing when the base already reaches the tape.
        return sites.buttockProjection <= 0 ? [] : humanTrunkFeaturesButtocks(col, sites);
      }),
  );
}
