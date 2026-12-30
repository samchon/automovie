import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { spanning } from "../part-templates/mechanism/spanning";
import { PELL_DRESS } from "../stage-prop-geometry/PELL_DRESS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const WOOD = { matter: "wood" } as const;

/** The four ways a foot and its brace leave the post. */
const SIDES = [
  { name: "Left", x: 1, z: 0 },
  { name: "Right", x: -1, z: 0 },
  { name: "Front", x: 0, z: 1 },
  { name: "Back", x: 0, z: -1 },
] as const;

/** A post on the ground at the origin, or let into it there, struck on its `+Z` side. */
export function declarePellPart(
  params: AutoMovieArchetypePell.IPartParams,
  reference: typeof AutoMovieArchetypePell.REFERENCE,
): IAutoMoviePartAssembly {
  const { height, diameter, mass } = reference;
  if (params.footing === "ground") {
    const { size, kg } = ownSizes({ height, diameter, mass, ...reference.ground }, params);
    return declarePost(size, size.buried, kg, {});
  }
  const { size, kg } = ownSizes({ height, diameter, mass, ...reference.stand }, params);
  return declarePost(size, 0, kg, standPieces(size));
}

/**
 * The post on what holds it.
 *
 * @param buried The post's length below the ground, metres.
 */
function declarePost(
  { height, diameter }: Readonly<Record<"height" | "diameter", Measure>>,
  buried: Measure,
  kg: number | undefined,
  footing: Readonly<Record<string, IObjectPart.IPiece>>,
): IAutoMoviePartAssembly {
  const radius: Measure = times(0.5, diameter);
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(
      {
        post: rodPiece(radius, plus(height, buried), {
          ...WOOD,
          at: [0, times(0.5, less(height, buried)), 0],
        }),
        ...footing,
      },
      PELL_DRESS,
    ),
    sites: {
      target: {
        ...WOOD,
        at: [0, times(0.5, height), radius],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width: diameter, depth: height },
      },
      top: { ...WOOD, at: [0, height, 0], surface: { type: "round", radius } },
    },
  });
}

/** Four feet out from the post, and the brace from the end of each one up to the post's side. */
function standPieces(
  size: Readonly<
    Record<
      "diameter" | "footSpan" | "footWidth" | "footHeight" | "braceHeight" | "braceWidth",
      Measure
    >
  >,
): Readonly<Record<string, IObjectPart.IPiece>> {
  const { footWidth, footHeight, braceWidth } = size;
  const radius: Measure = times(0.5, size.diameter);
  const end: Measure = times(0.5, size.footSpan);
  const run: Measure = less(end, radius);
  /** A brace starts its own width in from the end of its foot. */
  const start: Measure = less(end, braceWidth);
  const out = (x: number, z: number, way: Measure, y: Measure): IObjectPart.Point => [
    times(x, way),
    y,
    times(z, way),
  ];
  return Object.fromEntries(
    SIDES.flatMap(({ name, x, z }): readonly (readonly [string, IObjectPart.IPiece])[] => [
      [
        `foot${name}`,
        boxPiece(x === 0 ? [footWidth, footHeight, run] : [run, footHeight, footWidth], {
          ...WOOD,
          at: out(x, z, times(0.5, plus(end, radius)), times(0.5, footHeight)),
        }),
      ],
      [
        `brace${name}`,
        {
          ...WOOD,
          shape: {
            ...spanning(out(x, z, start, footHeight), out(x, z, radius, size.braceHeight)),
            section: { width: braceWidth, depth: braceWidth },
          },
        },
      ],
    ]),
  );
}
