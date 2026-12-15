import type {
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { AutoMovieHumanF1NativeCalibration } from "../../../generation/f1/AutoMovieHumanF1NativeCalibration";
import "../../../generation/f1/AutoMovieHumanF1NativeSites";
import { humanNativeProjectionPathPrepare } from "../../attachment/native-projection-path/humanNativeProjectionPathPrepare";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { HUMAN_F1_CALIBRATION_SITES } from "../f1-native-calibration-data/HUMAN_F1_CALIBRATION_SITES";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "../f1-segment-lengths/HUMAN_F1_SEGMENT_LENGTHS_F1";
import { humanNativeCalipersRead } from "../native-calipers/humanNativeCalipersRead";
import { HUMAN_F1_NATIVE_CALIBRATION_ARM } from "./HUMAN_F1_NATIVE_CALIBRATION_ARM";
import { HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES } from "./HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "./HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NATIVE_CALIBRATION_RAIL } from "./HUMAN_F1_NATIVE_CALIBRATION_RAIL";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "./HUMAN_F1_NATIVE_CALIBRATION_WALL";

/**
 * Prepare calipers and their source-bound projection owner; its endpoint
 * Point0/axis2 counts stay separate from caliper attempts.
 */
export function humanF1NativeCalibrationReadReference(
  figure: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  onRead?: () => void,
): IReference {
  /**
   * Count attempts immediately before the same actual complete-source caliper
   * reader.
   */
  function size(name: string, station: number): IAutoMovieHumanF1NativeLaw.ISize {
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
  function root(name: keyof IAutoMovieHumanF1NativeLaw.IFields["roots"]): IAutoMovieHumanF1NativeLaw.ISize {
    return size(
      figure.body[name].name,
      figure.body[name].knots[0]! + HUMAN_F1_NATIVE_CALIBRATION_RAIL[name],
    );
  }
  const femur: IAutoMovieHumanSegmentFrame | undefined =
    figure.frames.get("femur");
  const pelvis: IAutoMovieHumanSegmentFrame | undefined =
    figure.frames.get("pelvis");
  if (femur === undefined || pelvis === undefined)
    throw new Error("F1 support calibration needs pelvis/femur frames");
  const finger: IAutoMovieHumanF1.IDigit | undefined = figure.digits.find(
    (digit: IAutoMovieHumanF1.IDigit): boolean =>
      digit.limb === "arm" && digit.knuckle,
  );
  const toe: IAutoMovieHumanF1.IDigit | undefined = figure.digits.find(
    (digit: IAutoMovieHumanF1.IDigit): boolean =>
      digit.limb === "leg" && digit.knuckle,
  );
  if (finger === undefined || toe === undefined)
    throw new Error(
      "F1 authored-root calibration needs retained digit families",
    );

  // A digit's caliper stands at its site by definition (the site owner's `digits`), on the digit the site was read on. A first knot
  // is where a digit's fitted skin begins, which is no joint and moves with every refit of its root.
  function digitSite(
    kind: "finger" | "toe",
    family: IAutoMovieHumanF1.IDigit["family"],
  ): number {
    const site: import("../../../generation/f1/AutoMovieHumanF1NativeSites").AutoMovieHumanF1NativeSites.IDigitSite =
      HUMAN_F1_CALIBRATION_SITES.digits[kind];
    if (site.family !== family.name)
      throw new Error(
        "the " +
          kind +
          "'s caliper site was read on " +
          site.family +
          ", not on " +
          family.name,
      );
    if (
      site.station < family.knots[0]! ||
      site.station > family.knots.at(-1)!
    )
      throw new Error(
        "the " +
          kind +
          "'s caliper site at " +
          site.station +
          " mm lies outside " +
          family.name +
          "'s fitted stations",
      );
    return site.station;
  }

  // One immutable-original world metric is shared with every generated projection candidate.
  const breastRail: number = figure.body.breast.knots[0]! + HUMAN_F1_NATIVE_CALIBRATION_RAIL.breast;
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
      HUMAN_F1_NATIVE_CALIBRATION_WALL.map(
        ([name, station]: [keyof IAutoMovieHumanF1NativeLaw.IFields["wall"], number]): [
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
      HUMAN_F1_NATIVE_CALIBRATION_ARM.map(
        ([name, station]: [keyof IAutoMovieHumanF1NativeLaw.IFields["arm"], number]): [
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
      HUMAN_F1_NATIVE_CALIBRATION_LEG.map(
        ([name, station]: [keyof IAutoMovieHumanF1NativeLaw.IFields["leg"], number]): [
          keyof IAutoMovieHumanF1NativeLaw.IFields["leg"],
          IAutoMovieHumanF1NativeLaw.ISize,
        ] => [name, size(figure.body.leg.name, station)],
      ),
    ) as IAutoMovieHumanF1NativeLaw.IFields["leg"],
    extremities: {
      hand: size(figure.body.hand.name, HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES.hand),
      foot: size(figure.body.leg.name, HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES.foot),
      finger: size(finger.family.name, digitSite("finger", finger.family)),
      toe: size(toe.family.name, digitSite("toe", toe.family)),
    },

    // f1's own joint-centre lengths, read from her stored chain: the reference every length ratio is taken against.
    lengths: HUMAN_F1_SEGMENT_LENGTHS_F1,
  };
  return { fields, projectionOwner };
}

type IReference = AutoMovieHumanF1NativeCalibration.IReference;
