import type { Segment } from "./Segment";
import type { IStroke } from "./IStroke";
import { prepareBlend } from "./prepareBlend";
import { prepareProgress } from "./prepareProgress";
import { DRIVE } from "./DRIVE";
import { RECOVERY } from "./RECOVERY";
import { EXTRACTION } from "./EXTRACTION";

/**
 * One complete periodic drive with lift and an unloaded return, its segments
 * in sequence: the drive opens the legs, then swings the trunk, then draws the
 * arms; the recovery reverses it, the hands away first, then the body over,
 * then the slide, so the hands are past the knees before the knees rise. The
 * order and the overlap of the segments are the rowing technique's (Soper &
 * Hume 2004, doi:10.2165/00007256-200434120-00003; Kleshnev, The Biomechanics
 * of Rowing, 2016, on the legs-trunk overlap of the rowing styles); the windows
 * are provisional. The handle travels each segment's share of its way, the
 * share the segment carries the shoulders along it on the actual shell.
 */
export function prepareStroke(
  shares: Readonly<Record<Segment, number>>,
): (total: number) => IStroke {
  const blend: ReturnType<typeof prepareBlend> = prepareBlend(shares);
  const driving: Readonly<Record<Segment, (ratio: number) => number>> = {
    legs: prepareProgress(DRIVE.legs),
    trunk: prepareProgress(DRIVE.trunk),
    arms: prepareProgress(DRIVE.arms),
  };
  const recovering: Readonly<Record<Segment, (ratio: number) => number>> = {
    legs: prepareProgress(RECOVERY.legs),
    trunk: prepareProgress(RECOVERY.trunk),
    arms: prepareProgress(RECOVERY.arms),
  };
  return (total: number): IStroke => {
    const cycle: number = total - Math.floor(total);
    if (cycle <= EXTRACTION) {
      const drive: number = cycle / EXTRACTION;
      return blend(
        driving.legs(drive),
        driving.trunk(drive),
        driving.arms(drive),
        0,
      );
    }
    const recovery: number = (cycle - EXTRACTION) / (1 - EXTRACTION);
    // The blade is lifted clear as the hands go away and comes down to the
    // water with the slide, so the hands rise again over the rising knees.
    return blend(
      1 - recovering.legs(recovery),
      1 - recovering.trunk(recovery),
      1 - recovering.arms(recovery),
      recovering.arms(recovery) * (1 - recovering.legs(recovery)),
    );
  };
}
