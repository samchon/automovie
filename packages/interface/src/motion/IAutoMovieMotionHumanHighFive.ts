import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { IAutoMovieMotionMeeting } from "./IAutoMovieMotionMeeting";

/**
 * A high five, a low five or a fist bump between two standing partners: both
 * bring one hand to one shared point between them and meet there at one shared
 * instant, the mutual goal the handshake uses (`motionMeeting`).
 *
 * The meeting point is the pair's mutual goal (`resolveMutualGoal` on both
 * acting arms as the handshake reads them, `handshake.arm`, as the handover
 * does): the action prefers the mean of the two crown heights for a high five,
 * of their waist heights for a low five and of their chest heights for a fist
 * bump (provisional), and the point lies at that height where both arms are the
 * same share of their comfortable reaches, moved down or up only as far as both
 * arms' reach demands. Partners of unequal stature therefore meet where the
 * shorter one can reach. Seated partners whose arms alone fall short lean their
 * trunks forward over the seat, the arm's target first, in equal shares of each
 * hip's flexion room (`HumanSeatedReach`, Chan and Dubey 1995); partners no
 * point lies within both arms of, leaned as far as they can, are refused, never
 * stretched. Each role's hand reaches it in the free-space transport time of
 * its distance (`motionHumanTiming.transport`); the pair meets when the slower
 * arrives, both stay 0.1 s (provisional, the rebound) and go back in the
 * reach's time. The palms (or the fists) face each other, each surface's skin
 * on the point exactly, so the two surfaces touch. A hand that strikes comes in
 * and goes out straight along the contact's normal over half a hand's length
 * (provisional), the two surfaces already facing each other a hand's length
 * apart, so neither hand passes through the other. In a low five the initiator
 * holds a palm up at hip height and only the responder strikes, slapping down
 * onto it.
 *
 * With `prop`, each role brings the prop its hand holds instead of the hand:
 * the prop's point (a glass's `lip`) comes to the shared point with the vessel
 * upright, so two glasses meet rim to rim as in a toast, and the hand keeps its
 * prop afterwards (`HumanHeld`).
 *
 * Events: the phrase instants, with `meet` at `ready` and `rebound` at `relax`;
 * both partners share `meet`.
 */
export namespace IAutoMovieMotionHumanHighFive {
  /** Parameters. */
  export interface IParams {
    /** The partner. */
    partner: string;

    /** The variant; `high` when absent. */
    kind?: IAutoMovieMotionHumanHighFive.Kind;

    /** The hand; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * The subject id of the prop the hand holds, whose point meets the
     * partner's in place of the hand: two glasses clinked in a toast. No prop
     * when absent.
     */
    prop?: string;

    /**
     * The prop's point that meets, one of its affordance ids; `lip` when
     * absent.
     */
    point?: string;

    /**
     * The film seconds the hands meet over (`IAutoMovieMotionMeeting.IWindow`),
     * which both roles give alike: they meet no earlier than `from`, each hand
     * leaving its rest only its own reach's time before, and part at `to`; the
     * natural meeting when absent.
     */
    window?: IAutoMovieMotionMeeting.IWindow;

    /**
     * A world point the hand is brought to in place of the pair's own meeting
     * point, metres: the one point several pairs meet at, as glasses in a toast
     * of four. The pair's shared instants are kept. The pair's own point when
     * absent.
     */
    at?: IAutoMovieVector3;
  }

  /** The meeting kind of a variant for a hand. The variants. */
  export type Kind = "high" | "low" | "fist";
}
