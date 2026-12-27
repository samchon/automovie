import type { AutoMovieArchetypeIroningSet } from "../../models/props/household/AutoMovieArchetypeIroningSet";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { flutedKnob } from "../detail-forms/flutedKnob";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

const strip = (
  size: IDetailForm.IPiece["size"],
  at: IDetailForm.IPiece["at"],
): IDetailForm.IPiece =>
  ({ dress: roundedBox(0.3), size, at });

/** The visible forms of each kind's straight and round parts. */
export const IRONING_SET_DRESSES: Readonly<
  Record<AutoMovieArchetypeIroningSet.Kind, readonly IDetailForm.Row[]>
> = {
  clothesIron: [
    [/^dialKnob$/, flutedKnob(20, 0.94)],
    [/^dialMark$/, roundedBox(0.3)],
    [/^button$/, turnedForm([[1, 0], [1, 0.84], [0.96, 0.93], [0.86, 0.985], [0.7, 1]])],
  ],
  ironingBoard: [
    // The cover is drawn under the board's edge.
    [/^top$/, workedEdge("z", [[0, 0.5], [0.1, 0.2], [0.3, 0], [0.6, 0], [0.8, 0.07], [0.93, 0.22], [1, 0.45]], 1)],
    // A sheet with a rim round it and three strips on which the hot iron stands.
    [/^restPlate$/, piecedForm(
      strip([1, 0.5, 1], [0, -0.25, 0]),
      ...[-0.485, 0.485].flatMap((at) => [strip([0.03, 1, 1], [at, 0, 0]), strip([1, 1, 0.03], [0, 0, at])]),
      ...[-0.25, 0, 0.25].map((at) => strip([0.06, 1, 0.8], [at, 0, 0])),
    )],
    // A tube in a rubber cap at each end.
    [/Foot$/, turnedForm([
      [0.7, 0], [0.92, 0.004], [1, 0.02], [1, 0.09], [0.94, 0.1], [0.74, 0.1], [0.74, 0.9], [0.94, 0.9], [1, 0.91],
      [1, 0.98], [0.92, 0.996], [0.7, 1],
    ])],
    // A thin rod between two rivet heads.
    [/^crossPin$/, turnedForm([
      [0.7, 0], [0.95, 0.01], [1, 0.03], [1, 0.06], [0.5, 0.06], [0.5, 0.94], [1, 0.94], [1, 0.97], [0.95, 0.99], [0.7, 1],
    ])],
  ],
};
