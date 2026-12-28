import type { AutoMovieArchetypePolearm } from "../../models/weapons/AutoMovieArchetypePolearm";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { polearmHeadForms } from "../stage-prop-geometry/polearmHeadForms";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/** What the lozenge of the Met's blade leaves of its head's 444 g to its hollow socket, kg/m³. */
const SOCKET_KG_PER_M3: number = 2600;

/**
 * A steel head over a shaft: a socket that narrows to the blade's root, and a blade whose lozenge
 * section widens and then narrows to its point.
 *
 * The solid follows the root, broadest section and point. High detail hollows the faces.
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
  const section = (y: Measure, width: Measure) => {
    const half = times(0.5, width);
    const rib = times(size.headThickness, over(half, headWidth));
    return [
      { x: rib, y, z: 0 },
      { x: 0, y, z: half },
      { x: times(-1, rib), y, z: 0 },
      { x: 0, y, z: times(-1, half) },
    ];
  };
  const { socket, head, profile } = polearmHeadForms<string>(size, [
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
      socket: {
        shape: { type: "tube", stations: profile },
        matter: "steel",
        kgPerM3: SOCKET_KG_PER_M3,
        at: [0, foot, 0],
        drawing: socket,
        ...share(own.socketShare),
      },
      head: {
        shape: {
          type: "convex",
          points: [
            ...section(times(-0.5, blade), neckWidth),
            ...section(less(opening, times(0.5, blade)), headWidth),
            ...section(times(0.5, blade), size.pointWidth),
          ],
        },
        matter: "steel",
        at: [0, plus(foot, socketLength, times(0.5, blade)), 0],
        ...share(less(1, own.socketShare)),
        drawing: head,
      },
    },
    sites: { tip: point, point },
  };
}
