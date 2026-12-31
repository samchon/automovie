import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { DESK_TOOLS_BUILDS } from "./DESK_TOOLS_BUILDS";

type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

/** Half a turn round the front of a stapler, from its left side over the front to the right one. */
const FRONT: readonly (readonly [across: number, ahead: number])[] = [
  [-1, 0],
  [-0.966, 0.259],
  [-0.866, 0.5],
  [-0.707, 0.707],
  [-0.5, 0.866],
  [-0.259, 0.966],
  [0, 1],
  [0.259, 0.966],
  [0.5, 0.866],
  [0.707, 0.707],
  [0.866, 0.5],
  [0.966, 0.259],
  [1, 0],
];

/** The pressed shells of a stapler, or the turned handle of a stamp whose author states none. */
export function detailDeskTools(
  params: AutoMovieArchetypeDeskTools.IParams,
): Drawings {
  if (params.kind === "stapler") {
    const high = (params.build?.magazine ??
      DESK_TOOLS_BUILDS.stapler.magazine).height;
    return [
      {
        part: "base",
        form: shell(quantity<Dimension>("baseHeight"), [
          [0, 0.1],
          [0.12, 0.02],
          [0.2, 0],
          [0.8, 0],
          [0.94, 0.04],
          [1, 0.12],
        ]),
      },
      {
        part: "cap",
        form: shell(scaled(difference<never>(1, high), quantity<Dimension>("armHeight")), [
          [0, 0],
          [0.45, 0],
          [0.68, 0.05],
          [0.85, 0.15],
          [0.96, 0.3],
          [1, 0.46],
        ]),
      },
    ];
  }
  if (params.kind !== "rubberStamp" || params.build?.handle) return [];
  return [{
    part: "handle",
    // A foot ring, a waist for two fingers and a round knob for the palm.
    form: turnedForm([
      [0.8, 0], [0.86, 0.02], [0.86, 0.06], [0.78, 0.09], [0.6, 0.2], [0.5, 0.35], [0.58, 0.47], [0.8, 0.58],
      [0.95, 0.68], [1, 0.78], [0.96, 0.87], [0.82, 0.94], [0.58, 0.985], [0.3, 1],
    ]),
  }];
}

/**
 * A shell with a round front, whose edges are worked from its lower to its upper face.
 *
 * @param edge Shares of its height, each with how far the outline stands in, in half widths.
 */
function shell(
  height: IDetailForm.Length<Dimension>,
  edge: readonly (readonly [at: number, inset: number])[],
): Drawings[number]["form"] {
  const half = scaled(0.5, quantity<Dimension>("width"));
  const back = scaled(0.5, quantity<Dimension>("length"));
  const front = difference<Dimension>(half, back);
  return AutoMovieArchetypeSketch.sweep<Dimension>({
    correspondence: "parameter",
    spine: {
      points: [{ x: 0, y: 0, z: scaled(-0.5, height) }, { x: 0, y: 0, z: scaled(0.5, height) }],
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: edge.map(([at, inset]) => {
      const square = sum<Dimension>(back, scaled(scaled<never>(-1, inset), half));
      return {
        at,
        section: {
          type: "polygon",
          points: [
            ...FRONT.map(([across, ahead]) => ({
              x: scaled(scaled<never>(across, difference<never>(1, inset)), half), y: difference(front, scaled(scaled<never>(ahead, difference<never>(1, inset)), half)),
            })),
            { x: scaled(difference<never>(1, inset), half), y: square },
            { x: scaled(difference<never>(inset, 1), half), y: square },
          ],
        },
      };
    }),
  });
}
