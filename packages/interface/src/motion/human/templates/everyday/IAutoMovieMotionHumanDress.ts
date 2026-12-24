import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanDrawFromCarrier } from "../carrier/IAutoMovieMotionHumanDrawFromCarrier";
import type { IAutoMovieMotionHumanSheath } from "../interaction/IAutoMovieMotionHumanSheath";

/** The parameter types of the Dress methods. */
/**
 * Putting on a hat or a pair of glasses held in one hand, with both hands,
 * while standing.
 *
 * The item is the wearable prop the hand holds since a pick-up (`prop`, by its
 * `hold`): that hand carries it, rigid in the hand (`motionHumanHeld`), so that
 * its own `wear` socket comes onto the head's region it is worn on
 * (`HumanWorn`: a hat's on the crown, a pair of glasses' on the nose's bridge),
 * spectacles facing the way the body faces and a hat, round about its crown, at
 * whichever turn the arm, fitted within its ranges, brings the wear socket
 * nearest the crown at (the shared chooser, `HumanFreedomChoice`, the turn a
 * wrapped freedom); from the stroke it is worn on the head
 * (`IAutoMovieMotionHumanActionPlan.wears`) and the hand lets go. The other
 * hand steadies it at a place on the performer's own head, read on the posture
 * so it follows the head: a hat's brim at the side of the head's girth (`HAT`,
 * provisional), the palm on the head's own surface; a pair of glasses' temple
 * just before the ear, the index finger pointing back along it. Both hands rise
 * to a place a quarter of the forearm before the item's final place in front of
 * the face (the item held up), then move it onto the head in a stroke, hold it
 * a moment and return. The reach takes the aimed movement time (McIntosh et al.
 * 2018), the stroke a beat, both provisional. The shoulder's elevation stays
 * within the functional ranges of daily tasks (flexion 121, abduction 128
 * degrees, Namdari et al. 2012, J Shoulder Elbow Surg 21:1177), which the
 * capture checks. Events: the phrase's `ready` (item held up), `strokeStart`,
 * `stroke` (item on), `relax` (hands off).
 *
 * Not yet: the jacket through rigid sleeve sockets, shoes and socks while
 * seated, zips and buttons (garment sockets as props), and a watch on the other
 * wrist.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanDress {
  /**
   * The parameters of `drawFromCarrier`: the staged pair, the drawing hand and
   * the other hand's pull.
   *
   * The pair is the sheath's staged record, which names the blade, the
   * carrier and the sockets the draw runs between.
   */
  export interface IDrawFromCarrier {
    /** The staged blade and carrier. */
    sheath: IAutoMovieMotionHumanSheath.IStaged;

    /** The drawing hand; the dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * The other hand's pull on a worn carrier, for a blade longer than the arm
     * draws alone; the carrier holds still when absent.
     */
    pull?: IAutoMovieMotionHumanDrawFromCarrier.IPull;
  }

  /** The parameters of `putDownAperture`: the staged pair and the holding hand. */
  export interface IPutDownAperture {
    /** The staged blade and carrier. */
    sheath: IAutoMovieMotionHumanSheath.IStaged;

    /** The holding hand; the dominant hand when absent. */
    hand?: AutoMovieHumanSide;
  }

  /** Parameters. */
  export interface IParams {
    /** The item: where it is worn and how the free hand steadies it. */
    item: IAutoMovieMotionHumanDress.Item;

    /**
     * The wearable's prop subject, held since a pick-up: its `wear` socket is
     * put on the head (`AutoMovieArchetypeWearable.create`'s contacts).
     */
    prop: string;

    /**
     * The hand that holds it; the one the entry holds it in when absent,
     * `right` if neither.
     */
    hand?: AutoMovieHumanSide;

    /** How it is performed. */
    manner?: IAutoMovieMotionManner;
  }

  /**
   * A hand's place for an item on a posture, and the surface laid there. An
   * item put on.
   */
  export type Item = "hat" | "glasses";

  /**
   * A hand's place for an item on a posture, and the surface laid there. Result
   * returned by dress.place. The point, the normal the hand's surface is laid
   * against, the surface and where its forward points: a palm flat on the head
   * with the fingers ahead, or an index finger pointing back along the temple
   * with the palm toward the head.
   */
  export interface IPlaceResult {
    /** Dressing contact point in world metres. */
    point: IAutoMovieVector3;
    /** Outward target normal in world coordinates. */
    normal: IAutoMovieVector3;
    /** Hand surface placed on the item: palm for a hat, index tip for glasses. */
    surface: IAutoMovieMotionHumanHand.Surface;
    /**
     * Preferred fingers direction in world coordinates, derived from the item's
     * wearing orientation.
     */
    forward: IAutoMovieVector3;
  }
}
