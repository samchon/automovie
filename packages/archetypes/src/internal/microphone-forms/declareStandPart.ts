import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { MICROPHONE_BUILDS } from "../microphone/MICROPHONE_BUILDS";
import { MICROPHONE_DRESS } from "../microphone/MICROPHONE_DRESS";
import { MICROPHONE_STANDS } from "../microphone/MICROPHONE_STANDS";
import type { STAND_REFERENCES } from "../microphone/STAND_REFERENCES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { standLegs } from "../percussion-forms/standLegs";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, least } = MEASURE;

/**
 * Steel tubes, the inner ones and the legs declared as full rods, kg/m³. With this density the
 * reference boom stand has its reference mass.
 */
const TUBES = { matter: "steel", kgPerM3: 2383 } as const;

/**
 * A round base, hollow below and declared full, kg/m³. With this density the reference straight
 * stand has its reference mass.
 */
const CAST = { matter: "iron", kgPerM3: 1890 } as const;

const MOULDED = { matter: "plastic" } as const;

/** The first leg stands under the boom, so that what the boom carries stays over the feet. */
const HEADINGS: readonly number[] = [0, 120, -120];

/**
 * A microphone's floor stand at its lowest: three legs or a round weighted base, the lower tube, the
 * upper tube that slides in it, and the clip, on the upper tube or on the end of a boom along `+Z`.
 *
 * A clutch at the lower tube's top holds the height, and a knob at the boom's clamp the tilt, until
 * each is turned to its end.
 */
export function declareStandPart(
  params: AutoMovieArchetypeMicrophone.IPartParams<AutoMovieArchetypeMicrophone.StandKind>,
  reference: (typeof STAND_REFERENCES)["parts"][AutoMovieArchetypeMicrophone.StandKind],
): IAutoMoviePartAssembly {
  const usual: AutoMovieArchetypeMicrophone.IStandForm = MICROPHONE_STANDS[params.kind];
  const { top = usual.top, foot = usual.foot } = params;
  const fixed: Record<string, IObjectPart.IPlaced> = {};
  const { size, kg } = ownSizes(reference, params, [
    params.build,
    // The reference mass is that of the usual form.
    top === usual.top ? undefined : top,
    foot === usual.foot ? undefined : foot,
  ]);
  const { clutch, knob, boom, clip }: AutoMovieArchetypeMicrophone.IStandBuild = {
    ...MICROPHONE_BUILDS.stand,
    ...params.build,
  };
  const boomed: boolean = top === "boom";
  const legged: boolean = foot === "legs";
  const { minHeight, overlap, clipWidth } = size;
  const outer: Measure = times(0.5, size.lower);
  const inner: Measure = times(0.5, size.upper);
  const travel: Measure = less(size.maxHeight, minHeight);
  /** The height at which the legs or the base let the tube go. */
  const hub: Measure = legged ? size.hub : size.baseHeight;
  const sleeve: Measure = less(minHeight, overlap);
  const collar: Measure = times(clutch.long, size.lower);
  /** The upper tube keeps its overlap when it is drawn out, so it reaches so far down. */
  const deep: Measure = less(sleeve, plus(overlap, travel));
  const upright = (
    radius: Measure,
    from: Measure,
    to: Measure,
    more: Omit<Parameters<typeof rodPiece>[2], "at" | "turn">,
  ): IObjectPart.IPiece =>
    rodPiece(radius, less(to, from), { ...more, at: [0, times(0.5, plus(from, to)), 0] });

  const pieces: Record<string, IObjectPart.IPiece> = {
    ...(legged
      ? standLegs(fixed, "stand", {
          at: [0, 0],
          joint: hub,
          reach: times(0.5, size.spread),
          radius: times(0.5, size.leg),
          headings: HEADINGS,
          tube: TUBES,
        })
      : { base: upright(times(0.5, size.baseDiameter), 0, hub, { ...CAST, bore: outer }) }),
    // The lower tube goes down through its foot as far as the upper one does.
    "lower-tube": upright(outer, least(hub, deep), sleeve, {
      ...TUBES,
      bore: times(0.5, plus(outer, inner)),
    }),
    "upper-tube": upright(inner, deep, minHeight, { ...TUBES, on: "height" }),
    heightClutch: upright(times(clutch.thick, outer), less(sleeve, collar), sleeve, {
      ...MOULDED,
      bore: outer,
      on: "heightClutch",
    }),
    clip: boxPiece([clipWidth, size.clip, times(clip, clipWidth)], {
      ...MOULDED,
      at: [0, plus(minHeight, times(0.5, size.clip)), boomed ? size.boom : 0],
      on: boomed ? "tilt" : "height",
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {
    height: { type: "slide", range: [0, travel], at: [0, minHeight, 0] },
    heightClutch: { type: "hinge", range: [0, clutch.turn], at: [0, sleeve, 0] },
  };
  if (boomed) {
    const reach: Measure = times(knob.reach, size.upper);
    pieces["boom"] = rodPiece(times(boom, inner), size.boom, {
      ...TUBES,
      at: [0, minHeight, times(0.5, size.boom)],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      on: "tilt",
    });
    pieces["tiltKnob"] = rodPiece(times(knob.thick, inner), reach, {
      ...MOULDED,
      at: [times(0.5, reach), minHeight, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "tiltKnob",
    });
    // The boom rises about the clamp, and sinks as far the other way.
    moves["tilt"] = {
      type: "hinge",
      range: [times(-1, size.tilt), size.tilt],
      at: [0, minHeight, 0],
      turn: OBJECT_TURNS.Y_TO_NEG_X,
      on: "height",
    };
    moves["tiltKnob"] = {
      type: "hinge",
      range: [0, knob.turn],
      at: [reach, minHeight, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X,
      on: "height",
    };
  }
  return declareObjectPart({
    kg,
    fixed,
    pieces: dressPieces(pieces, [
      // A leg runs up from its foot here.
      [/^standLeg\d$/, ROUND_DRESSES.legFromFoot],
      ...MICROPHONE_DRESS[params.kind],
    ]),
    moves,
    rig: {
      couplings: [
        {
          type: "latch",
          id: "heightLock",
          locked: { of: "height" },
          by: { of: "heightClutch" },
          free: { least: clutch.turn, most: clutch.turn },
        },
        ...(boomed
          ? [
              {
                type: "latch" as const,
                id: "tiltLock",
                locked: { of: "tilt" },
                by: { of: "tiltKnob" },
                free: { least: knob.turn, most: knob.turn },
              },
            ]
          : []),
      ],
    },
    sites: {
      // The adapter of a microphone seats here.
      mount: {
        at: [0, minHeight, boomed ? size.boom : 0],
        surface: { type: "point" },
        matter: "plastic",
        on: boomed ? "tilt" : "height",
      },
      shaftGrip: bodyGrip(
        [0, times(0.5, plus(hub, sleeve)), 0],
        "y-z",
        less(sleeve, hub),
        outer,
        { matter: "steel" },
      ),
    },
  });
}
