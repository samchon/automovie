/*
 * The bend pole of an arm laid on a goal: its elbow pushed out along the
 * olecranon. A nearly straight arm's elbow lies on the line from the shoulder
 * to the hand, so as a bend hint it names no side and the arm's solve may take
 * either branch from one sample to the next, flipping the arm about that line.
 * The olecranon is the way the elbow goes as the arm bends: opposite to where
 * an elbow flexion carries the hand, read by flexing the posture's elbow `FLEX`
 * degrees.
 */
/**
 * How far the pole stands out along the olecranon, a share of the forearm
 * (provisional).
 */
export const HUMAN_ELBOW_POLE_POLE: number = 0.5;
