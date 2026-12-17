import type { IAutoMovieHumanF1 } from "../../native-body/f1-contracts/IAutoMovieHumanF1";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import { AutoMovieHumanParametricShape } from "../../../skeleton/body/AutoMovieHumanParametricShape";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieHumanF1 } from "../../native-body/f1/AutoMovieHumanF1";
import { AutoMovieHumanF1NativeCalibration } from "../../native-body/f1/AutoMovieHumanF1NativeCalibration";
import { HUMAN_F1_NATIVE_SHAPE_PROVIDER } from "../../parametric-shape/HUMAN_F1_NATIVE_SHAPE_PROVIDER";
import { HUMAN_F1_CONSTRUCTION_PARAMS } from "../../native-body/f1/HUMAN_F1_CONSTRUCTION_PARAMS";
import { humanConicLoftPart } from "../../conic/conic-loft/humanConicLoftPart";
import type { IHumanJawRig } from "../../skin-rig/IHumanJawRig";
import { deriveHumanJawRig } from "../../skin-rig/deriveHumanJawRig";
import type { IWarmArchiveParametricDriver } from "./IWarmArchiveParametricDriver";
import type { IWarmArchiveWebGL2Report } from "@automovie/config";
import { checkWarmArchiveWebGL2 } from "./checkWarmArchiveWebGL2";

const f1ParametricDriver: IWarmArchiveParametricDriver = {
  prepare(preparedSkin: IAutoMovieHumanPreparedSkin) {
    const calStart: number = performance.now();
    const originalAssembly: IAutoMovieHumanF1.IAssembly =
      AutoMovieHumanF1.assemble();
    const calibrationOriginals: Map<string, IAutoMovieViewPart> = new Map<
      string,
      IAutoMovieViewPart
    >();
    const registerFamily = (family: IAutoMovieHumanConicLoft.IFamily): void => {
      calibrationOriginals.set(
        family.name,
        humanConicLoftPart(family, [...family.knots]),
      );
    };
    registerFamily(originalAssembly.body.trunk);
    registerFamily(originalAssembly.body.arm);
    registerFamily(originalAssembly.body.leg);
    registerFamily(originalAssembly.body.hand);
    registerFamily(originalAssembly.body.breast);
    registerFamily(originalAssembly.body.nose);
    for (const digit of originalAssembly.digits) {
      if (digit.knuckle) registerFamily(digit.family);
    }
    const zeroFields: IAutoMovieHumanF1NativeLaw.IFields =
      AutoMovieHumanF1NativeCalibration.reference(
        originalAssembly,
        calibrationOriginals,
      );
    const eyeFrame: IAutoMovieHumanSegmentFrame | undefined =
      originalAssembly.frames.get("eye");
    if (eyeFrame === undefined)
      throw new Error("F1 assembly is missing eye frame for jaw rig derivation.");
    const jawRig: IHumanJawRig = deriveHumanJawRig(
      eyeFrame.origin,
      preparedSkin.mouth,
    );
    const master: AutoMovieHumanParametricShape.IInput["master"] =
      AutoMovieHumanParametricShape.masterFromPreparedSkin(preparedSkin);
    const calibrationMs: number = performance.now() - calStart;

    const prepStart: number = performance.now();
    const evaluator: AutoMovieHumanParametricShape.IEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master,
        native: {
          eyeParams: HUMAN_F1_CONSTRUCTION_PARAMS.head.eye,
          original: originalAssembly,
          zero: zeroFields,
        },
        skeleton: {
          baseFrames: originalAssembly.frames,
          jaw: jawRig,
          skeletonId: preparedSkin.skeleton.id,
        },
      }, HUMAN_F1_NATIVE_SHAPE_PROVIDER);
    const prepareMs: number = performance.now() - prepStart;

    return {
      calibrationMs,
      prepareMs,
      evaluateNeutral: (): AutoMovieHumanParametricShape.IFrame =>
        evaluator.evaluate({ nativeFields: zeroFields }),
      evaluateStep: (
        step: number,
        totalSteps: number,
      ): AutoMovieHumanParametricShape.IFrame => {
        const fraction: number = step / Math.max(1, totalSteps);
        const editedFields: IAutoMovieHumanF1NativeLaw.IFields = {
          ...zeroFields,
          wall: {
            ...zeroFields.wall,
            omphalionWall: {
              depth: zeroFields.wall.omphalionWall.depth,
              breadth:
                zeroFields.wall.omphalionWall.breadth * (1 + 0.12 * fraction),
            },
          },
          arm: {
            ...zeroFields.arm,
            upperArm: {
              depth: zeroFields.arm.upperArm.depth,
              breadth: zeroFields.arm.upperArm.breadth * (1 + 0.1 * fraction),
            },
          },
          lengths: {
            ...zeroFields.lengths,
            pelvisToThorax:
              zeroFields.lengths.pelvisToThorax * (1 + 0.05 * fraction),
          },
        };
        return evaluator.evaluate({ nativeFields: editedFields });
      },
    };
  },
};

/** Run the warm archive checks with the canonical calibration and slider edits. */
export function runWarmF1WebGL2Acceptance(
  archiveUrl: string,
  expectedIdentity: string,
): Promise<IWarmArchiveWebGL2Report> {
  return checkWarmArchiveWebGL2(
    archiveUrl,
    expectedIdentity,
    f1ParametricDriver,
  );
}
