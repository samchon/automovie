import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PET_BOWL_COLORS } from "../pet-bowl/PET_BOWL_COLORS";

type Measure = IObjectPart.Measure;

/** The double wall of a bowl with the air in it, kilograms per cubic metre. Estimated. */
const DOUBLE = 258;

/** A floor bowl that widens to its base, on a rubber ring. */
export function declarePetBowlPart(
  params: AutoMovieArchetypePetBowl.IBowlPartParams,
  reference: AutoMovieArchetypePetBowl.IReference["bowl"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const colors = { ...PET_BOWL_COLORS.bowl, ...params.colors };
  const { height, footHeight: ring, wallThickness: wall, floorThickness: floor } = size;
  const base: Measure = scaled<string>(0.5, size.baseDiameter);
  const opening: Measure = scaled<string>(0.5, size.rimDiameter);
  const bed: Measure = scaled<string>(0.5, size.floorDiameter);
  const tube: Measure = scaled<string>(0.5, ring);
  const round: Measure = scaled<string>(0.5, wall);
  const crest: Measure = sum<string>(opening, round);
  const inside: Measure = sum<string>(ring, floor);
  const shell = { matter: "plastic", color: colors.shell } as const;
  return declareObjectPart({
    kg,
    pieces: {
      foot: {
        matter: "rubber",
        color: colors.foot,
        at: [0, tube, 0],
        shape: { type: "torus", radius: difference<string>(base, tube), tube },
        volume: product<string>(2 * Math.PI * Math.PI, difference<string>(base, tube), tube, tube),
      },
      floor: rodPiece(base, floor, {
        ...shell,
        kgPerM3: DOUBLE,
        at: [0, sum<string>(ring, scaled<string>(0.5, floor)), 0],
        drawing: FIXTURE_DRESSES.disc,
      }),
      wall: turnedPiece(
        [
          { y: 0, radius: base, bore: bed },
          {
            y: difference<string>(height, sum<string>(inside, round)),
            radius: sum<string>(opening, wall),
            bore: opening,
          },
        ],
        { ...shell, kgPerM3: DOUBLE, at: [0, inside, 0] },
      ),
      rim: {
        ...shell,
        at: [0, difference<string>(height, round), 0],
        shape: { type: "torus", radius: crest, tube: round },
        volume: product<string>(2 * Math.PI * Math.PI, crest, round, round),
      },
    },
    sites: {
      rimGrip: {
        at: [0, height, 0],
        surface: { type: "round", radius: crest, thickness: wall },
        matter: "plastic",
      },
      inside: {
        at: [0, inside, 0],
        surface: { type: "round", radius: bed },
        matter: "plastic",
      },
      rest: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: difference<string>(base, tube), thickness: ring },
        matter: "rubber",
      },
    },
  });
}
