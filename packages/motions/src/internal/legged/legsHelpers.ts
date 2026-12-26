import type { IAutoMovieFrameReference, IAutoMovieInstantReference } from "@automovie/interface";

import { facing } from "../statement/facing";
import { held } from "../statement/held";
import { onPart } from "../statement/onPart";
import { shifted } from "../statement/shifted";
import type { sized } from "../whole-body/sized";

/** Internal helpers for legged gait pass counts and footholds. */
export namespace legsHelpers {
  /** The order of the feet and the number of passes. */
  export interface IOrder {
    readonly feet: Readonly<Record<string, number>>;
    readonly passes: number;
  }

  /** Passes until the last foot has done its last one. */
  export function passed({ feet, passes }: IOrder): number {
    return passes + Math.max(...Object.values(feet));
  }

  /** The place of a foot as the body stood, or one so far to the left, up and ahead of it, with the axes that the body then had. */
  export function foothold({
    body,
    foot,
    stood,
    trunk,
    goes = {},
  }: {
    readonly body: string;
    readonly foot: string;
    readonly stood: IAutoMovieInstantReference;
    readonly trunk?: IAutoMovieFrameReference;
    readonly goes?: sized.IShift;
  }): IAutoMovieFrameReference {
    const atStart: IAutoMovieFrameReference = facing(held(onPart(body, foot), stood));
    if (trunk === undefined || (goes.x === undefined && goes.y === undefined && goes.z === undefined)) {
      return shifted(atStart, goes);
    }
    const base: IAutoMovieFrameReference = held(trunk, stood);
    return { type: "carried", frame: atStart, from: base, to: shifted(base, goes) };
  }
}
