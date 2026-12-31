/** The choice by which a joint either moves or holds its two sides together for good. */
export interface IPartTravel {
  /** An axis of the draw around the part. */
  readonly axis: string;

  /** The option under which it moves. */
  readonly moving: string;

  /** The option under which both sides are fixed as they stand at rest. */
  readonly fixed: string;
}
