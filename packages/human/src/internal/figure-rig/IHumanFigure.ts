import type {
  IAutoMovieHumanEyeTurn,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanJointFollow } from "../humanoid-rom/IHumanJointFollow";
import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import type { IHumanJointStrengthPerson } from "../joint/read-human-joint-strength/IHumanJointStrengthPerson";
import type { IHumanFaceMarks } from "../model/IHumanFaceMarks";
import type { IHumanJawJoint } from "../model/IHumanJawJoint";
import type { IHumanSegment } from "../model/IHumanSegment";
import type { humanSegmentGeometry } from "../model/humanSegmentGeometry";
import type { IFigurePalms } from "./IFigurePalms";

/** What the rig of one person is made of. */
export interface IHumanFigure {
  /** Centres and tips of the joints in the T-pose, metres. */
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];

  /** Axes that a bone of this body has of its own, by its name. */
  readonly axes: ReadonlyMap<string, IHumanJointAxes>;

  /** The ranges of the joints of this body, by the name of the bone. */
  readonly limits: Readonly<Partial<Record<string, IHumanJointLimits>>>;

  /** How a bone goes along with another one, as the skin of this body reads it. */
  readonly follows: readonly IHumanJointFollow[];

  /** Each rigid part with its place in the tree and its solids, parents first. */
  readonly solids: Extract<ReturnType<typeof humanSegmentGeometry>, { success: true }>["value"];

  /** The palms and the other shared regions of the body, or `null` to find the palms on the solids and have no other. */
  readonly palms: IFigurePalms["regions"];

  /** The hinge of the jaw as the skin has it, or `null` where it cannot be placed. */
  readonly jaw: IHumanJawJoint | null;

  /** Nose and ears by the measures of the head, or `null` where those are unknown. */
  readonly face: IHumanFaceMarks | null;

  /** How far the eyes turn, or `undefined` where nothing is known of the person's own. */
  readonly eyeTurn: IAutoMovieHumanEyeTurn | undefined;

  /** The masses of the same parts, or `null` where nobody weighed the person. */
  readonly segments: readonly IHumanSegment[] | null;

  /** Whose strength is read, or `null` where sex, stature or mass is unknown. */
  readonly person: IHumanJointStrengthPerson | null;
}
