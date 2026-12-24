import type { AutoMovieHumanSide, IAutoMovieFrameReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IStagedCase } from "./IStagedCase";
import { footing } from "./footing";
import { seated } from "./seated";
import type { setCase } from "./setCase";
import { tilted } from "./tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Ways of the person `a` between both feet and a seat behind them, for the positions of `setCase`.
 *
 * All metres are chosen for the grown person of the cases on a seat as high as that of `seated`.
 * On the way down they count from the person who stands, and on the way up from the one who sits.
 */
export namespace seatWay {
  /** Id of the seat. */
  export const SEAT: string = "stool";

  /** Metres from the feet back to the middle of the seat, and from there down to the hips of a sitter. */
  const BACK: number = -0.42;
  const LOW: number = -0.37;

  type IPose = Omit<setCase.IPosition, "name" | "arrives">;

  /** The body upright on the seat, or with the trunk ahead by some metres at the chest. */
  export function sitting(ahead: number = 0): IPose {
    return { hips: { y: LOW, z: BACK }, chest: { z: BACK + ahead }, arms: LOOSE };
  }

  /** The body that still stands and bends over the feet, with the hips on their way to the seat. */
  export function lowering(share: number = 0.5): IPose {
    return { hips: { y: LOW * share, z: BACK * (0.35 + 0.65 * share) }, chest: { z: 0.12 }, arms: [40, 10] };
  }

  /** The trunk over the feet, as the seat is about to be left. The hips do not move. */
  export function gathered(ahead: number = 0.2): IPose {
    return { hips: {}, chest: { z: ahead }, arms: [20, 10] };
  }

  /** The body half way up. */
  export function rising(share: number = 0.5): IPose {
    return { hips: { y: -LOW * share, z: -BACK * (0.35 + 0.65 * share) }, chest: { z: 0.12 - BACK }, arms: [40, 10] };
  }

  /** The body on both feet, some metres ahead of where it sat. */
  export function risen(): IPose {
    return { hips: { y: -LOW, z: -BACK }, chest: { z: -BACK }, arms: LOOSE };
  }

  /** The seat bears the body where it then is. */
  export function bears(span: Pick<IContact, "from" | "to" | "sets">, on: IAutoMovieFrameReference = onPart(SEAT, "top")): IContact {
    const kept = { type: "kept", at: span.from === "begin" ? STAGE_START : at(`set/${span.from}`) } as const;
    return { a: on, b: onPart("a", "seat"), hold: { ...tilted(50), x: kept, y: { type: "held", value: 0 }, z: kept }, ...span };
  }

  /** Both feet stay where they are to the end. */
  export function feet(): readonly IContact[] {
    return SIDES.flatMap((side) => ["Heel", "ToePads"].map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })));
  }

  /** The case with the seat behind the person who stands. */
  export function before(shown: IStagedCase): IStagedCase {
    const [half, level] = [seated.HEIGHT / 2, 0.2];
    return {
      name: shown.name,
      stage: (person) => {
        const { bodies, ...stage } = shown.stage(person);
        return { ...stage, bodies: [...bodies, placeBox({ id: SEAT, half: { x: level, y: half, z: level }, mass: null, at: { x: 0, y: half, z: BACK - 0.04 } })] };
      },
    };
  }

  const LOOSE = [0, 5] as const;
  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
}
