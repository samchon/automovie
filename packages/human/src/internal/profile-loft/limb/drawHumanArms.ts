import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanFingerGirths,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";
import { readHumanJoint } from "../readHumanJoint";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";

type Measures = Parameters<typeof prepareHumanBodyDrawing.upper>[0];
type Drawing = ReturnType<typeof prepareHumanBodyDrawing.upper>;

interface ISide {
  readonly own: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly drawing?: Pick<IHumanSkinForms, "arm" | "palm" | "fingers">;
}

interface IInput {
  readonly body: Measures;
  /** Part of the registered drawing input, including for symmetric arms. */
  readonly accuracyMm?: number;
  readonly ridge?: IHumanLimbForm.IShoulder;
  readonly hands: readonly (ISide & { readonly fingers: IAutoMovieHumanFingerGirths })[];
  readonly separateArm: boolean;
}

interface IArms {
  readonly hands: readonly ReturnType<Drawing["hand"]>[];
  readonly armNotes: readonly (readonly IAutoMovieConstructionDiagnostic[])[];
}

/**
 * Draw one pair of arms, with their hands. Only the fitted shoulder line enters from the trunk.
 * The caller reads its own findings on each side, even where two hands share one arm.
 */
export function drawHumanArms(
  { body, ridge, hands, separateArm, accuracyMm }: IInput,
): IArms {
  const draw = prepareHumanBodyDrawing.upper(body, accuracyMm);
  const upper = separateArm ? hands : hands.slice(0, 1);
  const armNotes: IAutoMovieConstructionDiagnostic[][] = upper.map(() => []);
  const arms = upper.map(({ own, drawing }, i) =>
    draw.arm(own, armNotes[i]!, drawing, ridge),
  );
  return {
    armNotes,
    hands: hands.map(({ own, drawing, fingers }, i) =>
      draw.hand(arms[separateArm ? i : 0]!, own, fingers, drawing),
    ),
  };
}

export namespace drawHumanArms {
  /** Registered reads and direct calls have the same inputs, rows and findings. */
  export type Read = (input: IInput) => IArms;

  /** Pick the observations consumed by the drawings, in the order of the sides actually drawn. */
  export function input(
    body: Measures, sides: readonly ISide[], separate: { readonly arm: boolean; readonly hand: boolean },
    fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths>,
    ridge?: IHumanLimbForm.IShoulder,
    accuracyMm?: number,
  ): IInput {
    const hands = (separate.hand ? sides : sides.slice(0, 1)).map(
      ({ own, drawing }, i) => {
        const { arm, palm, fingers: digits } = drawing ?? {};
        const joints = new Set([
          "leftShoulder",
          "leftUpperArm",
          "leftLowerArm",
          "leftHand",
          "leftMiddleProximal",
          "leftIndexProximal",
          "leftLittleProximal",
          ...Object.values(digits ?? HUMAN_FINGER_FORMS).flatMap((digit) => digit.joints),
        ]);
        return {
          own: Object.fromEntries(
            Array.from(joints, (name) => [name, readHumanJoint(own, name)]),
          ),
          ...(arm || palm || digits ? { drawing: { arm, palm, fingers: digits } } : {}),
          fingers: i ? fingers.right : fingers.left,
        };
      },
    );
    const {
      stature, sex, bodyFatPercentage, cervicaleForward, axillaHeight, acromialHeight, biacromialBreadth, bideltoidBreadth, deltoidHeight,
      sideNeckPointHeight, neckCircumference, axillaryArmCircumference, upperArmCircumference, elbowCircumference, elbowBreadth,
      forearmCircumference, forearmBreadth, forearmDepth, wristCircumference, wristBreadth, wristSkinBreadth, wristDepth,
      handCircumference, thumbBreadth,
    } = body;
    return {
      hands, separateArm: separate.arm,
      ...(accuracyMm !== undefined && { accuracyMm }),
      ...(ridge && { ridge }),
      // A supplied station can name any tape. A reference arm reads just its own tapes and the base of the neck.
      body: hands.some(({ drawing }) => drawing) ? body : {
        stature, sex, bodyFatPercentage, cervicaleForward, axillaHeight, acromialHeight, biacromialBreadth, bideltoidBreadth, deltoidHeight,
        sideNeckPointHeight, neckCircumference, axillaryArmCircumference, upperArmCircumference, elbowCircumference, elbowBreadth,
        forearmCircumference, forearmBreadth, forearmDepth, wristCircumference, wristBreadth, wristSkinBreadth, wristDepth,
        ...(forearmBreadth !== undefined || forearmDepth !== undefined ? { forearmLength: body.forearmLength } : {}),
        handCircumference, thumbBreadth,
      },
    };
  }
}
