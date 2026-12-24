import type { IAutoMovieFrameOffset, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { turnedBy } from "../../../internal/test/staging/turnedBy";

/** A board that never moves. The middle of its site `top` lies at the place. */
export function tableAt(place: IAutoMovieVector3, { id = "table", x = 0.5, z = 0.2 }: tableAt.ISize = {}): IAutoMovieStagingBody {
  return placeBox({ id, half: { x, y: BOARD, z }, mass: null, at: { ...place, y: place.y - BOARD } });
}
export namespace tableAt {
  /** Its name and half its metres across and ahead. */
  export interface ISize {
    readonly id?: string;
    readonly x?: number;
    readonly z?: number;
  }

  /** A spot on the board, metres from its middle, turned by some degrees about the vertical. */
  export function spot({ x = 0, z = 0 }: Omit<ISize, "id"> = {}, degrees: number = 0, id: string = "table"): IAutoMovieFrameOffset {
    return shifted(onPart(id, "top"), { x, z }, turnedBy("y", degrees));
  }
}

/** Half the thickness of the board. */
const BOARD: number = 0.02;
