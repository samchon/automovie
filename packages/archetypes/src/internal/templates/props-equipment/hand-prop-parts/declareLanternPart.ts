import { LANTERN_REFERENCE } from "./LANTERN_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeLantern } from "../../../../templates/props/AutoMovieArchetypeLantern";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { publishedSize } from "../authored-measures/publishedSize";
import { LIGHT_COLORS } from "../practical-lighting/LIGHT_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { HAND_LIGHT_DRESSES } from "../practical-lighting/HAND_LIGHT_DRESSES";
import { LANTERN_BANDS } from "../production-gear/LANTERN_BANDS";
import { LANTERN_CAP } from "../practical-lighting/LANTERN_CAP";
import { blownGlobe } from "../practical-lighting/blownGlobe";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, most } = MEASURE;

/** Estimated diameter of the air tubes and lift of the globe, metres. */
const ESTIMATED = { tube: 0.012, lift: 0.015 } as const;

/** Density of soldered tin with the room in it, kg/m쨀. With it the published lantern weighs 2 lb. */
const TIN: number = 475;

/**
 * A hurricane lantern standing on its fount with its bail raised along `X`. The globe lifts
 * with its cap, and the bail falls back about the fount's rim until it lies on the floor.
 */
export function declareLanternPart(
  params: AutoMovieArchetypeLantern.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeLantern.REFERENCE = LANTERN_REFERENCE;
  const colors = { ...LIGHT_COLORS.lantern, ...params.colors };
  const lantern = LANTERN_BANDS;
  const { size, kg } = ownSizes(
    {
      fount: reference.fount,
      wire: reference.wire,
      ...ESTIMATED,
      overall: publishedSize(lantern.overall!),
      bail: publishedSize(lantern.bail!),
      base: publishedSize(lantern.base!),
      height: publishedSize(lantern.height!),
      shade: publishedSize(lantern.shade!),
      crown: publishedSize(lantern.crown!),
      wall: publishedSize(lantern.wall!),
      mass: publishedSize(lantern.mass!),
    },
    params,
  );
  const { fount, base, height, shade, wall, overall } = size;
  const wire: Measure = times(0.5, size.wire);
  const tube: Measure = times(0.5, size.tube);
  const rim: Measure = times(0.5, base);
  const crown: Measure = times(0.5, size.crown);
  const globeTop: Measure = plus(fount, height);
  // A tube stands midway between the globe or the cap and the bail's side.
  const tubeX: Measure = times(0.25, less(plus(most(shade, size.crown), base), size.wire));
  const ringY: Measure = times(0.5, plus(overall, globeTop));
  // An elbow ends in the middle of the collar's wall.
  const inner: Measure = plus(crown, times(0.25, size.tube));
  const bailY: Measure = less(size.bail, wire);
  const rise: Measure = less(bailY, fount);
  const tin = { matter: "steel", color: colors.tin, kgPerM3: TIN } as const;
  const steel = { matter: "steel", color: colors.wire } as const;
  const pieces: Record<string, IObjectPart.IPiece> = {
    fount: rodPiece(rim, fount, { ...tin, at: [0, times(0.5, fount), 0] }),
    globe: {
      ...turnedPiece(
        [
          { y: 0, radius: times(0.5, shade), bore: less(times(0.5, shade), wall) },
          { y: height, radius: crown, bore: less(crown, wall) },
        ],
        { matter: "glass", color: colors.glass, at: [0, fount, 0], on: "lift" },
      ),
      drawing: blownGlobe({ shade, crown: size.crown, height, wall }),
    },
    cap: {
      ...rodPiece(crown, less(overall, globeTop), {
        ...tin,
        at: [0, times(0.5, plus(overall, globeTop)), 0],
        on: "lift",
      }),
      drawing: LANTERN_CAP,
    },
    collar: rodPiece(plus(crown, tube), size.tube, { ...tin, bore: crown, at: [0, ringY, 0] }),
    // The wire under the globe's foot that a finger lifts it by.
    lever: rodPiece(wire, less(rim, times(0.5, shade)), {
      ...steel,
      at: [0, plus(fount, wire), times(0.5, plus(rim, times(0.5, shade)))],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      on: "lift",
    }),
    bail: rodPiece(wire, base, {
      ...steel,
      at: [0, bailY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      on: "bail",
    }),
  };
  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    pieces[`tube${side}`] = rodPiece(tube, less(plus(ringY, tube), fount), {
      ...tin,
      at: [times(sign, tubeX), times(0.5, plus(fount, ringY, tube)), 0],
    });
    pieces[`elbow${side}`] = rodPiece(tube, less(tubeX, inner), {
      ...tin,
      at: [times(scaled<never>(0.5, sign), plus(tubeX, inner)), ringY, 0],
      turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
    });
    pieces[`bail${side}`] = rodPiece(wire, rise, {
      ...steel,
      at: [times(sign, rim), plus(fount, times(0.5, rise)), 0],
      on: "bail",
    });
  }
  const hold: IObjectPart.Point = [0, bailY, 0];
  const assembly = declareObjectPart({
    kg,
    pieces: dressPieces(pieces, HAND_LIGHT_DRESSES.lantern),
    moves: {
      lift: { type: "slide", range: [0, size.lift], at: [0, fount, 0] },
      bail: {
        type: "hinge",
        // Past the level by the angle at which the wire comes down to the floor.
        range: [0, 180],
        stop: { point: hold, plane: { at: [0, wire, 0] } },
        at: [0, fount, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
      },
    },
    sites: {
      grip: { ...bodyGrip(hold, "x+y", base, wire, steel), on: "bail" },
      hook: { ...steel, at: hold, surface: { type: "point" }, on: "bail" },
      light: { at: [0, fount, 0], surface: { type: "point" } },
    },
  });
  const lanternUnits = {
    overall: "m",
    bail: "m",
    base: "m",
    height: "m",
    shade: "m",
    crown: "m",
    wall: "m",
    fount: "m",
    wire: "m",
    tube: "m",
    lift: "m",
    mass: "kg",
  } as const;
  const fixed: Partial<Record<keyof typeof lanternUnits, number>> = {};
  const putFixed = (key: keyof typeof lanternUnits, value: Measure | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  putFixed("overall", overall);
  putFixed("bail", size.bail);
  putFixed("base", base);
  putFixed("height", height);
  putFixed("shade", shade);
  putFixed("crown", size.crown);
  putFixed("wall", wall);
  putFixed("fount", fount);
  putFixed("wire", size.wire);
  putFixed("tube", size.tube);
  putFixed("lift", size.lift);
  putFixed("mass", kg);
  return {
    ...assembly,
    draw: AutoMovieArchetypeDraw.draw<keyof typeof lanternUnits>({
      family: "light",
      units: lanternUnits,
      fixed,
      limits: {
        tube: AutoMovieArchetypeDraw.limitPositive("m", "The air tubes have a diameter."),
        lift: AutoMovieArchetypeDraw.limitPositive("m", "The globe rises off the burner."),
        fount: AutoMovieArchetypeDraw.limitRange("m", 0, "overall", "Fount height fits beneath the lantern globe and cap.", {
          open: "minimum",
        }),
        wire: AutoMovieArchetypeDraw.limitRange("m", 0, "bail", "Bail wire diameter fits within the raised bail height.", {
          open: "minimum",
        }),
      },
      constraints: [
        AutoMovieArchetypeDraw.constraint({
          terms: { overall: 1, fount: -1, height: -1 },
          minimum: 0,
          reason: "The fount and globe fit within the overall lantern height.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { overall: 1, fount: -1, height: -1, tube: -1, lift: -2 },
          minimum: 0,
          reason: "The lifted cap stays in the ring of the air tubes.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { shade: 1, wall: -2 },
          minimum: 0,
          reason: "The globe is hollow at its foot.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { crown: 1, wall: -2 },
          minimum: 0,
          reason: "The globe is hollow at its top.",
        }),
      ],
    }),
  };
}
