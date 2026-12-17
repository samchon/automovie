import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IMotionCertificate } from "./IMotionCertificate";
import type { IMotionHumanPair } from "./IMotionHumanPair";
import { certifyMotionMargins } from "./certifyMotionMargins";
import { prepareHumanPairMargins } from "./prepareHumanPairMargins";
import { prepareHumanPairState } from "./prepareHumanPairState";

/**
 * Prove that the digits of a hand stay clear of one another while their joints
 * follow their curves. See {@link certifyMotionMargins} for the method.
 *
 * @param digits The bones of each digit. Bones of one digit are not compared.
 * @param overlap How far two digits may enter one another, metres.
 */
export function certifyHumanDigits(
  { body, entry, offset }: IAutoMovieMotionHumanActionContext,
  digits: readonly (readonly AutoMovieHumanoidBone[])[],
  tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
  start: number,
  end: number,
  overlap: number,
): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const digitOf: readonly number[] = body.colliders.segments.map(({ bone }) =>
    digits.findIndex((bones) => bones.some((own) => own === bone)),
  );
  const pairs: IMotionHumanPair[] = digitOf.flatMap((digit, part) =>
    digit === -1
      ? []
      : digitOf.flatMap((against, other): IMotionHumanPair[] =>
          other > part && against !== -1 && against !== digit
            ? [{ part, other, overlap }]
            : [],
        ),
  );
  const sample: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, {
      ...prepareHumanPart({ tracks }),
      end,
      interrupts: {},
    });
  const proof: IMotionCertificate = certifyMotionMargins(
    { start, end },
    prepareHumanPairState(
      body,
      new Set(pairs.flatMap(({ part, other }) => [part, other])),
      (time) => sample(time, [], undefined, entry.posture),
      AutoMovieMotionHumanPosture.prepareDisplay(body, entry.pose),
    ),
    prepareHumanPairMargins(body, tracks, [], pairs),
  );
  if (proof.success) return { success: true, value: undefined };
  const time: number = proof.type === "violated" ? proof.time : proof.span.start;
  return refuseHumanMotion(
    {
      kind: "reach",
      axis: "keys",
      value: time,
      reason:
        proof.type === "violated"
          ? "the digit colliders overlap"
          : "the joint curves do not certify clearance between digits",
      fix: "change the digit angles or add a clear intermediate key",
    },
    offset + time,
  );
}
