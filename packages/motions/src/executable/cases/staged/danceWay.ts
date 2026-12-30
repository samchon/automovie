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

  /**
   * A footfall. Without `hips` or `facing` the hips face ahead, without `air` the foot flies as long as the dance says,
   * and without `bears` the whole sole of the other foot carries the weight.
   */
  export interface IStep extends Pick<AutoMovieMotionDance.IStep, "name" | "at" | "until" | "side" | "foot" | "rises" | "ball">, Partial<Pick<AutoMovieMotionDance.IStep, "bears">> {
    readonly hips?: IPlace;
    readonly facing?: number;
    readonly air?: number;
  }

  export interface ISteps {
    readonly steps: readonly [IStep, ...IStep[]];
    readonly opening: AutoMovieMotionDance.ISteps["opening"];
    readonly endFacing: NonNullable<AutoMovieMotionDance.ISteps["endFacing"]>;
    readonly closes?: AutoMovieMotionDance.ISteps["closes"];
    readonly lift?: number;
    readonly air?: number;
    readonly person?: string;
    readonly id?: string;
    readonly from?: IAutoMovieInstantReference;
  }

  /** The act `dances` from the begin of the staging where nothing else is stated. */
  export function steps({ person = "a", id = "dances", from = STAGE_START, lift = 0.03, air = 0.25, closes = 0.4, steps: raw, opening, endFacing }: ISteps): IAutoMovieStagingGroup {
    const [first, ...others] = raw.map(({ hips, facing, ...step }): AutoMovieMotionDance.IStep =>
      ({ air, bears: "Sole", ...step, ...(hips === undefined ? { facing: facing ?? 0 } : { hips }) }));
    const close = closes === null ? { closes } : { closes, endFacing };
    return AutoMovieMotionDance.steps({ ...close, opening, steps: [first!, ...others], lift, id, location: here(), from, body: person, by: "scene", stood: STAGE_START });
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

  type Omitted = "id" | "location" | "from" | "until" | "body" | "stood" | "closes" | "overlap" | "trails";
  type Sway<T> = T extends unknown ? Omit<T, Omitted> : never;
  export type ISway = Sway<AutoMovieMotionDance.ISway>;

  /** Eight beats of hips that go from side to side, and of hips that stay over the middle. */
  export const EIGHT_ASIDE = { passes: 3, ends: "far" } as const;
  export const EIGHT = { passes: 7 } as const;

  /** The person `a` dances on both feet: the act `dances`, which ends in the moment `stood`. */
  export function sways(sway: ISway): IAutoMovieStagingGroup {
    const start = { closes: 0.4, overlap: 0.2, id: "dances", location: here(), from: STAGE_START, body: "a" };
    return AutoMovieMotionDance.sway(sway.aside === undefined ? { ...start, ...sway } : { ...start, ...sway, trails: 0.2 });
  }
}
