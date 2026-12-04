import type { IAutoMovieHumanDigitCrease, IAutoMovieHumanDigitJointRelief, IAutoMovieHumanDigitProfile, IAutoMovieHumanDigitSection, IAutoMovieHumanHandWindow, IAutoMovieHumanNailPlate } from "@automovie/interface";
import { AutoMovieHumanSeamCarve } from "../../../lofting/AutoMovieHumanSeamCarve";
import { AutoMovieHumanSeamUnion } from "../../../lofting/AutoMovieHumanSeamUnion";
import { AutoMovieHumanDigitCrease } from "../../../generation/AutoMovieHumanDigitCrease";
import { AutoMovieHumanDigitJointRelief } from "../../../generation/AutoMovieHumanDigitJointRelief";
import { AutoMovieHumanHandWindow } from "../../../generation/AutoMovieHumanHandWindow";
import { AutoMovieHumanNailFold } from "../../../generation/AutoMovieHumanNailFold";

import { creasesOf } from "./creasesOf";
import { plateOf } from "./plateOf";

export function of(
  input: IAutoMovieHumanDigitProfile.IInput,
): IAutoMovieHumanDigitProfile.OfResult {
  const j1: number = input.joints[1];
  function radiusAt(s: number): number {
    const [w, p, d] = input.base(s);

    return (w + (p + d) / 2) / 2;
  }

  // Joint windows: centred on each joint, half a turn's length either side.
  const reliefs: IAutoMovieHumanDigitJointRelief.IInput[] = input.joints.map(
    (at: number): IAutoMovieHumanDigitJointRelief.IInput => ({
      at,
      half: Math.max(1, input.softness * radiusAt(at)),
      radius: radiusAt(at),
    }),
  );

  const creases: IAutoMovieHumanDigitCrease.IInput[] = creasesOf(input);

  // The pulp's middle halfway from the distal joint to the apex.
  const distal: number = input.length - j1;
  const middle: number = j1 + distal / 2;
  const pad: IAutoMovieHumanHandWindow.IMassSize = {
    length: distal,
    width: input.base(middle)[0],
    depth: input.base(middle)[1],
  };

  const plate: IAutoMovieHumanNailPlate.ISize = plateOf(input);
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
        sum + AutoMovieHumanDigitJointRelief.height(r, at),
      0,
    );
    const groove: number = creases.reduce(
      (sum: number, c: IAutoMovieHumanDigitCrease.IInput): number =>
        sum + AutoMovieHumanDigitCrease.depth(c, at),
      0,
    );
    const u: number = (at - plateRoot) / plate.length;

    // Volume only grows by the bumps (swelling, pulp, fold) and only the
    // declared recess (the creases) carves it (`AutoMovieHumanSeamUnion`,
    // `AutoMovieHumanSeamCarve`).
    const w: number = AutoMovieHumanSeamUnion.bump(w0, swell);
    const palmar: number = AutoMovieHumanSeamUnion.bump(
      AutoMovieHumanSeamCarve.dent(
        AutoMovieHumanSeamUnion.bump(p0, swell),
        -groove,
      ),
      AutoMovieHumanHandWindow.mass(
        AutoMovieHumanHandWindow.PULP,
        pad,
        at - middle,
        0,
      ),
    );
    const dorsal: number = AutoMovieHumanSeamUnion.bump(
      AutoMovieHumanSeamUnion.bump(d0, swell),
      AutoMovieHumanNailFold.height(plate, u, 0),
    );

    // Over the plate the dorsal midline takes the plate's arch: its apex
    // share is the plate's curvature over the half ellipse's, d / w^2,
    // weighed in by a window over the plate's length.
    const weight: number =
      Math.abs(u - 0.5) < 0.5
        ? AutoMovieHumanHandWindow.bump((u - 0.5) / 0.5).value
        : 0;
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

/*
 * Least apex share a section half keeps convex with (`AutoMovieHumanDigitSection`'s domain is (0, 1.5]).
 */
const APEX_MIN: number = 0.3;

/*
 * Greatest apex share, the section half's domain end.
 */
const APEX_MAX: number = 1.5;
