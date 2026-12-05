/*
 * A planted foot of a stepping gait as its leg can hold it under a hip
 * (`walkReach.ground` places each stance by it): a stance whose shank leans
 * toward the ankle's dorsal limit raises its heel about its ball
 * (`walkLeg.heelRise`), or lowers its toes about its heel in the heel rocker,
 * the heel rise its flat foot would keep coming in by the heel rocker's
 * progress so the rocker hands over to the ball with the same height and rate;
 * one whose thigh would trail more than `TRAIL` raises its heel further, by the
 * same rounded rule from `EASE` short of it on; a foot pivots on its toe pad by
 * the turn it is given; and a foot whose leg leans further to its side than
 * `SIDE` rolls onto the border nearer its hip.
 */

/**
 * The furthest a planted leg's thigh trails behind vertical, degrees: the 20°
 * of terminal stance (Perry and Burnfield), inside the hip's 30° extension.
 */
export const WALK_REACH_STANCE_TRAIL: number = 20;
