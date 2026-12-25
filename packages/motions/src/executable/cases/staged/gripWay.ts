import type { IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { beat } from "../../../internal/whole-body/beat";
import type { sized } from "../../../internal/whole-body/sized";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/** The person `a` goes on hands and feet from hold to hold, and no hold is left before the one before it has been taken. */
export namespace gripWay {
  export const LIMBS: readonly Limb[] = ["leftHand", "rightHand", "leftFoot", "rightFoot"];

  export type Limb = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  /** What a limb bears on. Its span is that of the move. `null`, it is free. */
  export type IHold = readonly IContact[] | null;

  /** Where the hips are: beside a frame of the thing that is climbed, metres of the scene or lengths of the body. */
  export type IHips = readonly [beside: IAutoMovieFrameReference, by: sized.IShift];

  /** A limb takes its next hold, the seconds of it, and where the hips are then. Without a limb the hips alone move. */
  export type IMove = readonly [limb: Limb | null, hold: IHold, seconds: number, hips: IHips];

  /** A climb. */
  export interface IClimb {
    /** Degrees to the left in which the person looks. */
    readonly facing: number;

    /** The holds at the begin. */
    readonly begins: Readonly<Record<Limb, IHold>>;
    readonly moves: readonly IMove[];

    /** Moves after which the weight stays over what bears it to the end. */
    readonly stands?: number;
  }

  /** The act `climbs`: `ready`, `move<n>`, counted from 1, and `rested`. */
  export function climbs({ facing, begins, moves, stands }: IClimb): IAutoMovieStagingGroup {
    const nameOf = (index: number): string => (index === 0 ? "ready" : `move${index}`);
    const contacts: readonly IContact[] = gripWay.LIMBS.flatMap((limb) => {
      const own = [{ index: 0, hold: begins[limb] }, ...moves.flatMap(([which, hold], index) => (which === limb ? [{ index: index + 1, hold }] : []))];
      return own.flatMap(({ index, hold }, order) => {
        const next: number | undefined = own[order + 1]?.index;
        return (hold ?? []).map((contact): IContact => ({ ...contact, from: index === 0 ? "begin" : nameOf(index), to: next === undefined ? null : nameOf(next - 1), sets: index === 0 ? null : nameOf(index - 1) }));
      });
    });
    return AutoMovieMotionPassage.course({
      id: "climbs", location: here(), from: STAGE_START, contacts, balanced: [{ bodies: ["a"], from: "begin", to: "ready" }, ...(stands === undefined ? [] : [{ bodies: ["a"], from: nameOf(stands), to: null } as const])],
      beats: [
        beat("ready", READY),
        ...moves.map(([, , seconds, [beside, place]], index) => beat(nameOf(index + 1), seconds, { root: { frame: onPart("a"), in: beside, place, facing, spread: { distance: 0.08, angle: 25 } }, sets: index === 0 ? "ready" : null })),
        beat("rested", RESTS),
      ],
    });
  }

  /** Seconds from the begin to `rested`. */
  export function lasts(moves: readonly IMove[]): number {
    return READY + RESTS + moves.reduce((sum, [, , seconds]) => sum + seconds, 0);
  }
}

const READY: number = 0.3;
const RESTS: number = 0.5;
