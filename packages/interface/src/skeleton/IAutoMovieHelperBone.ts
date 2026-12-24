import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { AutoMovieSkinHelperBone } from "./AutoMovieSkinHelperBone";
import type { AutoMovieSkinJoint } from "./AutoMovieSkinJoint";
import type { IAutoMovieHelperClosure } from "./IAutoMovieHelperClosure";
import type { IAutoMovieHelperFollow } from "./IAutoMovieHelperFollow";
import type { IAutoMovieHelperSegmentTwist } from "./IAutoMovieHelperSegmentTwist";
import type { IAutoMovieHelperSlide } from "./IAutoMovieHelperSlide";
import type { IAutoMovieJointAxes } from "./IAutoMovieJointAxes";
import type { IAutoMovieJointConstraint } from "./IAutoMovieJointConstraint";

/**
 * A joint a pose moves beyond the humanoid bones, such as a tongue segment or
 * an eyelid.
 *
 * The helper rides `parent` at `rest`. Its pose in `IAutoMoviePose.helpers`
 * turns it about `axes` by clinical angles, composed after `rest.rotation` as
 * a humanoid bone's articulation is, and slides its origin by a translation in
 * the parent's frame.
 * `IAutoMovieModel.expressionJoints` add to that pose, `follow` adds a
 * share of a humanoid bone's angles where the pose is placed, and the
 * skeleton's `drivers` add their interpolated articulations. Each angle is
 * clamped to `constraint` and each slide axis to `slide`, then a `closure`
 * stops two helpers where their margins meet and the skeleton's `floors` stop
 * the helpers that rest on them. A helper with
 * `segmentTwist` turns by its share of a limb segment's twist instead.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieHelperBone {
  /**
   * Helper identifier, unique among the skeleton's helpers and the roll
   * helpers of its skins.
   */
  bone: AutoMovieSkinHelperBone;

  /**
   * The humanoid bone or helper this helper rides. A parent helper precedes
   * its children in `IAutoMovieSkeleton.helpers`.
   */
  parent: AutoMovieSkinJoint;

  /**
   * Rest local transform relative to `parent`, metres. Rest scale is ignored,
   * as it is for a humanoid bone.
   */
  rest: IAutoMovieTransform;

  /**
   * Range of each clinical axis in degrees. A `null` axis holds the helper at
   * zero on that axis.
   */
  constraint: Pick<IAutoMovieJointConstraint, "flexion" | "abduction" | "twist">;

  /**
   * Range of the slide on each axis of the parent's frame. Omitted or `null`,
   * the helper does not slide.
   */
  slide?: IAutoMovieHelperSlide | null;

  /**
   * The local axes the helper's flexion, abduction and twist turn about, in its
   * rest frame. Omitted, the default basis: flexion about X, abduction about Z
   * and twist about Y.
   */
  axes?: IAutoMovieJointAxes;

  /**
   * The share of a humanoid bone's angles this helper adds to its own, as an
   * eyelid follows its eye. Omitted or `null`, it follows nothing.
   */
  follow?: IAutoMovieHelperFollow | null;

  /**
   * The share of a limb segment's twist that turns this helper, replacing its
   * clinical angles; its slide and scale still apply. Its `parent` is then the
   * segment's humanoid bone. Omitted or `null`, none.
   */
  segmentTwist?: IAutoMovieHelperSegmentTwist | null;

  /**
   * Where this helper meets the helper closing a fissure with it, as the
   * upper lid meets the lower lid. Applied after the clamp to `constraint`.
   * Omitted or `null`, nothing stops it short of its range.
   */
  closure?: IAutoMovieHelperClosure | null;
}
