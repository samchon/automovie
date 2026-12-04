import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyCalibration, IAutoMovieHumanBranchEvent, IAutoMovieHumanHandDigit, IAutoMovieHumanHandFinger, IAutoMovieHumanHandForm, IAutoMovieHumanHandMeasures, IAutoMovieHumanHandSkinTargets, IAutoMovieHumanKnuckleSection, IAutoMovieHumanSurfacePole, IAutoMovieLoftChain } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";
import { AutoMovieHumanBodySurface } from "../../../generation/AutoMovieHumanBodySurface";
import "../../../generation/AutoMovieHumanHandDigitChain";
import "../../../generation/AutoMovieHumanHandEvents";
import "../../../generation/AutoMovieHumanHandFingers";
import "../../../generation/AutoMovieHumanHandMap";
import "../../../generation/AutoMovieHumanHandPalm";
import "../../../generation/AutoMovieHumanHandSolve";
import { AutoMovieHumanKnuckleSection } from "../../../generation/AutoMovieHumanKnuckleSection";
import { projectHumanHandSkinPoint, readHumanFingerSkinTargets, readHumanHandDigitSkinTargets, readHumanHandSkinEvents, readHumanPalmSkinTargets, solveHumanHandSkinTargets } from "../AutoMovieHumanHandSkinTargetsData";

export function skinTargets(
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
    readHumanHandSkinEvents(hand).filter(
      (event): boolean => event.parent === "hand.left.1",
    );
  for (let round: number = 0; round < SKIN_ROUNDS; round++) {
    const { measures, law, joints } = solveHumanHandSkinTargets(
      hand,
      given,
      circumference,
      wristTape,
      makeArm,
      targets,
      calibration.diagnostics,
    );
    function map(q: readonly [number, number, number]): Vec3 {
      return projectHumanHandSkinPoint(
        q,
        measures,
        law.wrist,
      );
    }
    const fingers: IAutoMovieHumanHandFinger[] = readHumanHandDigitSkinTargets(
      hand,
      measures,
      law,
      joints,
    );
    const chains: IAutoMovieLoftChain[] = [
      readHumanPalmSkinTargets(hand, map, "left", 1),
      ...hand.digits
        .slice(1)
        .map(
          (d: IAutoMovieHumanHandDigit, i: number): IAutoMovieLoftChain =>
            readHumanFingerSkinTargets(d, i + 1, fingers[i + 1]!, "left", 1),
        ),
    ];
    const mesh = AutoMovieHumanBodySurface.generate({
      ...calibration,
      chains,
      events,
      poles: hand.digits.slice(1).map(
        (
          _: IAutoMovieHumanHandDigit,
          i: number,
        ): IAutoMovieHumanSurfacePole => ({
          chain: AutoMovieHumanArmPrior.PRIOR.hand.digits[
            i + 1
          ]!.name.replace("{side}", "left"),
          end: "bottom",
          critical: true,
          point: fingers[i + 1]!.pole,
        }),
      ),
      apertures: [],
      appendages: undefined,
    }).mesh;
    const skin: IAutoMovieHumanKnuckleSection.IMeasure =
      AutoMovieHumanKnuckleSection.measure(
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

/*
 * Rounds in which the solve's knuckle targets follow the meshed skin's
 * section: the skin's ratio to the chains' reading barely moves with the
 * scales, so two rounds leave a small fraction of the first miss.
 */
const SKIN_ROUNDS: number = 2;

type Vec3 = AutoMovieVector3Tuple;
