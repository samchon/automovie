import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";
import { MEASURE } from "../authored-measures/MEASURE";
import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { LIGHT_COLORS } from "../practical-lighting/LIGHT_COLORS";

type Measure = IObjectPart.Measure;

/** Estimated diameter, metres, and number of the shade's wires, and the stem's bore by its diameter. */
const BUILD = { spoke: 0.003, spokes: 3, bore: 0.87 } as const;

/** The base is a thin shell over a cast weight, taken as a whole, kilograms per cubic metre. */
const FOOT: number = 1500;

/** The turned base from its foot to the collar under the stem: heights and what is left of its shoulder. */
const TURNED = [
  [-0.5, 1],
  [-0.2, 0.92],
  [0.25, 0.35],
  [0.5, 0.2],
] as const;

/** A round base, a stem up to the lampholder and an open shade that wires carry round it. */
export function declareStandingLampPart(
  params: AutoMovieArchetypeStandingLamp.IPartParams,
  sizes: typeof AutoMovieArchetypeStandingLamp.SIZES,
): IAutoMoviePartAssembly {
  const made = sizes[params.kind ?? "tableLamp"];
  const { size, kg } = ownSizes(made, params, [params.spoke, params.spokes, params.shadeMass]);
  const { overall, stem, plate, height, wall } = size;
  const colors = { ...LIGHT_COLORS.standing, ...params.colors };
  const metal = { matter: "steel", color: colors.metal } as const;
  const post: Measure = scaled<string>(0.5, size.post);
  const base: Measure = scaled<string>(0.5, size.base);
  const shade: Measure = scaled<string>(0.5, size.shade);
  const hem: Measure = difference<string>(overall, height);
  const wire: Measure = params.spoke ?? BUILD.spoke;
  const inside: Measure = difference<string>(shade, wall);
  // The maker weighed his own shade, and another one weighs by its cloth.
  const sameShade: boolean = [params.shade, params.height, params.wall].every(
    (own) => own === undefined,
  );
  const shadeKg: number | undefined =
    params.shadeMass ?? (sameShade ? made.shadeMass : undefined);
  const stated: number = params.spokes ?? BUILD.spokes;
  const spokes: number = builtCount(stated, 1);
  const wires: Record<string, IObjectPart.IPiece> = {};
  for (let index = 0; index < spokes; ++index) {
    const degrees: number = (360 * index) / spokes;
    wires[`spoke${index}`] = rodPiece(scaled<string>(0.5, wire), inside, {
      ...metal,
      at: [
        MEASURE.times(0.5, MEASURE.times(MEASURE.sine(degrees), inside)),
        difference<string>(stem, scaled<string>(0.5, wire)),
        MEASURE.times(0.5, MEASURE.times(MEASURE.cosine(degrees), inside)),
      ],
      turn: composedTurn(tilted("y", degrees), OBJECT_TURNS.Y_TO_POS_Z),
    });
  }
  return declareObjectPart({
    kg,
    counts: { spokes: { count: stated, least: 1, reason: "A wire carries the shade." } },
    pieces: {
      base: {
        ...rodPiece(base, plate, {
          ...metal,
          kgPerM3: FOOT,
          at: [0, scaled<string>(0.5, plate), 0],
        }),
        drawing: Sketch.revolve<string>([
          { x: 0, y: scaled<string>(-0.5, plate) },
          ...TURNED.map(([y, left]) => ({
            x: sum<string>(post, scaled<string>(left, difference<string>(base, post))),
            y: scaled<string>(y, plate),
          })),
          { x: 0, y: scaled<string>(0.5, plate) },
        ]),
      },
      stem: rodPiece(post, difference<string>(stem, plate), {
        ...metal,
        bore: scaled<string>(BUILD.bore, post),
        at: [0, scaled<string>(0.5, sum<string>(stem, plate)), 0],
      }),
      ...wires,
      shade: rodPiece(shade, height, {
        matter: "fabric",
        color: colors.shade,
        bore: inside,
        at: [0, sum<string>(hem, scaled<string>(0.5, height)), 0],
        ...(shadeKg !== undefined ? { kg: shadeKg } : {}),
      }),
    },
    sites: {
      grip: bodyGrip(
        [0, scaled<string>(0.5, sum<string>(plate, hem)), 0],
        "y-x",
        difference<string>(hem, plate),
        post,
        { matter: "steel" },
      ),
      light: { at: [0, stem, 0], surface: { type: "point" } },
    },
  });
}
