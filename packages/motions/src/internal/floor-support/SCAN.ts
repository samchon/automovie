/*
 * The trunk as a constraint on a floor law's way between two of its postures.
 * Arm angles blended between two postures can carry a forearm through the body
 * deeper than either end holds it: rolling from the back onto a side, the lower
 * elbow bends before the shoulder has brought the arm forward, and the forearm
 * passes through the belly; the same happens lowering into prone and into a
 * cross-legged seat. A person lets that elbow out instead. So an arm whose room
 * (`HumanArmClearance.prepareRoom`) exceeds the ends' room blended by the same
 * weight takes the least turn at the shoulder and the elbow that brings it back
 * within it (`HumanArmClearance.prepareCleared`); an arm no deeper than its ends is left as
 * blended.
 */

/**
 * The fewest shares of a key-to-key blend read once to find whether any arm
 * leaves its room.
 */
export const SCAN: number = 16;
