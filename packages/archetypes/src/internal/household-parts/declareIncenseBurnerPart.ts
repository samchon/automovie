import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { RITUAL_PROPS_COLORS } from "../ritual-props/RITUAL_PROPS_COLORS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** Density of cast bronze, kilograms per cubic metre. */
const BRONZE: number = 8700;

/** The bearings of the feet, degrees. */
const FEET = { footA: 0, footB: 120, footC: 240 } as const;

/** A bronze bowl on three feet, filled with ash where a stick is planted. */
export function declareIncenseBurnerPart(
  params: AutoMovieArchetypeRitualProps.IIncenseBurnerPartParams,
  reference: (typeof AutoMovieArchetypeRitualProps.REFERENCE)["incenseBurner"],
  stock: AutoMovieArchetypeRitualProps.IBurnerBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const form = { ...stock, ...params.build };
  const colors = { ...RITUAL_PROPS_COLORS, ...params.colors };
  const { diameter, wallThickness: wall, footHeight, ashDepth } = size;
  const radius: Measure = scaled<string>(0.5, diameter);
  const floorTop: Measure = sum<string>(footHeight, size.floorThickness);
  const ashTop: Measure = sum<string>(floorTop, ashDepth);
  const top: Measure = sum<string>(footHeight, size.height);
  const inner = (share: number): Measure => difference<string>(scaled<string>(share, radius), wall);
  const inAsh = (up: number): Measure => sum<string>(floorTop, scaled<string>(up, ashDepth));
  const toRim = (up: number): Measure =>
    sum<string>(scaled<string>(1 - up, ashTop), scaled<string>(up, top));
  const bronze = { matter: "steel", kgPerM3: BRONZE, color: colors.bowl } as const;
  const [first, second, ...others] = [
    ...form.body.map(({ at, radius: share }) => ({ y: inAsh(at), share })),
    ...form.mouth.map(({ at, radius: share }) => ({ y: toRim(at), share })),
  ].map(({ y, share }) => ({ y, radius: scaled<string>(share, radius), bore: inner(share) }));
  const [low, next, ...rest] = form.body.map(({ at, radius: share }) => ({
    y: inAsh(at),
    radius: inner(share),
  }));
  const foot: Measure = scaled<string>(form.body[0]!.radius, radius);
  const ring: Measure = scaled<string>(form.feet, radius);
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        floor: rodPiece(foot, size.floorThickness, {
          ...bronze,
          at: [0, scaled<string>(0.5, sum<string>(footHeight, floorTop)), 0],
        }),
        wall: turnedPiece([first!, second!, ...others], bronze),
        ash: turnedPiece([low!, next!, ...rest], {
          matter: "stone",
          kgPerM3: form.ash * BRONZE,
          color: colors.ash,
        }),
        ...Object.fromEntries(
          Object.entries(FEET).map(([name, bearing]) => [
            name,
            rodPiece(scaled<string>(0.5, size.footDiameter), footHeight, {
              ...bronze,
              at: [
                MEASURE.times(MEASURE.cosine(bearing), ring),
                scaled<string>(0.5, footHeight),
                MEASURE.times(scaled<string>(-1, MEASURE.sine(bearing)), ring),
              ],
            }),
          ]),
        ),
      },
      [PROP_DETAILS.incenseBurner[1]!, [/^floor$/, FIXTURE_DRESSES.disc]],
    ),
    sites: {
      ashMount: {
        at: [0, ashTop, 0],
        surface: { type: "round", radius: inner(form.body.at(-1)!.radius) },
        depth: ashDepth,
        matter: "stone",
      },
    },
  });
}
