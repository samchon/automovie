import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * How far a planted foot slides, the one rule every capture case measures foot
 * slip by.
 *
 * A planted foot rolls through the rockers of stance (Perry and Burnfield): on
 * its heel, flat, then on its ball and its toe pad. Its contact at an instant
 * is its declared pivot or, for an ordinary plant, its lowest sole socket,
 * the heel winning a tie within a
 * micrometre, then the ball, so a flat foot does not flicker between sockets. A
 * socket that is not the lowest is lifted and free to travel: a ball a few
 * millimetres up in the forefoot rocker turns about the toe pad and is not
 * sliding. The slip is the contact's horizontal distance from where that socket
 * first was the contact in the same plant window; the anchor is kept for the
 * whole window, so a socket that leaves the floor and returns is still measured
 * from where it first stood. The sockets come from `HumanFoot.sockets`, the one
 * place that puts them on displayed bones.
 */
export namespace FootSlip {
  /*
   * Where each socket first was the contact in one plant window.
   */
  export type Anchors = Partial<
    Record<IAutoMovieMotionHumanFoot.ISocket["socket"], IAutoMovieVector3>
  >;

  /*
   * The contact of a foot, including a named pivot around which the other
   * sockets travel even when they touch the floor.
   * Parameter sole: The foot's sockets, in tie order.
   * Parameter socket: The held socket of a pivot.
   * Returns: The named socket or the lowest for an unspecified contact.
   */
  export function contact(
    sole: IAutoMovieMotionHumanFoot.ISocket[],
    socket?: IAutoMovieMotionHumanFoot.Socket,
  ): IAutoMovieMotionHumanFoot.ISocket {
    if (socket !== undefined) {
      for (const point of sole) if (point.socket === socket) return point;
      throw new Error(`Missing held sole socket ${socket}`);
    }
    let lowest: IAutoMovieMotionHumanFoot.ISocket = sole[0]!;
    for (const p of sole) if (p.point.y < lowest.point.y - 1e-6) lowest = p;
    return lowest;
  }

  /*
   * The slip of a contact within a plant window.
   * Parameter anchors: Where each socket first was the contact in this plant
   * window, which this fills.
   * Parameter at: The contact now.
   * Returns: Its horizontal distance from its anchor, metres.
   */
  export function drift(
    anchors: Anchors,
    at: IAutoMovieMotionHumanFoot.ISocket,
  ): number {
    const anchor: IAutoMovieVector3 = anchors[at.socket] ?? at.point;
    anchors[at.socket] = anchor;
    return Math.hypot(at.point.x - anchor.x, at.point.z - anchor.z);
  }
}
