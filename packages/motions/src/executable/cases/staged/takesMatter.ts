import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { AXES } from "./AXES";
import { gripOf } from "./gripOf";
import { propAct } from "./propAct";

/**
 * The pads of a hand of the person `a` come from above to a site of soft matter, take it along over places and let go: the
 * act `id`, whose `arrival1` is the moment from which they hold it, and `arrival2` and so on for the places.
 */
export function takesMatter({ id, side, site, from, places, until, fingers = AXES.ahead, reaches = takesMatter.REACHES, closes = takesMatter.CLOSES }: takesMatter.IProps): readonly IAutoMovieStagingStatement[] {
  const { a: pads, b: there } = gripOf({ side, on: site, fingers });
  return [
    propAct.leads(id, from, pads, [[there, reaches], [there, closes], ...places.map(([on, when]): propAct.IStop => [gripOf({ side, on, fingers }).b, when])], propAct.within(25)),
    propAct.joins(`${id} holds`, at(`${id}/arrival1`), { a: site, b: pads, hold: propAct.ANYHOW }, until), propAct.shapes(`${id} pinches`, from, side, FINGERS.pinched, reaches, until),
  ];
}
export namespace takesMatter {
  export interface IProps {
    readonly id: string;
    readonly side: AutoMovieHumanSide;

    /** A site of cloth or cord. Its `+Y` looks to the hand. */
    readonly site: IAutoMovieFrameReference;
    readonly from: IAutoMovieInstantReference;

    /** Where the site is taken, and the seconds since the place before. */
    readonly places: readonly propAct.IStop[];

    /** When the pads let go. `null`, they hold it to the end. */
    readonly until: IAutoMovieInstantReference | null;

    /** Unit direction of the fingers in the axes of the site and of each place, square to `+Y`. Ahead when absent. */
    readonly fingers?: IAutoMovieVector3;

    /** Seconds until the pads are at the matter, and until they have closed on it. */
    readonly reaches?: number;
    readonly closes?: number;
  }

  export const REACHES: number = 0.8;
  export const CLOSES: number = 0.15;
}
