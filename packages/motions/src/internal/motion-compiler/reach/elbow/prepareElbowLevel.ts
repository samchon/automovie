import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBend,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendChain } from "../../../bend-search/IHumanBendChain";
import type { IHumanBendSearchCandidate } from "../../../bend-search/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../../bend-search/IHumanBendSearchScore";
import { prepareSearchHumanBendSearch } from "../../../bend-search/prepareSearchHumanBendSearch";
import { humanPostureHeading } from "../../../body-kinematics/humanPostureHeading";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareElbowPreset } from "./prepareElbowPreset";

/**
 * Place an elbow so that one segment of the arm lies level for a hand's goal.
 *
 * The upper arm lies level with the elbow at the shoulder's height, and the
 * forearm with the elbow at the wrist's. The allowed elbow nearest that height
 * is taken. Where two are as near, the upper arm takes the one of less strain
 * and the forearm the one farther out, as a sculler draws the handles past the
 * trunk (Nolte, Rowing Faster, 2nd ed., 2011, sculling technique).
 *
 * @param props The performer, the arm and the named pose that stands in where
 *   no elbow place is allowed.
 * @param segment The segment that lies level.
 * @returns The reader of a posture and a wrist: the elbow, world metres, or a
 *   `reach` finding on `elbow` without an allowed place or a stand-in.
 */
export function prepareElbowLevel(
  props: Required<Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">>,
  segment: "upperArm" | "forearm",
): (
  moment: Pick<
    IAutoMovieMotionHumanBend.ISolve,
    "posture" | "trunk" | "point" | "rotation"
  >,
) => IAutoMovieResult.ISuccess<IAutoMovieVector3, IAutoMovieMotionError>;
export function prepareElbowLevel(
  props: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">,
  segment: "upperArm" | "forearm",
): (
  moment: Pick<
    IAutoMovieMotionHumanBend.ISolve,
    "posture" | "trunk" | "point" | "rotation"
  >,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>;
export function prepareElbowLevel(
  {
    body,
    side,
    fallback,
  }: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">,
  segment: "upperArm" | "forearm",
): (
  moment: Pick<
    IAutoMovieMotionHumanBend.ISolve,
    "posture" | "trunk" | "point" | "rotation"
  >,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(body, side);
  const preset: ReturnType<typeof prepareElbowPreset> | undefined =
    fallback === undefined
      ? undefined
      : prepareElbowPreset(body, side, fallback);
  const aside: IAutoMovieVector3 = { x: side === "left" ? 1 : -1, y: 0, z: 0 };
  return (
    moment: Pick<
      IAutoMovieMotionHumanBend.ISolve,
      "posture" | "trunk" | "point" | "rotation"
    >,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> => {
    const { posture, point }: typeof moment = moment;
    // The arm's own side in the trunk's heading.
    const out: IAutoMovieVector3 | undefined =
      segment === "upperArm"
        ? undefined
        : AutoMovieCoreQuaternion.rotateVector(
            humanPostureHeading({
              yaw: posture.yaw,
              pitch: posture.pitch ?? 0,
              roll: posture.roll ?? 0,
            }),
            aside,
          );
    const found: IHumanBendSearchCandidate | string = search(moment)(
      moment,
      ({
        shoulder,
      }: IHumanBendChain): ((
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore) => {
        const height: number = out === undefined ? shoulder.y : point.y;
        return (
          candidate: IHumanBendSearchCandidate,
        ): IHumanBendSearchScore => ({
          get overshoot(): number {
            return candidate.overshoot;
          },
          floor: candidate.floor,
          positive: candidate.positive,
          // The second term only breaks a tie.
          deviation:
            Math.abs(candidate.elbow.y - height) +
            1e-4 *
              (out === undefined
                ? Math.min(candidate.strain, 10)
                : 1 -
                  AutoMovieCoreVector3.dot(
                    AutoMovieCoreVector3.subtract(candidate.elbow, point),
                    out,
                  ) /
                    body.measure.upperArm),
        });
      },
    );
    if (typeof found !== "string" && found.overshoot === 0)
      return { success: true, value: found.elbow };
    if (preset !== undefined) return { success: true, value: preset(posture) };
    return refuseHumanMotion({
      kind: "reach",
      axis: "elbow",
      value: segment === "upperArm" ? "level" : "forearm",
      feasible: { kind: "alternatives", values: ["natural"] },
      reason: `no elbow place holds the ${side} ${
        segment === "upperArm" ? "upper arm" : "forearm"
      } for this hand goal: ${
        typeof found === "string"
          ? found
          : "every place leaves a joint out of range or the forearm inside the body"
      }`,
      fix: "leave the elbow natural, or move the target to where the arm can bend to it",
    });
  };
}
