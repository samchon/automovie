import type {
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNativeProjectionPathPrepare } from "../../attachment/native-projection-path/humanNativeProjectionPathPrepare";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import type { IAutoMovieHumanF1 } from "../../native-body/f1-contracts/IAutoMovieHumanF1";
import type {
  IAutoMovieHumanF1NativeLaw,
} from "../../native-body/f1-contracts/IAutoMovieHumanF1NativeLaw";
import type { AutoMovieHumanF1NativeCalibration } from "../../native-body/f1/AutoMovieHumanF1NativeCalibration";
import { HUMAN_F1_NATIVE_BUILD_PARAMS } from "../../native-body/f1/HUMAN_F1_NATIVE_BUILD_PARAMS";
import type { IHumanNativeBuildParams } from "../../native-body/native-scaling/IHumanNativeBuildParams";
import { resolveHumanDigitCaliper } from "../../native-body/native-scaling/resolveHumanDigitCaliper";
import { humanNativeCalipersRead } from "../native-calipers/humanNativeCalipersRead";

/**
 * Prepare calipers and their source-bound projection owner; its endpoint
 * Point0/axis2 counts stay separate from caliper attempts.
 */
export function humanF1NativeCalibrationReadReference(
  figure: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  onRead?: () => void,
  preset: IHumanNativeBuildParams = HUMAN_F1_NATIVE_BUILD_PARAMS,
): IReference {
  /**
   * Count attempts immediately before the same actual complete-source caliper
   * reader.
   */
  function size(
    name: string,
    station: number,
  ): IAutoMovieHumanF1NativeLaw.ISize {
    const part: IAutoMovieViewPart | undefined = originals.get(name);
    if (part === undefined)
      throw new Error("actual native calibration source absent: " + name);
    onRead?.();
    return humanNativeCalipersRead(part, station);
  }

  /**
   * Nominal material site is fixed on the original family, independent of
   * current rail phase.
   */
  function root(
    name: keyof IAutoMovieHumanF1NativeLaw.IFields["roots"],
  ): IAutoMovieHumanF1NativeLaw.ISize {
    return size(
      figure.body[name].name,
      figure.body[name].knots[0]! + preset.rail[name],
    );
  }
  const femur: IAutoMovieHumanSegmentFrame | undefined =
    figure.frames.get("femur");
  const pelvis: IAutoMovieHumanSegmentFrame | undefined =
    figure.frames.get("pelvis");
  if (femur === undefined || pelvis === undefined)
    throw new Error("F1 support calibration needs pelvis/femur frames");
  const finger: IHumanNativeBuildParams["digits"]["finger"] =
    resolveHumanDigitCaliper(figure.digits, "finger", preset.digits);
  const toe: IHumanNativeBuildParams["digits"]["toe"] =
    resolveHumanDigitCaliper(figure.digits, "toe", preset.digits);

  // One immutable-original world metric is shared with every generated projection candidate.
  const breastRail: number = figure.body.breast.knots[0]! + preset.rail.breast;
  const breastSource: IAutoMovieViewPart | undefined = originals.get(
    figure.body.breast.name,
  );
  if (breastSource === undefined)
    throw new Error("original breast projection source absent");
  const projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner =
    humanNativeProjectionPathPrepare(breastSource, breastRail);
  const fields: IAutoMovieHumanF1NativeLaw.IFields = {
    hipJointCentreBreadth:
      2 * humanSegmentFrameToLocal(pelvis, femur.origin)[2],
    wall: Object.fromEntries(
      preset.wall.map(
        ([name, station]: readonly [keyof IAutoMovieHumanF1NativeLaw.IFields["wall"], number]): [
          keyof IAutoMovieHumanF1NativeLaw.IFields["wall"],
          IAutoMovieHumanF1NativeLaw.ISize,
        ] => [name, size(figure.body.trunk.name, station)],
      ),
    ) as IAutoMovieHumanF1NativeLaw.IFields["wall"],
    roots: {
      arm: root("arm"),
      leg: root("leg"),
      breast: root("breast"),
      nose: root("nose"),
    },
    breastProjection: projectionOwner.projection,
    arm: Object.fromEntries(
      preset.arm.map(
        ([name, station]: readonly [keyof IAutoMovieHumanF1NativeLaw.IFields["arm"], number]): [
          keyof IAutoMovieHumanF1NativeLaw.IFields["arm"],
          IAutoMovieHumanF1NativeLaw.ISize,
        ] => [
          name,
          size(
            name === "wrist" ? figure.body.hand.name : figure.body.arm.name,
            station,
          ),
        ],
      ),
    ) as IAutoMovieHumanF1NativeLaw.IFields["arm"],
    leg: Object.fromEntries(
      preset.leg.map(
        ([name, station]: readonly [keyof IAutoMovieHumanF1NativeLaw.IFields["leg"], number]): [
          keyof IAutoMovieHumanF1NativeLaw.IFields["leg"],
          IAutoMovieHumanF1NativeLaw.ISize,
        ] => [name, size(figure.body.leg.name, station)],
      ),
    ) as IAutoMovieHumanF1NativeLaw.IFields["leg"],
    extremities: {
      hand: size(figure.body.hand.name, preset.extremities.hand),
      foot: size(figure.body.leg.name, preset.extremities.foot),
      finger: size(finger.family, finger.station),
      toe: size(toe.family, toe.station),
    },

    lengths: preset.lengths,
  };
  return { fields, projectionOwner };
}

type IReference = AutoMovieHumanF1NativeCalibration.IReference;
