import type { IAutoMovieFrameReference } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import type { IStagedCase } from "./IStagedCase";
import { footing } from "./footing";
import { limbs } from "./limbs";
import { seated } from "./seated";
import type { setCase } from "./setCase";
import type { sized } from "../../../internal/whole-body/sized";
import { tilted } from "../../../internal/whole-body/tilted";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Ways of the person `a` between both feet and a seat behind them, for the positions of `setCase`.
 *
 * Hips and chest go by shares of a leg, chosen for a seat as high as that of `seated`. The seat
 * itself says how low the body comes. On the way down the places count from the person who stands,
 * and on the way up from the one who sits.
 */
export namespace seatWay {
  /** Id of the seat. */
  export const SEAT: string = "stool";

  /** Legs from the feet back to the hips of a sitter, and from the hips of who stands down to them. */
  const BACK: number = -0.46;
  const LOW: number = -0.41;

  /** Metres from the feet of who stands back to the middle of the seat. */
  const SEAT_BACK: number = -0.46;

  type IPose = Omit<setCase.IPosition, "name" | "arrives">;

  /** The body upright on the seat, or with the trunk ahead by a length at the chest. */
  export function sitting(ahead: sized.ILength = 0): IPose {
    const chest = onPart("a", "chest");
    const over = shifted(held(chest, STAGE_START), limbs.legs({ z: BACK }));
    return { hips: limbs.legs({ y: LOW, z: BACK }), chest: null, feet: [{ frame: chest, in: over, place: { x: 0, z: ahead }, spread: { distance: 0.04, angle: 15 } }], arms: LOOSE };
  }

  /** The body that still stands and bends over the feet, with the hips on their way to the seat. */
  export function lowering(share: number = 0.5): IPose {
    return { hips: limbs.legs({ y: LOW * share, z: BACK * (0.35 + 0.65 * share) }), chest: limbs.legs({ z: 0.13 }), arms: [40, 10] };
  }

  /** The trunk over the feet, as the seat is about to be left. The hips do not move. */
  export function gathered(ahead: sized.ILength = limbs.leg(0.22)): IPose {
    return { hips: {}, chest: { z: ahead }, arms: [20, 10] };
  }

  /** The body half way up. */
  export function rising(share: number = 0.5): IPose {
    return { hips: limbs.legs({ y: -LOW * share, z: -BACK * (0.35 + 0.65 * share) }), chest: limbs.legs({ z: 0.13 - BACK }), arms: [40, 10] };
  }

  /** The body on both feet, ahead of where it sat. */
  export function risen(): IPose {
    return { hips: limbs.legs({ y: -LOW, z: -BACK }), chest: limbs.legs({ z: -BACK }), arms: LOOSE };
  }

  /** The seat bears the body where it then is. */
  export function bears(span: Pick<IContact, "from" | "to" | "sets">, on: IAutoMovieFrameReference = onPart(SEAT, "top")): IContact {
    const kept = { type: "kept", at: span.from === "begin" ? STAGE_START : at(`set/${span.from}`) } as const;
    return { a: on, b: onPart("a", "seat"), hold: { ...tilted(50), x: kept, y: { type: "held", value: 0 }, z: kept }, ...span };
  }

  /** Both feet stay where they are to the end. */
  export function feet(): readonly IContact[] {
    return SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null })));
  }

  /** The case with the seat behind the person who stands. */
  export function before(shown: IStagedCase): IStagedCase {
    const [half, level] = [seated.HEIGHT / 2, 0.2];
    return {
      name: shown.name,
      stage: (person) => {
        const { bodies, ...stage } = shown.stage(person);
        return { ...stage, bodies: [...bodies, placeBox({ id: SEAT, half: { x: level, y: half, z: level }, mass: null, at: { x: 0, y: half, z: SEAT_BACK } })] };
      },
    };
  }

  const LOOSE = [0, 5] as const;
}
