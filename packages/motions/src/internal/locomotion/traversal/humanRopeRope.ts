import { planRope } from "../../action-preparation/planRope";

/*
 * Crossings on an anchored rope: a hand-over-hand climb with a foot lock, an
 * alternating descent or a final rappel transfer, a hanging or monkey-crawl
 * traverse, and a swing to a named landing (`planRope`).
 */
/**
 * Climb, descend, traverse or swing on a named rope. It cancels no other
 * action and leaves no channel to overlays.
 */
export const humanRopeRope: typeof planRope = planRope;
