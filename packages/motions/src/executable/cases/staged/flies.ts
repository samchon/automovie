import type { AutoMovieResolvedNumbers, IAutoMovieFrameReference, IAutoMovieInstantNamed, IAutoMovieInstantReference, IAutoMovieStagingPath, IAutoMovieStagingRotation } from "@automovie/interface";

import { during } from "../../../internal/statement/during";
import { sum } from "../../../internal/statement/sum";
import { here } from "../../../internal/test/here";

/** A loose thing goes through stated places at stated seconds, such as a shot, a spent case or a cartridge that is fed. */
export function flies({ id, thing, in: frame, from, places, turned }: flies.IFlight): IAutoMovieStagingPath {
  const after = (seconds: number): IAutoMovieInstantReference => ({ ...from, offset: sum(from.offset ?? 0, seconds) });
  return {
    type: "path", id, location: here(), during: during(from, after(places.at(-1)![3])), pace: { type: "keyed" },
    course: {
      type: "points", frame: thing, in: frame, points: places.map(([x, y, z, seconds]) => ({ place: { x, y, z }, at: after(seconds) })),
      attitude: turned === undefined ? { type: "free" } : { type: "keyed", keys: [{ at: after(places.at(-1)![3]), rotation: turned }] },
    },
  };
}
export namespace flies {
  export interface IFlight {
    readonly id: string;

    /** The frame of the thing that is led, and the one in which its places are stated. */
    readonly thing: IAutoMovieFrameReference;
    readonly in: IAutoMovieFrameReference;

    /** The named instant from which the elapsed seconds are counted. */
    readonly from: AutoMovieResolvedNumbers<IAutoMovieInstantNamed>;

    /** Metres, and seconds since then. */
    readonly places: readonly [IPlace, ...IPlace[]];

    /** Its attitude at the last place. Free when absent. */
    readonly turned?: IAutoMovieStagingRotation;
  }
  export type IPlace = readonly [x: number, y: number, z: number, seconds: number];
}
