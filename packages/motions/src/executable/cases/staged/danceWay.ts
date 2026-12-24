import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { onPart } from "../../../internal/statement/onPart";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionDance } from "../../../templates/performance/music/AutoMovieMotionDance";
import { limbs } from "./limbs";
import { promised } from "./promised";

/** `AutoMovieMotionDance` for the person `a`, its steps in metres from the begin of the staging, and what they promise. */
export namespace danceWay {
  export type IPlace = AutoMovieMotionDance.IPlace;
  export type IStep = AutoMovieMotionDance.IStep;

  export interface ISteps extends Pick<AutoMovieMotionDance.ISteps, "steps" | "lift" | "closes"> {
    readonly person?: string;
    readonly id?: string;
    readonly from?: IAutoMovieInstantReference;
  }

  /** The act `dances` from the begin of the staging where nothing else is stated. */
  export function steps({ person = "a", id = "dances", from = STAGE_START, ...dance }: ISteps): IAutoMovieStagingGroup {
    return AutoMovieMotionDance.steps({ ...dance, id, location: here(), from, body: person, by: "scene", stood: STAGE_START });
  }

  /** Every foot has gone as far with each step as the places say. */
  export function falls({ person = "a", id = "dances", steps: all }: Pick<ISteps, "person" | "id" | "steps">): readonly IAutoMovieStagingStatement[] {
    return all.map(({ name, side }, index) => {
      const pads = onPart(person, `${side}ToePads`);
      const [before, after] = [index, index + 1].map((count) => padsOf(AutoMovieMotionDance.footAfter(all, side, count))) as [ReturnType<typeof padsOf>, ReturnType<typeof padsOf>];
      const far: number = Math.hypot(after.x - before.x, after.z - before.z);
      return promised(`the ${side} foot of ${person} has come down at ${name}`, here(), at(`${id}/${name}`), { type: "distance", from: held(pads, at(`${id}/off ${name}`)), to: pads }, { least: Math.max(0, far - 0.04), most: far + 0.04 });
    });
  }

  /** Where a foot is when the body has gone to a place and stands there as at the begin. */
  export function footAt(side: AutoMovieHumanSide, { x = 0, z = 0, turn = 0 }: IPlace): IPlace {
    const rests = { x: side === "left" ? 0.1 : -0.1, z: 0.04 };
    const turned = roundOf(rests, turn);
    return { x: x + turned.x - rests.x, z: z + turned.z - rests.z, turn };
  }

  export const { roundOf } = AutoMovieMotionDance;

  export type ISway = Omit<AutoMovieMotionDance.ISway, "id" | "location" | "from" | "until" | "body" | "stood">;

  /** The person `a` dances on both feet: the act `dances`, which ends in the moment `stood`. */
  export function sways(sway: ISway): IAutoMovieStagingGroup {
    return AutoMovieMotionDance.sway({ ...sway, id: "dances", location: here(), from: STAGE_START, body: "a" });
  }

  /** The hips have gone from side to side between the beats. */
  export function swayed({ count, aside = 0 }: Pick<ISway, "count" | "aside">): readonly IAutoMovieStagingStatement[] {
    const hips = onPart("a", "hips");
    return Array.from({ length: count - 1 }, (_, index) => {
      const n: number = index + 2;
      return promised(`the hips have changed sides at beat ${n}`, here(), at(`dances/beat${n}`), { type: "distance", from: held(hips, at(`dances/beat${n - 1}`)), to: hips, along: { x: 1, y: 0, z: 0 } }, (n % 2 === 0) === aside > 0 ? { most: limbs.leg(-Math.abs(aside)) } : { least: limbs.leg(Math.abs(aside)) });
    });
  }
}

/** Metres to the left and ahead of the balls of a foot from the middle of its sole at the begin. */
function padsOf({ x = 0, z = 0, turn = 0 }: danceWay.IPlace): { readonly x: number; readonly z: number } {
  const turned = danceWay.roundOf({ z: PADS }, turn);
  return { x: x + turned.x, z: z + turned.z };
}

/** Metres ahead from the middle of a sole to the balls of the foot. */
const PADS: number = 0.09;
