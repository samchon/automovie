import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandFingerPosture,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandMeasures,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanHandWrist,
} from "@automovie/interface";

import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieHumanHandMap } from "./AutoMovieHumanHandMap";
import { AutoMovieHumanHandVector } from "./AutoMovieHumanHandVector";
import { AutoMovieEngineSolidVector } from "@automovie/engine";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * The hand's joints by its anatomy (`docs/anatomy/hand.md`): the knuckles and
 * the thumb's base from the scales and the form's roots, the hand's frame on
 * those knuckles, and each finger's proximal phalanx in the bind's posture.
 */
export namespace AutoMovieHumanHandJoints {
  /**
   * The wrist centre distal of stylion, mm: de Leva's radiale-stylion
   * offset, the one the forearm shares with the hand at the wrist joint.
   */
  export const STYLION: number = 1.5;

  /**
   * The knuckles and the thumb's base for a hand's scales. Each finger's
   * knuckle then moves onto the line of its proximal phalanx, which passes
   * through the finger's root at its web in the posture's direction, keeping
   * its station along the hand: the web, the root and the bone are one line,
   * as the posture was read.
   */
  export function jointsOf(
    hand: IAutoMovieHumanHandForm,
    measures: IAutoMovieHumanHandScales,
    law: IAutoMovieHumanHandWrist,
  ): IAutoMovieHumanHandJoints {
    const roots: AutoMovieVector3Tuple[] = hand.digits.map(
      (d: IAutoMovieHumanHandDigit): AutoMovieVector3Tuple =>
        AutoMovieHumanHandMap.handPoint(d.centre, measures, law.wrist),
    );
    const joints: IAutoMovieHumanHandJoints = knuckles(
      law.crease,
      measures,
      roots,
    );
    const stations: AutoMovieVector3Tuple[] = [...joints.mcps];
    // The frame stands on the knuckles the lines move, so the two settle in
    // turns.
    for (let pass: number = 0; pass < FRAME_PASSES; pass++) {
      joints.frame = frameOf(law.crease, joints.mcps);
      for (let i: number = 1; i < joints.mcps.length; i++) {
        const d1: AutoMovieVector3Tuple = proximal(i, joints.frame);
        const back: number =
          AutoMovieEngineSolidVector.dot(
            AutoMovieEngineSolidVector.sub(roots[i]!, stations[i]!),
            joints.frame.along,
          ) / AutoMovieEngineSolidVector.dot(d1, joints.frame.along);
        joints.mcps[i] = AutoMovieEngineSolidVector.sub(
          roots[i]!,
          AutoMovieEngineSolidVector.scale(d1, back),
        );
      }
    }
    joints.frame = frameOf(law.crease, joints.mcps);
    return joints;
  }

  /**
   * The hand's frame on its knuckles, the frame the posture was read in:
   * along from the wrist centre to knuckle III, across from knuckle V toward
   * II square to it, and palmar square to both.
   */
  export function frameOf(
    crease: AutoMovieVector3Tuple,
    mcps: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieHumanHandFrame {
    const along: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
      AutoMovieEngineSolidVector.sub(mcps[2]!, crease),
    );
    const across_: AutoMovieVector3Tuple = AutoMovieHumanHandVector.across(
      AutoMovieEngineSolidVector.sub(mcps[1]!, mcps[4]!),
      along,
    );
    const palmar: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      across_,
      along,
    );
    return {
      along,
      across: across_,
      palmar:
        AutoMovieEngineSolidVector.dot(palmar, [
          ...AutoMovieHumanArmPrior.PRIOR.hand.through,
        ]) >= 0
          ? palmar
          : AutoMovieEngineSolidVector.scale(palmar, -1),
    };
  }

  /**
   * A finger's proximal phalanx: turned from the hand's axis across the hand
   * by the posture's spread, then toward the palm by its flexion.
   */
  export function proximal(
    index: number,
    frame: IAutoMovieHumanHandFrame,
  ): AutoMovieVector3Tuple {
    const posture: IAutoMovieHumanHandFingerPosture =
      AutoMovieHumanArmPrior.PRIOR.hand.posture;
    const spread: number = (posture.spread[index - 1]! * Math.PI) / 180;
    const flexion: number = (posture.proximal[index - 1]! * Math.PI) / 180;
    const level: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.scale(frame.along, Math.cos(spread)),
      AutoMovieEngineSolidVector.scale(frame.across, Math.sin(spread)),
    );
    return AutoMovieEngineVector3.normalizeTuple(
      AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(level, Math.cos(flexion)),
        AutoMovieEngineSolidVector.scale(frame.palmar, Math.sin(flexion)),
      ),
    );
  }

  /**
   * The knuckles and the thumb's base by the hand's anatomy
   * (`docs/anatomy/hand.md`): the third metacarpal's head stands
   * {@link WEB_HEIGHT} of the middle finger's web-to-tip length below the
   * webs the palm length reaches from stylion, which lies {@link STYLION}
   * behind the wrist centre, the centre of the section at the crease; the third
   * metacarpal is {@link THIRD_METACARPAL} of that reach; the bases stand level
   * across the hand, and each metacarpal reaches its measured share of the
   * third toward its finger's root. The thumb's carpometacarpal joint stands
   * halfway from the crease to the thumb's branch, at the trapezium
   * (convention), its metacarpal {@link METACARPALS}[0] of the third.
   *
   * @param crease Centre of the hand's section at the wrist crease.
   * @param hand Hand and palm lengths from stylion.
   * @param roots Each digit's root at its web, thumb first.
   */
  export function knuckles(
    crease: AutoMovieVector3Tuple,
    hand: IAutoMovieHumanHandMeasures,
    roots: AutoMovieVector3Tuple[],
  ): IAutoMovieHumanHandJoints {
    const along: AutoMovieVector3Tuple = [
      ...AutoMovieHumanArmPrior.PRIOR.hand.along,
    ];
    const centre: AutoMovieVector3Tuple = crease;
    const reach: number =
      hand.palm - STYLION - WEB_HEIGHT * (hand.length - hand.palm);
    const third: number = THIRD_METACARPAL * reach;
    const middle: AutoMovieVector3Tuple = roots[2]!;
    const toward: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
      AutoMovieEngineSolidVector.sub(middle, centre),
    );
    const head: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      centre,
      AutoMovieEngineSolidVector.scale(toward, reach),
    );
    const base: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      head,
      AutoMovieEngineSolidVector.scale(toward, third),
    );
    const mcps: AutoMovieVector3Tuple[] = roots.map(
      (root: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple => {
        if (i === 0) return [0, 0, 0];
        const offset: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
          root,
          middle,
        );
        const level: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
          offset,
          AutoMovieEngineSolidVector.scale(
            along,
            AutoMovieEngineSolidVector.dot(offset, along),
          ),
        );
        const own: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
          base,
          level,
        );
        return AutoMovieEngineSolidVector.add(
          own,
          AutoMovieEngineSolidVector.scale(
            AutoMovieEngineVector3.normalizeTuple(
              AutoMovieEngineSolidVector.sub(root, own),
            ),
            METACARPALS[i]! * third,
          ),
        );
      },
    );
    const cmc: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
      AutoMovieEngineSolidVector.add(crease, roots[0]!),
      0.5,
    );
    mcps[0] = AutoMovieEngineSolidVector.add(
      cmc,
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineVector3.normalizeTuple(
          AutoMovieEngineSolidVector.sub(roots[0]!, cmc),
        ),
        METACARPALS[0]! * third,
      ),
    );
    return { cmc, mcps };
  }

  /*
   * Turns in which the knuckles and the frame standing on them settle: each moves the frame a tenth as much.
   */
  const FRAME_PASSES: number = 3;

  /*
   * The middle finger's web above its MCP joint as a share of its web-to-tip
   * length (Buryanov and Kotiuk 2010 Table III): the knuckle stands that far
   * below the webs the palm length reaches, so it never passes them.
   */
  const WEB_HEIGHT: number = 0.1533;

  /*
   * Third metacarpal over the wrist centre to its head (de Leva's MET3 and Reddy's CT, `docs/anatomy/hand.md`).
   */
  const THIRD_METACARPAL: number = 0.774;

  /*
   * Metacarpal lengths over the third, thumb to little (Reddy 2024, sexes
   * pooled; `docs/anatomy/hand.md`).
   */
  const METACARPALS: readonly number[] = [0.711, 1.039, 1, 0.883, 0.797];
}
