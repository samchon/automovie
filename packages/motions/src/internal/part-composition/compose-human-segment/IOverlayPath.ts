import type { OverlayWrite } from "./OverlayWrite";

/** The independent overlays already selected in this branch of one read. */
export interface IOverlayPath {
  /** The last included overlay's predecessor. */
  previous: IOverlayPath | undefined;

  /** The included overlay's writer. */
  write: OverlayWrite;

  /** The latest of the selected overlays' entries, with overlap slack. */
  start: number;

  /** The earliest of the selected overlays' ends. */
  end: number;
}
