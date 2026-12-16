import type {
  IAutoMovieHumanDigitCrease,
  IAutoMovieHumanDigitJointRelief,
  IAutoMovieHumanDigitProfile,
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanHandWindow,
  IAutoMovieHumanNailPlate,
} from "@automovie/interface";

import { HUMAN_HAND_WINDOW_PULP } from "../../hand/hand-window/HUMAN_HAND_WINDOW_PULP";
import { humanHandWindowBump } from "../../hand/hand-window/humanHandWindowBump";
import { humanHandWindowMass } from "../../hand/hand-window/humanHandWindowMass";
import { humanSeamCarveDent } from "../../seam/seam-carve/humanSeamCarveDent";
import { humanSeamUnionBump } from "../../seam/seam-union/humanSeamUnionBump";
import { humanDigitCreaseDepth } from "../digit-crease/humanDigitCreaseDepth";
import { humanDigitJointReliefHeight } from "../digit-joint-relief/humanDigitJointReliefHeight";
import { humanNailFoldHeight } from "../nail-fold/humanNailFoldHeight";
import { humanDigitProfileCreasesOf } from "./humanDigitProfileCreasesOf";
import { humanDigitProfilePlateOf } from "./humanDigitProfilePlateOf";
import { humanDigitProfileReadDigitJointRadius } from "./humanDigitProfileReadDigitJointRadius";

/**
 * The section shape at every arc length.
 *
 * @param input The digit's base and loci.
 */
export function humanDigitProfileOf(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitProfile.OfResult {
  const j1: number = input.joints[1];

  // Joint windows: centred on each joint, half a turn's length either side.
  const reliefs: IAutoMovieHumanDigitJointRelief.IInput[] = input.joints.map(
    (at: number): IAutoMovieHumanDigitJointRelief.IInput => {
      const radius: number = humanDigitProfileReadDigitJointRadius(input, at);
      return {
        at,
        half: Math.max(1, input.softness * radius),
        radius,
        share: input.jointReliefShare,
      };
    },
  );

  const creases: IAutoMovieHumanDigitCrease.IInput[] = humanDigitProfileCreasesOf(
    input,
    reliefs,
  );

  // The pulp's middle halfway from the distal joint to the apex.
  const distal: number = input.length - j1;
  const middle: number = j1 + distal / 2;
  const [width, depth]: [number, number, number] = input.base(middle);
  const pad: IAutoMovieHumanHandWindow.IMassSize = {
    length: distal,
    width,
    depth,
  };

  const plate: IAutoMovieHumanNailPlate.ISize = humanDigitProfilePlateOf(input);
  const plateRoot: number = input.cap - plate.length;

  // The plate's transverse arch, a parabola of rise `sag` over half width
  // W / 2, curves by 8 sag / W^2 at its midline.
  const plateCurvature: number =
    (8 * plate.sag) / (plate.width * plate.width);

  return (s: number): IAutoMovieHumanDigitSection.IShape => {
    const at: number = Math.min(s, input.cap);
    const [w0, p0, d0] = input.base(at);
    const swell: number = reliefs.reduce(
      (sum: number, r: IAutoMovieHumanDigitJointRelief.IInput): number =>
        sum + humanDigitJointReliefHeight(r, at),
      0,
    );
    const groove: number = creases.reduce(
      (sum: number, c: IAutoMovieHumanDigitCrease.IInput): number =>
        sum + humanDigitCreaseDepth(c, at),
      0,
    );
    const u: number = (at - plateRoot) / plate.length;

    // Volume only grows by the bumps (swelling, pulp, fold) and only the
    // declared recess (the creases) carves it (`AutoMovieHumanSeamUnion`,
    // `AutoMovieHumanSeamCarve`).
    const w: number = humanSeamUnionBump(w0, swell);
    const palmar: number = humanSeamUnionBump(
      humanSeamCarveDent(humanSeamUnionBump(p0, swell), -groove),
      humanHandWindowMass(input.pulp ?? HUMAN_HAND_WINDOW_PULP, pad, at - middle, 0),
    );
    const dorsal: number = humanSeamUnionBump(
      humanSeamUnionBump(d0, swell),
      humanNailFoldHeight(plate, u, 0),
    );

    // Over the plate the dorsal midline takes the plate's arch: its apex
    // share is the plate's curvature over the half ellipse's, d / w^2,
    // weighed in by a window over the plate's length.
    const weight: number =
      Math.abs(u - 0.5) < 0.5 ? humanHandWindowBump((u - 0.5) / 0.5).value : 0;
    const plateApex: number = Math.min(
      APEX_MAX,
      Math.max(APEX_MIN, (plateCurvature * w * w) / dorsal),
    );

    return {
      width: w,
      palmar,
      dorsal,
      side: (w * w) / (palmar * dorsal),
      palmarApex: 1,
      dorsalApex: 1 + (plateApex - 1) * weight,
    };
  };
}

/**
 * Least apex share a section half keeps convex with (`AutoMovieHumanDigitSection`'s domain is (0, 1.5]).
 */
const APEX_MIN: number = 0.3;

/**
 * Greatest apex share, the section half's domain end.
 */
const APEX_MAX: number = 1.5;
