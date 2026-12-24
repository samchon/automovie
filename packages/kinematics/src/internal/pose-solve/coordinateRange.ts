import type { IAutoMovieResolvedRig, IAutoMovieRigJointBall, IAutoMovieRigJointMotion, IAutoMovieRigRange } from "@automovie/interface";

import { readClipRow } from "../clip-fitting/readClipRow";
import { twistRange } from "./twistRange";

/** Greatest swing of a ball, degrees. At half a turn its twist has no meaning. */
const SWING: number = 179;

/** What one coordinate may be, in its own unit, while the others have some values. */
interface ICoordinateRange extends IAutoMovieRigRange {
  /** Numbers of the coordinates on which it depends. */
  readonly by: readonly number[];
}

/**
 * The range of a coordinate at one pose of its body.
 *
 * A range that is measured over another coordinate, or over the swing of its ball, is
 * linear between the rows and stays within the range that encloses all of them.
 */
export function coordinateRange({ rig, links, coordinates }: IAutoMovieResolvedRig, coordinate: number, values: Float64Array): ICoordinateRange {
  const { link, motion, by, ...whole } = coordinates[coordinate]!;
  let { least, most }: IAutoMovieRigRange = whole;
  const narrow = (range: IAutoMovieRigRange): void => {
    least = Math.min(Math.max(least, range.least), most);
    most = Math.max(Math.min(most, range.most), least);
  };
  const on: number[] = [];
  if (motion === "swing-x" || motion === "swing-y") narrow({ least: -SWING, most: SWING });
  if (by !== null) {
    on.push(by.coordinate);
    const at: number = values[by.coordinate]!;
    narrow({ least: readClipRow(by.rows, 3, at, 1), most: readClipRow(by.rows, 3, at, 2) });
  }
  if (motion === "twist") {
    const { joint, first } = links[link]!;
    const ball: IAutoMovieRigJointMotion = rig.joints![joint]!.motion;
    const samples: readonly IAutoMovieRigJointBall.ITwist[] = ball.type === "ball" ? ball.twistBySwing ?? [] : [];
    if (samples.length > 0) {
      on.push(first, first + 1);
      narrow(twistRange(samples, values[first]!, values[first + 1]!));
    }
  }
  return { least, most, by: on };
}
