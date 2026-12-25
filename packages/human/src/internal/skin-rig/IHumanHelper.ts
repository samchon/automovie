import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ClinicalAxis } from "../humanoid-rom/ClinicalAxis";
import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";

/**
 * A link that only carries skin, such as a lid, a part of the tongue or a step in the twist of a
 * forearm.
 *
 * It slides from rest and then turns by its clinical angles, each where it has a range.
 */
export interface IHumanHelper {
  /** Name of the link, unique in the skeleton. */
  bone: string;

  /** The bone or the earlier helper that carries it. */
  parent: string;

  /** Its place in the parent at rest, metres. The scale is one. */
  rest: IAutoMovieTransform;

  /** Range of each clinical angle, degrees. `null` leaves the angle out. */
  constraint: Pick<IHumanJointLimits, "flexion" | "abduction" | "twist">;

  /** How far it slides along the axes of its parent, metres. Each range holds zero. */
  slide?: IHumanHelper.ISlide;

  /** Its clinical axes in its own frame at rest. Omitted, the usual ones. */
  axes?: IHumanJointAxes;

  /** What it takes of the angles of a bone, as a lid follows its eye. */
  follow?: IHumanHelper.IFollow;

  /** Its place in the spread of the twist of its parent. It then has no angles of its own. */
  segmentTwist?: IHumanHelper.ISegmentTwist;

  /** The helper that closes a fissure with it. */
  closure?: IHumanHelper.IClosure;
}
export namespace IHumanHelper {
  /** The ends of a slide. */
  export interface ISlide {
    min: IAutoMovieVector3;
    max: IAutoMovieVector3;
  }

  /** The shares that a helper takes of the angles of one bone. */
  export interface IFollow {
    /** The bone. */
    source: string;

    /** The shares, which add up. */
    terms: ITerm[];
  }

  /** A share of one angle. A lid follows its eye down by another share than up. */
  export interface ITerm {
    /** The angle of the bone. */
    from: ClinicalAxis;

    /** The angle of the helper. */
    to: ClinicalAxis;

    /** Share of a positive angle. */
    positive: number;

    /** Share of a negative angle. */
    negative: number;
  }

  /** The spread of a twist along a segment, which `IAutoMovieSkinTwist` states of any rig. */
  export interface ISegmentTwist {
    /** The bone that the twist of the segment is measured from, or `null` for a segment that keeps it. */
    parent: string | null;

    /** The bone at the far end whose twist the segment takes up, or `null`. */
    end: string | null;

    /** Place along the segment: 0 at its start, 1 at its end. */
    fraction: number;

    /** The bone of the segment carries the twist of its far end already. */
    carriesEnd?: boolean;
  }

  /** The end of a closing turn, where the margins of two helpers meet. */
  export interface IClosure {
    /** The helper on the other side, which closes by a negative angle. */
    opposite: string;

    /** The angle by which both close. */
    axis: ClinicalAxis;

    /** Sum of both closing turns at which the margins meet, degrees above zero. */
    contact: number;
  }
}
