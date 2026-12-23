import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * A relay baton pass, one role of it, performed over a run (`AutoMovieMotionHumanChain.over`):
 * the outgoing runner's hand goes back, open, palm back and fingers down (the
 * upsweep), and the incoming runner's passing hand meets that palm at a film
 * second both roles state alike (`time`).
 *
 * Each arm leaves the run's swing over its reach's transport time before `time`
 * and goes back to the swing after the authored handover hold.
 *
 * The free distance is the composition's (where the two runs put the runners at
 * `time`). The runners do not adjust their speed to meet.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanRelayPass {
  /** Parameters. */
  export type IParams = IIncoming | IOutgoing;

  /** The runner who brings the baton. */
  export interface IIncoming extends IBase {
    /** The role. */
    role: "incoming";

    /** The carried baton; the pass is mimed when absent. */
    baton?: string;

    /**
     * The baton's point that is pushed into the outgoing hand. The fist meets
     * the palm when absent.
     */
    end?: string;

    /** The partner's passing hand, this runner's side when absent. */
    partnerHand?: AutoMovieHumanSide;
  }

  /** The runner who takes the baton. */
  export interface IOutgoing extends IBase {
    /** The role. */
    role: "outgoing";

    /**
     * Where the runner holds its open palm for the pass: the palm's centre from
     * the pelvis along the runner's own root frame (`+Z` ahead, `+Y` up, `+X` to
     * the runner's left), metres. The origin is where the pelvis stands over the
     * rig origin at rest, and it rides the root, so `{ x: -0.2, y: 0.1, z: -0.3
     * }` holds a right palm back beside the hip. No measured study places it.
     */
    palm: IAutoMovieVector3;
  }

  /** What both roles state. */
  export interface IBase {
    /** The other runner. */
    partner: string;

    /**
     * The film second the incoming hand meets the outgoing palm; both roles
     * give the same one.
     */
    time: number;

    /**
     * This runner's passing hand. When absent, the outgoing runner's hand on
     * the side of its palm, the hand that carries the incoming runner's baton,
     * or the dominant hand of a mimed pass.
     */
    hand?: AutoMovieHumanSide;

    /** The takeover zone the baton must pass in; unchecked when absent. */
    zone?: IAutoMovieMotionHumanRelayPass.IZone;
  }

  /**
   * A relay takeover zone on the track: the lane's middle at the zone's entry
   * line and at its exit line, world metres on the floor. The pass at `time`
   * must fall between them (World Athletics TR24.19: a 30 m zone).
   */
  export interface IZone {
    /** The lane's middle on the zone's entry line, world metres. */
    from: IAutoMovieVector3;

    /** The lane's middle on the zone's exit line, world metres. */
    to: IAutoMovieVector3;
  }
}
