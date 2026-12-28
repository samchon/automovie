import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { AutoMovieMotionDance } from "../../../templates/performance/music/AutoMovieMotionDance";
import { outOf } from "../../../internal/whole-body/outOf";

/** `AutoMovieMotionDance` for the person `a` and its steps in metres from the begin of the staging. */
export namespace danceWay {
  export type IPlace = AutoMovieMotionDance.IPlace;
  export type IStep = AutoMovieMotionDance.IStep;

  export interface ISteps extends Pick<AutoMovieMotionDance.ISteps, "steps"> {
    readonly closes?: AutoMovieMotionDance.ISteps["closes"];
    readonly lift?: number;
    readonly air?: number;
    readonly person?: string;
    readonly id?: string;
    readonly from?: IAutoMovieInstantReference;
  }

  /** The act `dances` from the begin of the staging where nothing else is stated. */
  export function steps({ person = "a", id = "dances", from = STAGE_START, lift = 0.03, air = 0.25, closes = 0.4, steps: raw, ...dance }: ISteps): IAutoMovieStagingGroup {
    const turns: Record<AutoMovieBodySide, number> = { left: 0, right: 0 };
    const [first, ...others] = raw.map((step): IStep => {
      turns[step.side] = step.foot.turn ?? 0;
      const facing = step.facing ?? (turns.left + turns.right) / 2;
      return { ...step, facing };
    });
    const endFacing = (turns.left + turns.right) / 2;
    return AutoMovieMotionDance.steps({ ...dance, steps: [first!, ...others], endFacing, lift, air, closes, id, location: here(), from, body: person, by: "scene", stood: STAGE_START });
  }

  /** Where a foot is when the body has gone to a place and stands there as at the begin. */
  export function footAt(side: AutoMovieBodySide, { x = 0, z = 0, turn = 0 }: IPlace): IPlace {
    const rests = { x: 0.1 * outOf(side), z: 0.04 };
    const turned = roundOf(rests, turn);
    return { x: x + turned.x - rests.x, z: z + turned.z - rests.z, turn };
  }

  /** A place turned to the left about the upright through the origin, by so many degrees. */
  export function roundOf({ x = 0, z = 0 }: Pick<IPlace, "x" | "z">, degrees: number): { readonly x: number; readonly z: number } {
    return AutoMovieGeometryQuaternion.rotateVector(rotatedBy("y", degrees), { x, y: 0, z });
  }

  type Omitted = "id" | "location" | "from" | "until" | "body" | "stood" | "closes" | "trails";
  type Sway<T> = T extends unknown ? Omit<T, Omitted> : never;
  export type ISway = Sway<AutoMovieMotionDance.ISway>;

  /** Eight beats of hips that go from side to side, and of hips that stay over the middle. */
  export const EIGHT_ASIDE = { passes: 3, ends: "far" } as const;
  export const EIGHT = { passes: 7 } as const;

  /** The person `a` dances on both feet: the act `dances`, which ends in the moment `stood`. */
  export function sways(sway: ISway): IAutoMovieStagingGroup {
    const start = { closes: 0.4, id: "dances", location: here(), from: STAGE_START, body: "a" };
    return AutoMovieMotionDance.sway(sway.aside === undefined ? { ...start, ...sway } : { ...start, ...sway, trails: 0.2 });
  }
}
