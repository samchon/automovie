import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * The bone that a place is fixed to: a partner's palm, one's own knee, or the
 * hand that carries the prop to be touched.
 *
 * The place goes where the solved bone takes it. Two bodies that are joined in
 * this way are solved together.
 */
export interface IBodyMount {
  readonly performer: string;
  readonly bone: AutoMovieHumanoidBone;
}
