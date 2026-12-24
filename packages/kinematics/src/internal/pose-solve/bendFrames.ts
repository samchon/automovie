import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";

/** The four frames from which the free turn of a chain is read. */
interface IBendFrames {
  /** Where the chain hangs: its first joint. */
  readonly root: IAutoMovieResolvedFrameFixed;

  /** The joint that shows the turn. */
  readonly joint: IAutoMovieResolvedFrameFixed;

  /** The end that is held. */
  readonly site: IAutoMovieResolvedFrameFixed;

  /** The link at which the chain begins. The rule is stated in its axes. */
  readonly from: IAutoMovieResolvedFrameFixed;
}

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Name the frames of one chain with a rule for its free turn. */
export function bendFrames(
  { body, rig }: IPoseProblem.IBody,
  end: number,
): IBendFrames {
  const { from, site, links, bend } = rig.ends[end]!;
  const { on } = rig.rig.sites![site]!;
  const at = (
    link: number,
    transform: IAutoMovieRigidTransform = ORIGIN,
  ): IAutoMovieResolvedFrameFixed => ({
    type: "fixed",
    body,
    link,
    site: -1,
    transform,
  });
  return {
    root: at(links[0]!),
    joint: at(bend),
    site: at(rig.sites[site]!.link, on.type === "link" ? on.frame : ORIGIN),
    from: at(from),
  };
}
