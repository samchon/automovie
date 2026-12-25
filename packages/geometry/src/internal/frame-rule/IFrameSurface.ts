import type { ISurfaceLineBody } from "../surface-line/ISurfaceLineBody";
import type { IFramePlace } from "./IFramePlace";

/** A solid onto which a frame can be laid. */
export interface IFrameSurface {
  /** The link that carries it. */
  readonly link: IFramePlace;

  /** The prepared solid. */
  readonly solid: ISurfaceLineBody;

  /** Whether the solid is given in world axes, not in those of its link. */
  readonly inWorld: boolean;
}
