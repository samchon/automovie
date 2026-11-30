import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * How much of its speed and step a walk keeps when the body does not face the
 * way it goes: all of it forward, `BACKWARD` going backward, and going sideways
 * the step that does not cross the feet, the feet's rest separation, blended by
 * the squared cosine and sine of the angle between the way and the facing at
 * the walk's start. The cadence is the gait's own either way.
 */
export namespace walkFacing {
  /*
   * The share of the forward walking speed a backward walk keeps: the ratio of
   * the backward to the forward walk-to-run transition speeds of the same young
   * adults, 1.58 +/- 0.16 against 1.99 +/- 0.20 m/s (Hreljac et al. 2005, J
   * Sports Sci Med 4:446, 12 adults on a treadmill); cadence is the same either
   * way (Laufer 2005, J Gerontol A 60:627, 30 young adults on a walkway), so
   * the stride carries the ratio.
   */
  export const BACKWARD: number = 1.58 / 1.99;

  /*
   * The tagged selection of a facing, where it enters either gait route.
   * Untagged facings predate the tag; the type gives each the other's fields
   * as `never`, so its `yaw` tells them apart.
   */
  export function admit(
    facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined,
  ): IAutoMovieMotionHumanWalkFacing.Selection | undefined {
    if (facing === undefined || facing.type !== undefined) return facing;
    return facing.yaw === undefined
      ? {
          type: "toward",
          toward: facing.toward,
          ...(facing.turn === undefined ? {} : { turn: facing.turn }),
        }
      : { type: "yaw", yaw: facing.yaw };
  }

  /*
   * The share of its walking speed and step a walk keeps going a way it does
   * not face.
   * Parameter body: The body.
   * Parameter entry: The state the walk starts from; its feet's midpoint is where
   * the way and the facing are read.
   * Parameter way: The walk's points: its first `via`, or `to`.
   * Parameter facing: Which way the body faces.
   * Parameter longest: The forward gait's longest step, metres.
   * Returns: The share, in (0, 1].
   */
  export function share(
    body: IAutoMovieMotionHumanBody,
    entry: IAutoMovieMotionHumanEntryState,
    way: IShareWay,
    facing: IAutoMovieMotionHumanWalkFacing.Selection,
    longest: number,
  ): number {
    const from: IAutoMovieVector3 = {
      x: (entry.feet.left.ankle.x + entry.feet.right.ankle.x) / 2,
      y: 0,
      z: (entry.feet.left.ankle.z + entry.feet.right.ankle.z) / 2,
    };
    const first: IAutoMovieVector3 = way.via?.[0] ?? way.to;
    if (Math.hypot(first.x - from.x, first.z - from.z) < 1e-6) return 1;
    const goes: number = Math.atan2(first.x - from.x, first.z - from.z);
    const faces: number =
      facing.type === "yaw"
        ? (facing.yaw * Math.PI) / 180
        : Math.atan2(facing.toward.x - from.x, facing.toward.z - from.z) +
          ((facing.turn ?? 0) * Math.PI) / 180;
    const off: number = goes - faces;
    const across: number = Math.min(
      1,
      (Math.abs(body.rest.get("leftFoot")!.x) +
        Math.abs(body.rest.get("rightFoot")!.x)) /
        longest,
    );
    return (
      Math.cos(off) ** 2 * (Math.cos(off) >= 0 ? 1 : BACKWARD) +
      Math.sin(off) ** 2 * across
    );
  }
}

/*
 * The record of `IShareWay`'s site.
 */
type IShareWay = { to: IAutoMovieVector3; via?: readonly IAutoMovieVector3[] };
