import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { turnedPiece } from "../object-parts/turnedPiece";
import { RITUAL_PROPS_COLORS } from "../ritual-props/RITUAL_PROPS_COLORS";

type Measure = IObjectPart.Measure;
type Ring = { readonly at: Measure; readonly radius: number };

/** Density of a cover filled with loose hulls, kilograms per cubic metre. Estimated. */
const FILLING: number = 128;

/** A round cushion of two panels, with the side that bulges between them and their piping. */
export function declareMeditationCushionPart(
  params: AutoMovieArchetypeRitualProps.IMeditationCushionPartParams,
  reference: (typeof AutoMovieArchetypeRitualProps.REFERENCE)["meditationCushion"],
  stock: AutoMovieArchetypeRitualProps.ICushionBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const form = { ...stock, ...params.build };
  const colors = { ...RITUAL_PROPS_COLORS, ...params.colors };
  const { diameter, height } = size;
  const edge: Measure = scaled<string>(scaled<never>(0.5, form.panel.at(-1)!.radius), diameter);
  const mirrored = (rings: readonly Ring[]): readonly Ring[] =>
    rings.map(({ at, radius }) => ({ at: difference<string>(1, at), radius })).reverse();
  const outline = (rings: readonly Ring[], bore: Measure): Parameters<typeof turnedPiece>[0] => {
    const [first, second, ...others] = rings.map(({ at, radius }) => ({
      y: scaled<string>(at, height),
      radius: scaled<string>(scaled<never>(0.5, radius), diameter),
      bore,
    }));
    return [first!, second!, ...others];
  };
  // The cord sewn round the edge of a panel.
  const piping = (rings: readonly Ring[]): IObjectPart.IPiece =>
    turnedPiece(outline(rings, edge), {
      matter: "fabric",
      color: colors.piping,
      drawn: true,
      drawing: ROUND_DRESSES.easedRing,
    });
  // The largest square whose corners lie on the round face.
  const seat: Measure = scaled<string>(scaled<never>(Math.SQRT1_2, form.panel[0]!.radius), diameter);
  return declareObjectPart({
    kg,
    pieces: {
      body: turnedPiece(outline([...form.panel, ...form.side, ...mirrored(form.panel)], 0), {
        matter: "fabric",
        kgPerM3: FILLING,
        yields: params.squeeze,
        color: colors.cloth,
      }),
      lowerPiping: piping(form.piping),
      upperPiping: piping(mirrored(form.piping)),
    },
    sites: {
      seat: {
        at: [0, height, scaled<string>(0.5, seat)],
        surface: {
          type: "rectangle",
          width: seat,
          depth: seat,
          frame: {
            position: { x: 0, y: 0, z: scaled<string>(-0.5, seat) },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        matter: "fabric",
      },
    },
  });
}
