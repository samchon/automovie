import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

/*
 * The key pose of a hand seat placed on its bearers' locked hands. A hand
 * seat touches neither bearer's trunk: the borne body rests on the bearers'
 * locked arms and hands (US Army MD0001 §2-21, "Each bearer passes one arm
 * under the casualty's back and the other arm under the casualty's thigh";
 * §2-22, "Each bearer grasps his own left wrist with his right hand and grasps
 * the other bearer's right wrist with his left hand. This forms the seat
 * (packsaddle)"), so each borne region a lock
 * closes under lies on the palm that carries it, at the hands' carrying reach
 * before the bearer: the upper arm hanging and the forearm raised by the
 * elbow's carrying flexion. The placement is a translation of the key pose,
 * its own heading kept, that puts those regions on their palms in the least
 * squares; no stance or leg is fitted, and both bearers stand upright.
 */

/**
 * One lock of a bearer's hand under the borne body: the hand, and the borne
 * region it carries.
 */
export interface IHumanCarriedCouplingSeatSeat {
  /** The bearer's hand. */
  hand: AutoMovieHumanSide;

  /** The borne region resting on its palm. */
  at: AutoMovieHumanoidRegion;
}
