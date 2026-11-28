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

import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieHumanBodySurface } from "./AutoMovieHumanBodySurface";
import { AutoMovieHumanKnuckleSection } from "./AutoMovieHumanKnuckleSection";
import "./AutoMovieHumanHandDigitChain";
import "./AutoMovieHumanHandEvents";
import "./AutoMovieHumanHandFingers";
import "./AutoMovieHumanHandMap";
import "./AutoMovieHumanHandPalm";
import "./AutoMovieHumanHandSolve";
import { AutoMovieHumanHandSkinTargetsData } from "./internal/AutoMovieHumanHandSkinTargetsData";
/**
 * What the solve's knuckle section, read on the chains, must measure for the
 * meshed skin to measure the hand's breadth and circumference: the hand is
 * solved, its palm and fingers are meshed by the body's own surface, the
 * skin's section is measured and the targets move by the skin's ratio to the
 * inputs.
 */
export namespace AutoMovieHumanHandSkinTargets {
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
   * left frame for either side, since the right is its reflection; cached per
   * mirror-free inputs, so one side serves the other's mirror image, and
   * because the skeleton asks for the same bones first.
   */
  export function skinTargets(
    calibration: IAutoMovieHumanBodyCalibration,
    hand: IAutoMovieHumanHandForm,
    given: IAutoMovieHumanHandMeasures,
    circumference: number,
    wristTape: number,
    makeArm: IAutoMovieHumanHandSkinTargets.SkinTargetsMakeArm,
    key: string,
  ): IAutoMovieHumanHandSkinTargets.ISkinTargetsResult {
    const found: ISkinTargetsFound | undefined =
      TARGETS.get(key);
    if (found !== undefined) return found;
    const targets: ISkinTargets = {
      breadth: given.breadth,
      girth: circumference,
    };
    for (let round: number = 0; round < SKIN_ROUNDS; round++) {
      const { measures, law, joints } = AutoMovieHumanHandSkinTargetsData.solve(
        hand,
        given,
        circumference,
        wristTape,
        makeArm,
        targets,
        calibration.diagnostics,
      );
      function map(q: readonly [number, number, number]): Vec3 {
        return AutoMovieHumanHandSkinTargetsData.handPoint(q, measures, law.wrist);
      }
      const fingers: IAutoMovieHumanHandFinger[] = AutoMovieHumanHandSkinTargetsData.digitsOf(
        hand,
        measures,
        law,
        joints,
      );
      const chains: IAutoMovieLoftChain[] = [
        AutoMovieHumanHandSkinTargetsData.palmOf(hand, map, "left", 1),
        ...hand.digits
          .slice(1)
          .map(
            (d: IAutoMovieHumanHandDigit, i: number): IAutoMovieLoftChain =>
              AutoMovieHumanHandSkinTargetsData.fingerOf(d, i + 1, fingers[i + 1]!, "left", 1),
          ),
      ];
      const mesh = AutoMovieHumanBodySurface.generate({
        ...calibration,
        chains,
        events: AutoMovieHumanHandSkinTargetsData.events().filter(
          (e: IAutoMovieHumanBranchEvent): boolean =>
            e.parent === "hand.left.1",
        ),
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
    if (TARGETS.size > 64) TARGETS.clear();
    TARGETS.set(key, targets);
    return targets;
  }

  /*
   * Rounds in which the solve's knuckle targets follow the meshed skin's
   * section: the skin's ratio to the chains' reading barely moves with the
   * scales, so two rounds leave a small fraction of the first miss.
   */
  const SKIN_ROUNDS: number = 2;

  /*
   * Knuckle targets already solved, by side and hand inputs.
   */
  const TARGETS: Map<string, ITargetsEntry> = new Map();

  interface ISkinTargetsFound { breadth: number; girth: number }

  interface ISkinTargets { breadth: number; girth: number }

  interface ITargetsEntry { breadth: number; girth: number }
}

type Vec3 = AutoMovieVector3Tuple;
