import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { WORLD_FRAME } from "../frame-moving/WORLD_FRAME";
import type { IPlaceState } from "./IPlaceState";
import { placeSeenFrom } from "./placeSeenFrom";
import { prepareSight } from "./prepareSight";
import type { prepareStatementPose } from "./prepareStatementPose";
import { readPlace } from "./readPlace";
import { standingFrame } from "./standingFrame";

const NOTHING: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare to read where a path or an addition wants its frame at one second, or to say what is missing.
 *
 * The curves lie in the world. A path is compared in the axes of the frame in which it is
 * stated, so its place is seen from there.
 *
 * @returns Reads it on the pose of the bodies of the statement at that second.
 */
export function prepareWanted(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  { target, place, attitude }: AutoMovieKinematicsBaseChecking.IWanted,
): (
  second: number,
  side: AutoMovieCompilerSide,
  stood: ReturnType<ReturnType<typeof prepareStatementPose>>,
) => IAskedPlace | string {
  const { statement, frames }: IAutoMovieResolvedStatement = props.staging.statements[number]!;
  let stands: IAutoMovieRigidTransform | null | undefined;
  let see: ReturnType<typeof prepareSight> | undefined;
  return (second, side, stood) => {
    const there: IPlaceState | string = readPlace(
      place,
      attitude,
      second,
      side,
    );
    if (typeof there === "string") return there;
    if (statement.type !== "path")
      return { ways: [], moved: [{ statement: number, target, ...there, shift: place !== null, turn: attitude !== null }], spin: there.velocity.angular };
    if (place === null)
      return "The place to which the way leads its frame is not given.";
    if (
      attitude === null &&
      statement.course.type !== "rate" &&
      statement.course.attitude.type !== "free"
    )
      return "The attitude that the way gives its frame is not given.";

    if (stands === undefined) stands = standingFrame(props.staging, frames[1]!);
    const around: IPlaceState | string =
      stands === null
        ? (see ??= prepareSight(props, number, [WORLD_FRAME, frames[1]!]))(
            second,
            side,
            stood,
          )
        : { at: stands, velocity: { linear: NOTHING, angular: NOTHING } };
    if (typeof around === "string") return around;
    const seen: IPlaceState = placeSeenFrom(around, there);
    return {
      ways: [{ statement: number, ...seen }],
      moved: [],
      spin: seen.velocity.angular,
    };
  };
}

/** Where a frame has to be at one second, as the reading of its statement takes it. */
interface IAskedPlace extends Pick<
  AutoMovieKinematicsStatementMeasuring.IProps,
  "ways" | "moved"
> {
  /** Its turning speed in the axes in which it is compared, degrees per second. */
  readonly spin: IAutoMovieVector3;
}
