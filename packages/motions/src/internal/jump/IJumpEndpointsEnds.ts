import { type IJumpStateState } from "./IJumpStateState";

/*
 * One preparation of the achieved endpoints shared by flight goals and COM.
 */

/**
 * Achieved terminal push and touchdown states.
 */
export interface IJumpEndpointsEnds {
  /**
   * Achieved push end after lowering and physical fitting.
   */
  start: IJumpStateState;
  /**
   * Achieved first planted landing pose.
   */
  end: IJumpStateState;
}
