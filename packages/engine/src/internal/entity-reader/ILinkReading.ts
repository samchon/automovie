import type { ISegmentColliders } from "./ISegmentColliders";

/* A link with what its plan's reader reads of it. */
export interface ILinkReading {
  /* Its children's places. */
  children: readonly number[];

  /* The faces of its own body, when it has one child and a usable collider. */
  colliders: ISegmentColliders | undefined;
}
