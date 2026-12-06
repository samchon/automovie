import type { CastRole } from "./CastRole";

/**
 * A role of the cast and the performer who plays it.
 */
export interface ICast {
  role: CastRole;
  subject: string;
}
