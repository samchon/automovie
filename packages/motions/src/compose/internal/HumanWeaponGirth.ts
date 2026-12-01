import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/*
 * The girths of a striking limb's capsules: the radii a shown leg's and a shown
 * arm's tapered capsules carry at their joints, and a capsule's radius at a
 * share of its axis.
 */
export namespace HumanWeaponGirth {
  /*
   * A shown leg's girths at its joints, metres, as its tapered capsules' radii:
   * the thigh narrows from its own radius at the hip to the shank's at the
   * knee, where the shown thigh meets the shank, and the shank from there to
   * the foot capsule's radius at the ankle (half the foot's depth,
   * `FOOT_RADIUS_SHARE`), which the foot keeps to the ball.
   * Parameter body: The leg's body.
   * Returns: The thigh's, the shank's and the foot's end radii.
   */
  export function legRadii(
    body: ILegRadiiBody,
  ): [GirthRadii, GirthRadii, GirthRadii] {
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const foot: number = FOOT_RADIUS_SHARE * m.ankleHeight;
    return [
      [m.thighRadius, m.shankRadius],
      [m.shankRadius, foot],
      [foot, foot],
    ];
  }

  /*
   * A shown arm's girths at its joints, metres, as its capsules' radii: the
   * upper arm narrows from its own radius at the shoulder to the forearm's at
   * the elbow, where the shown upper arm meets the forearm; the forearm and the
   * fist keep the forearm's radius, which places the fist's axis end one radius
   * behind the knuckles (`HumanWeapon.posed`).
   * Parameter body: The arm's body.
   * Returns: The upper arm's, the forearm's and the fist's end radii.
   */
  export function armRadii(
    body: IArmRadiiBody,
  ): [GirthRadii, GirthRadii, GirthRadii] {
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    return [
      [m.upperArmRadius, m.forearmRadius],
      [m.forearmRadius, m.forearmRadius],
      [m.forearmRadius, m.forearmRadius],
    ];
  }

  /*
   * A chain capsule's radius at a share of its axis from its first end.
   * Parameter radii: The capsule's two end radii, equal for one radius.
   * Parameter share: 0 at the first end, 1 at the other.
   * Returns: Metres.
   */
  export function girth(radii: GirthRadii, share: number): number {
    return radii[0] + (radii[1] - radii[0]) * share;
  }

  /** The `body` argument of `legRadii`. */
  export interface ILegRadiiBody {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "thighRadius" | "shankRadius" | "ankleHeight"
    >;
  }

  /** The `body` argument of `armRadii`. */
  export interface IArmRadiiBody {
    measure: Pick<
      IAutoMovieMotionHumanBody["measure"],
      "upperArmRadius" | "forearmRadius"
    >;
  }
}

/*
 * A capsule's radii at its two axis ends, metres: equal for a capsule of one
 * radius.
 */
type GirthRadii = readonly [number, number];

/*
 * The foot capsule's radius as a share of the ankle height (provisional: half
 * the foot's depth).
 */
const FOOT_RADIUS_SHARE: number = 0.5;
