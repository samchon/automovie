import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeleton,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_CANONICAL_BODY_DIGIT_SHARES } from "../../internal/canonical-body/canonical-body/HUMAN_CANONICAL_BODY_DIGIT_SHARES";
import { HUMAN_CANONICAL_BODY_REFLECTION } from "../../internal/canonical-body/canonical-body/HUMAN_CANONICAL_BODY_REFLECTION";
import { humanCanonicalBodyDisplay } from "../../internal/canonical-body/canonical-body/humanCanonicalBodyDisplay";
import { humanCanonicalBodyPlace } from "../../internal/canonical-body/canonical-body/humanCanonicalBodyPlace";
import { humanCanonicalBodyPrepare } from "../../internal/canonical-body/canonical-body/humanCanonicalBodyPrepare";
import { humanCanonicalBodyPrepareDisplay } from "../../internal/canonical-body/canonical-body/humanCanonicalBodyPrepareDisplay";

/**
 * Prepare and pose the stock polygon body on the canonical VRM T-pose rig. The
 * rig is right-handed with +Y up, +Z forward, and +X toward the body's left.
 * The draw data uses Human's registered axes (+X forward, +Y up, +Z left). The
 * two frames are related by swapping X and Z.
 */
export namespace AutoMovieHumanCanonicalBody {
  /**
   * Each finger's and the thumb's phalanx radius as a share of the hand's
   * girth radius (hand circumference over the metacarpal heads / 2 pi), by
   * bone. Read on the f1 reference's skin: each phalanx's girth on the plane
   * square to its bone at its middle (the proximal phalanx at 0.65 of its
   * length, past the webs), over f1's hand circumference of 184 mm (29.29 mm
   * radius). Ratios to the index finger at the same joint are 1.01 to 1.03
   * (middle), 0.94 to 0.96 (ring) and 0.84 to 0.87 (little), as the Greiner
   * 1991 database's joint breadths run (about 1.00, 0.93 and 0.82 to 0.85).
   * The thumb's metacarpal takes its proximal phalanx's share: its own
   * section runs through the thenar. One person's values, provisional
   * (#3205). Every finger at the stature girth (0.03 of stature, 8.38 mm on
   * f1) made the little finger as thick as the thumb, and a die held by the
   * ring and little fingers met the little finger's proximal phalanx before
   * its pad.
   */
  export const DIGIT_SHARES = HUMAN_CANONICAL_BODY_DIGIT_SHARES;

  /**
   * Prepare the stock skeleton, joint map and contact profile once for a
   * performer. Preparation scales the Human bind to metres, reflects it and
   * straightens the arms, fingers and legs into the canonical T-pose. The feet
   * keep their bind orientation. The lowest foot joint or tip sphere touches Y
   * = 0, and each measured heel plane follows the final ankle translation.
   *
   * Each humanoid joint has identity rest rotation. Extra Human joints follow
   * their rig carriers, and the hallux root sets the toes pivot. The stock
   * profile reads the same joint centres, girth radii and heel planes as the
   * drawing. The ear ray starts at the measured upper ear station relative to
   * the head. Girth radii use the resolved circumferences divided by 2π, with
   * the stock jaw and eye radii supplied by their model conventions and each
   * finger's and the thumb's phalanx its own share of the hand's girth radius
   * (`DIGIT_SHARES`). The anthropometry carries the hand breadth across the
   * knuckles, the mean of both hands' given breadths, a hand without one taking
   * the breadth its body predicts from stature and hand circumference
   * (`AutoMovieHumanArmConstruction.expected`).
   *
   * @param params Human measurements and shape parameters used by the stock
   *   bind and girth laws.
   * @param options Required positive body mass in kilograms and the
   *   skeleton/profile id.
   * @returns A canonical T-pose body in metres, reusable for placement, drawing
   *   and contact, with the identity measures the rig cannot give.
   */
  export function prepare(
    params: IAutoMovieHumanParameters,
    options: IAutoMovieHumanCanonicalBody.IPrepareOptions,
  ): IAutoMovieHumanCanonicalBody.IBody {
    return humanCanonicalBodyPrepare(params, options);
  }

  /**
   * Place the original Human joints under a canonical rig pose. Each joint's
   * rest offset follows the world rotation and translation of its carrier.
   * Placements use canonical world axes and metres.
   *
   * @param body The canonical body returned by prepare.
   * @param pose The pose of that body's skeleton in the canonical clinical
   *   axes.
   * @returns Current joint centres and carrier rotations in body.joints order.
   */
  export function place(
    body: IAutoMovieHumanCanonicalBody.IBody,
    pose: IAutoMoviePose,
  ): IAutoMovieHumanCanonicalBody.IPlacement[] {
    return humanCanonicalBodyPlace(body, pose);
  }

  /**
   * Read rest bones and current placements in Human's registered frame, in
   * metres. The rest data always describe the canonical T-pose expressed in
   * that frame. An omitted pose yields the rest centres with identity placement
   * rotations. With a pose, the output rotates and places each rig-carried
   * joint before converting its world transform to the display frame.
   *
   * Render the records under REFLECTION to put them in the canonical scene.
   * Three.js reverses face winding for that reflected world matrix.
   *
   * @param body The canonical body returned by prepare.
   * @param pose A pose of the body's canonical skeleton, or omit it for the
   *   T-pose.
   * @returns Rest bones with their radii, tips and any stock heel planes, plus
   *   the current placements and the pose's chest compression when it has
   *   one.
   */
  export function display(
    body: IAutoMovieHumanCanonicalBody.IBody,
    pose?: IAutoMoviePose,
  ): Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed" | "compression"> {
    return humanCanonicalBodyDisplay(body, pose);
  }

  /**
   * Prepare a body's display once for many poses, as a take samples every
   * frame. The rest bones and each joint's offset from its carrier are computed
   * here; each pose then only resolves the rig and places the joints.
   *
   * The placements equal display(body, pose).posed exactly. The returned ones
   * are shared by every call; the placements are fresh.
   *
   * @param body The canonical body returned by prepare.
   * @returns The rest bones and the posed placement of the body.
   */
  export function prepareDisplay(
    body: IAutoMovieHumanCanonicalBody.IBody,
  ): IAutoMovieHumanCanonicalBody.IDisplay {
    return humanCanonicalBodyPrepareDisplay(body);
  }

  /**
   * Column-major 4 × 4 reflection that maps (x, y, z) to (z, y, x). Apply it to
   * the parent of a display result to move the Human-frame drawing into the
   * canonical scene.
   */
  export const REFLECTION = HUMAN_CANONICAL_BODY_REFLECTION;
}
