/*
 * The force exchange's mechanics moved to the public owner
 * `AutoMovieMotionHumanForceExchange`. This path stays only for readers outside
 * the grappling migration (`next/AutoMovieMotionHumanGrapple`, the website's
 * motion inventory) until their lanes repoint them; delete it then.
 */
export { AutoMovieMotionHumanForceExchange as HumanForceExchange } from "../../authoring/AutoMovieMotionHumanForceExchange";
