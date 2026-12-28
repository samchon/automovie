import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { boxPiece } from "../object-parts/boxPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { polearmHeadForms } from "../stage-prop-geometry/polearmHeadForms";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/** What the lozenge of the Met's blade leaves of its head's 444 g to its hollow socket, kg/m³. */
const SOCKET_KG_PER_M3: number = 2600;

/** What a lozenge that widens and then narrows fills of the bar of its mean width. */
const LEAF: number = 0.63;

/**
 * A steel head over a shaft: a socket that narrows to the blade's root, and a blade whose lozenge
 * section widens and then narrows to its point.
 *
 * The blade's solid is a bar of its mean width and thickness, and high detail draws the leaf.
 *
 * @param foot The height of the shaft's end, metres.
 * @param size The head's sizes, metres.
 * @param own The head's own mass, kilograms, and the socket's share of it. Without a mass the
 *   head weighs by its matter.
 */
export function polearmHead(
  foot: Measure,
  size: Readonly<Record<"diameter" | AutoMovieArchetypePolearm.HeadPartSize, Measure>>,
  own: { readonly kg: Measure | undefined; readonly socketShare: Measure },
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const { headLength, headWidth, socketLength, neckWidth } = size;
  const blade: Measure = less(headLength, socketLength);
  const opening: Measure = less(size.bladeWidest, socketLength);
  const broad: Measure = plus(
    times(0.5, headWidth),
    times(
      0.5,
      over(plus(times(opening, neckWidth), times(less(blade, opening), size.pointWidth)), blade),
    ),
  );
  const thick: Measure = times(size.headThickness, over(broad, headWidth));
  const { socket, head } = polearmHeadForms<string>(size, [
    times(-0.5, blade),
    times(0.5, blade),
  ]);
  const share = (of: Measure): { readonly kg?: Measure } =>
    own.kg === undefined ? {} : { kg: times(own.kg, of) };
  const point: IObjectPart.ISite = {
    at: [0, plus(foot, headLength), 0],
    surface: { type: "point" },
    matter: "steel",
  };
  return {
    pieces: {
      socket: turnedPiece(
        [
          { y: 0, radius: times(0.5, size.diameter) },
          { y: socketLength, radius: times(0.5, neckWidth) },
        ],
        {
          matter: "steel",
          kgPerM3: SOCKET_KG_PER_M3,
          at: [0, foot, 0],
          drawing: socket,
          ...share(own.socketShare),
        },
      ),
      head: {
        ...boxPiece([thick, blade, broad], {
          matter: "steel",
          kgPerM3: LEAF * MATTER_DENSITIES.steel,
          at: [0, plus(foot, socketLength, times(0.5, blade)), 0],
          ...share(less(1, own.socketShare)),
        }),
        drawing: head,
      },
    },
    sites: { tip: point, point },
  };
}
