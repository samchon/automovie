import type { IAutoMovieDirectionHeld, IAutoMovieDirections } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";

/**
 * A part of a foot of the person `a` on the level where it stood at the begin, some metres to the
 * left and ahead of that place. The foot may tilt over its heel, and both ends may turn a little.
 *
 * @param part Such as `leftHeel` and `leftToePads`.
 */
export function footing(part: string, { x = 0, y = 0, z = 0 }: footing.IShift, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">): AutoMovieMotionPassage.ICourse.IContact {
  // The outward normal of a sole looks down, so its +X goes to the right of the person.
  return { a: facing(shifted(held(onPart("a", part), STAGE_START), { x: -x, y: -y, z })), b: onPart("a", part), hold: part.endsWith("Heel") ? HEEL : TOES, ...span };
}
export namespace footing {
  /** Metres to the left, up and ahead. */
  export interface IShift {
    readonly x?: number;
    readonly y?: number;
    readonly z?: number;
  }
}

const ZERO: IAutoMovieDirectionHeld = { type: "held", value: 0 };
const bounded = (degrees: number) => ({ type: "bounded", least: -degrees, most: degrees }) as const;
const HEEL: IAutoMovieDirections = { x: ZERO, y: ZERO, z: ZERO, turnX: { type: "open" }, turnY: bounded(15), turnZ: bounded(10) };
const TOES: IAutoMovieDirections = { ...HEEL, turnX: bounded(10) };
