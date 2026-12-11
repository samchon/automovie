import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandSkinTargets,
  IAutoMovieHumanKnuckleSection,
  IAutoMovieHumanSurfacePole,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import "../../../generation/AutoMovieHumanHandDigitChain";
import "../../../generation/AutoMovieHumanHandEvents";
import "../../../generation/AutoMovieHumanHandFingers";
import "../../../generation/AutoMovieHumanHandMap";
import "../../../generation/AutoMovieHumanHandPalm";
import "../../../generation/AutoMovieHumanHandSolve";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { humanBodySurfaceGenerate } from "../../body-surface/body-surface/humanBodySurfaceGenerate";
import { humanHandDigitChainFingerOf } from "../../digit/hand-digit-chain/humanHandDigitChainFingerOf";
import { humanHandFingersDigitsOf } from "../../digit/hand-fingers/humanHandFingersDigitsOf";
import { humanHandEvents } from "../hand-events/humanHandEvents";
import { humanHandMapHandPoint } from "../hand-map/humanHandMapHandPoint";
import { humanHandPalmPalmOf } from "../hand-palm/humanHandPalmPalmOf";
import { humanHandSolve } from "../hand-solve/humanHandSolve";
import { humanKnuckleSectionMeasure } from "../knuckle-section/humanKnuckleSectionMeasure";

/**
 * What the solve's knuckle section, read on the palm's rings and the border
 * fingers' roots, must measure for the meshed skin to measure the breadth
 * and the hand tape.
 *
 * The skin at the knuckles is the palm's and, at its borders, the webs'
 * columns out to the index and little fingers' roots, which the surface
 * builds after the chains; read on the chains alone the breadth missed by
 * -5 to +4 mm, depending on how the border was approximated. So the hand is
 * solved, its palm and fingers are meshed by the body's own surface, the
 * skin's section is measured ({@link AutoMovieHumanKnuckleSection}), and the
 * solve's targets move by the skin's ratio to the inputs, in
 * {@link SKIN_ROUNDS} rounds; the ratio of skin to chain changes little with
 * the scales, so each round shrinks the miss severalfold. Measured in the
 * left frame for either side, since the right is its reflection.
 */
export function humanHandSkinTargets(
  calibration: IAutoMovieHumanBodyCalibration,
  hand: IAutoMovieHumanHandForm,
  given: IAutoMovieHumanHandMeasures,
  circumference: number,
  wristTape: number,
  makeArm: IAutoMovieHumanHandSkinTargets.SkinTargetsMakeArm,
): IAutoMovieHumanHandSkinTargets.ISkinTargetsResult {
  const targets: IAutoMovieHumanHandSkinTargets.ISkinTargetsResult = {
    breadth: given.breadth,
    girth: circumference,
  };
  const events: IAutoMovieHumanBranchEvent[] =
    humanHandEvents(hand).filter(
      (event): boolean => event.parent === "hand.left.1",
    );
  for (let round: number = 0; round < SKIN_ROUNDS; round++) {
    const { measures, law, joints } = humanHandSolve(
      hand,
      given,
      circumference,
      wristTape,
      makeArm,
      targets,
      calibration.diagnostics,
    );
    function map(q: readonly [number, number, number]): Vec3 {
      return humanHandMapHandPoint(q, measures, law.wrist);
    }
    const fingers: IAutoMovieHumanHandFinger[] = humanHandFingersDigitsOf(
      hand,
      measures,
      law,
      joints,
    );
    const chains: IAutoMovieLoftChain[] = [
      humanHandPalmPalmOf(hand, map, "left", 1),
      ...hand.digits
        .slice(1)
        .map(
          (d: IAutoMovieHumanHandDigit, i: number): IAutoMovieLoftChain =>
            humanHandDigitChainFingerOf(d, i + 1, fingers[i + 1]!, "left", 1),
        ),
    ];
    // This fit reads mesh positions and triangles. With no openings or
    // appendages, refused shading samples leave that measurement intact.
    const mesh = humanBodySurfaceGenerate({
      ...calibration,
      chains,
      events,
      poles: hand.digits.slice(1).map(
        (
          _: IAutoMovieHumanHandDigit,
          i: number,
        ): IAutoMovieHumanSurfacePole => ({
          chain: HUMAN_ARM_PRIOR_PRIOR.hand.digits[
            i + 1
          ]!.name.replace("{side}", "left"),
          end: "bottom",
          critical: true,
          point: fingers[i + 1]!.pole,
        }),
      ),
      apertures: [],
      appendages: undefined,
    }).value.mesh;
    const skin: IAutoMovieHumanKnuckleSection.IMeasure =
      humanKnuckleSectionMeasure(
        mesh.positions,
        mesh.indices,
        [joints.mcps[1]!, joints.mcps[2]!, joints.mcps[4]!],
        law.crease,
      );
    targets.breadth *= given.breadth / skin.breadth;
    targets.girth *= circumference / skin.girth;
  }
  return targets;
}

/**
 * Rounds in which the solve's knuckle targets follow the meshed skin's
 * section: the skin's ratio to the chains' reading barely moves with the
 * scales, so two rounds leave a small fraction of the first miss.
 */
const SKIN_ROUNDS: number = 2;

type Vec3 = AutoMovieVector3Tuple;
