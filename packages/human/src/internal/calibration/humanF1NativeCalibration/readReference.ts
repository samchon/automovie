import type { IAutoMovieHumanF1, IAutoMovieHumanNativeProjectionPath, IAutoMovieHumanSegmentFrame, IAutoMovieViewPart } from "@automovie/interface";
import "../../../generation/AutoMovieHumanF1NativeSites";
import { AutoMovieHumanF1SegmentLengths } from "../../../generation/AutoMovieHumanF1SegmentLengths";
import { AutoMovieHumanNativeCalipers } from "../../../generation/AutoMovieHumanNativeCalipers";
import { AutoMovieHumanNativeProjectionPath } from "../../../generation/AutoMovieHumanNativeProjectionPath";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import { HUMAN_F1_CALIBRATION_SITES } from "../AutoMovieHumanF1NativeCalibrationData";
import type { AutoMovieHumanF1NativeCalibration } from "../../../generation/AutoMovieHumanF1NativeCalibration";

import { WALL } from "./WALL";
import { ARM } from "./ARM";
import { LEG } from "./LEG";
import { RAIL } from "./RAIL";
import { EXTREMITIES } from "./EXTREMITIES";
import type { ISize } from "./ISize";
import type { IFields } from "./IFields";

type IReference = AutoMovieHumanF1NativeCalibration.IReference;

export function readReference(
  figure: IAutoMovieHumanF1.IAssembly,
  originals: ReadonlyMap<string, IAutoMovieViewPart>,
  onRead?: () => void,
): IReference {
  /*
   * Count attempts immediately before the same actual complete-source caliper
   * reader.
   */
  function size(name: string, station: number): ISize {
    const part: IAutoMovieViewPart | undefined = originals.get(name);
    if (part === undefined)
      throw new Error("actual native calibration source absent: " + name);
    onRead?.();
    return AutoMovieHumanNativeCalipers.read(part, station);
  }

  /*
   * Nominal material site is fixed on the original family, independent of
   * current rail phase.
   */
  function root(name: keyof IFields["roots"]): ISize {
    return size(
      figure.body[name].name,
      figure.body[name].knots[0]! + RAIL[name],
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
    const site: import("../../../generation/AutoMovieHumanF1NativeSites").AutoMovieHumanF1NativeSites.IDigitSite =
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
  const breastRail: number = figure.body.breast.knots[0]! + RAIL.breast;
  const breastSource: IAutoMovieViewPart | undefined = originals.get(
    figure.body.breast.name,
  );
  if (breastSource === undefined)
    throw new Error("original breast projection source absent");
  const projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner =
    AutoMovieHumanNativeProjectionPath.prepare(breastSource, breastRail);
  const fields: IFields = {
    hipJointCentreBreadth:
      2 * AutoMovieHumanSegmentFrame.toLocal(pelvis, femur.origin)[2],
    wall: Object.fromEntries(
      WALL.map(
        ([name, station]: [keyof IFields["wall"], number]): [
          keyof IFields["wall"],
          ISize,
        ] => [name, size(figure.body.trunk.name, station)],
      ),
    ) as IFields["wall"],
    roots: {
      arm: root("arm"),
      leg: root("leg"),
      breast: root("breast"),
      nose: root("nose"),
    },
    breastProjection: projectionOwner.projection,
    arm: Object.fromEntries(
      ARM.map(
        ([name, station]: [keyof IFields["arm"], number]): [
          keyof IFields["arm"],
          ISize,
        ] => [
          name,
          size(
            name === "wrist" ? figure.body.hand.name : figure.body.arm.name,
            station,
          ),
        ],
      ),
    ) as IFields["arm"],
    leg: Object.fromEntries(
      LEG.map(
        ([name, station]: [keyof IFields["leg"], number]): [
          keyof IFields["leg"],
          ISize,
        ] => [name, size(figure.body.leg.name, station)],
      ),
    ) as IFields["leg"],
    extremities: {
      hand: size(figure.body.hand.name, EXTREMITIES.hand),
      foot: size(figure.body.leg.name, EXTREMITIES.foot),
      finger: size(finger.family.name, digitSite("finger", finger.family)),
      toe: size(toe.family.name, digitSite("toe", toe.family)),
    },

    // f1's own joint-centre lengths, read from her stored chain: the reference every length ratio is taken against.
    lengths: AutoMovieHumanF1SegmentLengths.F1,
  };
  return { fields, projectionOwner };
}
