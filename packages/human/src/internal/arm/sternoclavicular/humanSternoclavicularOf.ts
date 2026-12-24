import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

/**
 * Place the left clavicle's joint with the breastbone, at the height of the
 * notch between the two clavicles.
 *
 * @param measures Resolved body measures, mm.
 * @param glenohumeral The left shoulder joint's centre, mm.
 * @returns The joint's centre in the calibration frame, mm.
 */
export function humanSternoclavicularOf(
  measures: Pick<IAutoMovieHumanBodyMeasures, "suprasternaleHeight">,
  glenohumeral: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    glenohumeral[0] + FORWARD * glenohumeral[2],
    measures.suprasternaleHeight,
    LATERAL * glenohumeral[2],
  ];
}
/**
 * The left sternoclavicular joint from the shoulder joint's centre, per that
 * centre's distance from the median plane. In the open upper-limb model of
 * Holzbaur, Murray and Delp (2005, Ann. Biomed. Eng. 33:829-840), as Borbely
 * and Szolgay (2017, BioMed. Eng. OnLine 16:21) supply it, the joint stands
 * 23.9 mm ahead of the centre and 25.5 mm out, and the centre 170 mm out.
 */
const FORWARD: number = 0.1405;

const LATERAL: number = 0.1498;
