import { LIPSTICK_REFERENCE } from "./LIPSTICK_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLipstick } from "../../../../templates/props/AutoMovieArchetypeLipstick";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { GROOMING_PROP_DRAW_BANDS } from "../handheld-accessories/GROOMING_PROP_DRAW_BANDS";
import { LIPSTICK_COLORS } from "../handheld-accessories/LIPSTICK_COLORS";
import { LIPSTICK_CUTS } from "../handheld-accessories/LIPSTICK_CUTS";
import { LIPSTICK_DRESS } from "../handheld-accessories/LIPSTICK_DRESS";
import { bulletForm } from "../handheld-accessories/bulletForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A lipstick lying on the ground along `+Z`, its bullet out of its far end. The ring at its near
 * end turns the bullet down into the hollow case, and a stated cap slides over the bullet and
 * off again.
 */
export function declareLipstickPart(
  params: AutoMovieArchetypeLipstick.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<"exposure" | "tipDiameter" | "mass", number>> = LIPSTICK_REFERENCE;
  const { caseLength: longCase, width: wideCase } = GROOMING_PROP_DRAW_BANDS.lipstick;
  const { capLength } = params;
  // The bullet follows the ring, and a coupling takes numbers.
  const exposure: number = params.exposure ?? reference.exposure;
  const turn: number = params.turn ?? 360;
  const { size, kg } = ownSizes(
    {
      tipDiameter: reference.tipDiameter,
      mass: reference.mass,
      caseLength: publishedSize(longCase!),
      width: publishedSize(wideCase!),
    },
    params,
    [params.exposure, params.baseLength, params.wall, capLength],
  );
  const { caseLength } = size;
  const baseLength: Measure = params.baseLength ?? times(0.35, caseLength);
  const bore: Measure = less(caseLength, baseLength);
  const outer: Measure = times(0.5, size.width);
  const bullet: Measure = times(0.5, size.tipDiameter);
  // The wall takes its share of what the bullet leaves of the case.
  const wall: number = params.wall ?? 0.5;
  const inner: Measure = plus(times(wall, bullet), times(difference<never>(1, wall), outer));
  const cup: Measure = less(bore, exposure);
  const colors = { ...LIPSTICK_COLORS, ...params.colors };
  /** A place on the axis so far from the near end. */
  const at = (z: Measure): IObjectPart.Point => [0, outer, z];
  const along = { matter: "plastic", turn: OBJECT_TURNS.Y_TO_POS_Z } as const;

  const pieces: Record<string, IObjectPart.IPiece> = {
    base: rodPiece(outer, baseLength, {
      ...along,
      color: colors.works,
      at: at(times(0.5, baseLength)),
      on: "twist",
    }),
    case: rodPiece(outer, bore, {
      ...along,
      color: colors.case,
      bore: inner,
      at: at(plus(baseLength, times(0.5, bore))),
    }),
    // The hollow cup holds the bullet inside the case, with a central bore for the twist spindle.
    cup: rodPiece(times(0.5, plus(bullet, inner)), cup, {
      ...along,
      color: colors.works,
      bore: times(0.5, bullet),
      at: at(less(caseLength, times(0.5, cup))),
      on: "bullet",
    }),
    bullet: {
      ...turnedPiece(
        [
          { y: 0, radius: bullet },
          { y: exposure, radius: bullet },
        ],
        { ...along, matter: "wax", color: colors.bullet, at: at(caseLength), on: "bullet" },
      ),
      sizing: {
        bindings: { tipDiameter: size.tipDiameter },
        draw: {
          family: "lipstick",
          units: { tipDiameter: "m", ...LIPSTICK_CUTS.units },
          laws: LIPSTICK_CUTS.laws,
        },
      },
      drawing: bulletForm(exposure),
    },
  };
  const moves: Record<string, IObjectPart.IMove> = {
    twist: { type: "hinge", range: [0, turn], at: at(0), turn: OBJECT_TURNS.Y_TO_NEG_Z },
    bullet: {
      type: "slide",
      range: [0, exposure],
      at: at(caseLength),
      turn: OBJECT_TURNS.Y_TO_NEG_Z,
      drive: "follower",
    },
  };
  const sites: Record<string, IObjectPart.ISite> = {
    grip: bodyGrip(at(plus(baseLength, times(0.5, bore))), "z+y", bore, outer, {
      matter: "plastic",
    }),
    twistGrip: bodyGrip(at(times(0.5, baseLength)), "z+y", baseLength, outer, {
      matter: "plastic",
      on: "twist",
    }),
    face: {
      at: at(plus(caseLength, exposure)),
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: bullet },
      matter: "wax",
      on: "bullet",
    },
  };
  if (capLength !== undefined) {
    const end: Measure = times(0.5, less(capLength, exposure));
    const hollow: Measure = less(capLength, end);
    pieces["cap"] = rodPiece(outer, hollow, {
      ...along,
      color: colors.case,
      bore: inner,
      at: at(plus(caseLength, times(0.5, hollow))),
      on: "cap",
    });
    pieces["capEnd"] = rodPiece(outer, end, {
      ...along,
      color: colors.case,
      at: at(plus(caseLength, hollow, times(0.5, end))),
      on: "cap",
    });
    moves["cap"] = {
      type: "slide",
      range: [0, capLength],
      at: at(caseLength),
      turn: OBJECT_TURNS.Y_TO_POS_Z,
    };
    sites["capGrip"] = bodyGrip(
      at(plus(caseLength, times(0.5, hollow))),
      "z+y",
      hollow,
      outer,
      { matter: "plastic", on: "cap" },
    );
  }
  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, LIPSTICK_DRESS),
    moves,
    sites,
    rig: { couplings: [followingJoint("bullet", "twist", MEASURE.over(exposure, turn))] },
  });
}
