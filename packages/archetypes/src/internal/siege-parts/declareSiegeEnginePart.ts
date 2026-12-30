import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { MEASURE } from "../authored-measures/MEASURE";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { geared } from "../rig-ties/geared";
import { SIEGE_ENGINE_COLORS } from "../siege-geometry/SIEGE_ENGINE_COLORS";
import { SIEGE_ENGINE_DRESS } from "../siege-geometry/SIEGE_ENGINE_DRESS";
import { SIEGE_ENGINE_FORMS } from "../siege-geometry/SIEGE_ENGINE_FORMS";
import { siegeArmForm } from "../siege-geometry/siegeArmForm";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { heldAt } from "../stage-prop-parts/heldAt";
import type { ISiegeEngineSizes } from "./ISiegeEngineSizes";
import { siegeEngineSizes } from "./siegeEngineSizes";
import { siegePouch } from "./siegePouch";
import { siegeRelease } from "./siegeRelease";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** How far the arm rises past level, through upright to as far down again as it was drawn. */
const SWING: number = 180;

/**
 * A lever that throws a stone, on the ground at the origin, its long arm level toward `+Z`.
 *
 * While the pin is home its rod holds the cocked arm, and the windlass winds the arm by its
 * ropes. Drawn by half its thickness, the pin frees the arm, whose ropes are then off the
 * windlass.
 */
export function declareSiegeEnginePart(
  params: AutoMovieArchetypeSiegeEngine.IPartParams,
): IAutoMoviePartAssembly {
  const size: ISiegeEngineSizes = siegeEngineSizes(params);
  const { armLength: long, shortArm: short, axleHeight, frameWidth: width } = size;
  const { post, beam, pin, cocked, winchHeight, winchRadius } = size;
  const colors = { ...SIEGE_ENGINE_COLORS, ...params.colors };
  const wood = { matter: "wood", color: colors.wood } as const;
  const iron = { matter: "iron", color: colors.iron } as const;
  const bar = { drawing: ROUND_DRESSES.bar, turn: OBJECT_TURNS.Y_TO_POS_X_ROLL } as const;
  const boxed: boolean = size.boxKg !== undefined;
  const down: Measure = times(-1, cocked);
  const reach: Measure = plus(cocked, SWING);
  const pouch = siegePouch(size, colors);
  /** The windlass's shaft reaches half a post beyond each side, and its crank stands at `+X`. */
  const crank: Measure = times(0.5, plus(width, post));
  const grip: Measure = plus(winchHeight, winchRadius);
  const home = { coordinate: { of: "pin" }, range: { least: 0, most: pin } } as const;
  const across = { turn: OBJECT_TURNS.Y_TO_NEG_X } as const;
  return declareObjectPart({
    ...(size.kg !== undefined ? { kg: size.kg } : {}),
    pieces: dressPieces(
      {
        base: {
          ...boxPiece([width, beam, long], { ...wood, at: [0, times(0.5, beam), 0] }),
          drawing: SIEGE_ENGINE_FORMS.frame,
        },
        ...Object.fromEntries(
          ([["left", 0.5], ["right", -0.5]] as const).map(([side, sign]) => [
            `post-${side}`,
            boxPiece([post, axleHeight, post], {
              ...wood,
              at: [times(sign, less(width, post)), times(0.5, axleHeight), 0],
            }),
          ]),
        ),
        arm: turnedPiece(
          [
            { y: times(-1, short), radius: size.butt },
            { y: 0, radius: size.butt },
            { y: long, radius: size.tip },
          ],
          {
            ...wood,
            ...(size.armKg !== undefined ? { kg: size.armKg } : {}),
            on: "arm",
            at: [0, axleHeight, 0],
            turn: OBJECT_TURNS.Y_TO_POS_Z,
            drawing: siegeArmForm<string>({ long, short, butt: size.butt, tip: size.tip }),
          },
        ),
        axle: { ...rodPiece(size.axle, width, { ...wood, on: "arm", at: [0, axleHeight, 0] }), ...bar },
        ...(size.boxKg !== undefined
          ? {
              counterweight: boxPiece([size.boxSide, size.boxSide, size.boxSide], {
                ...iron,
                kg: size.boxKg,
                on: "counterweight",
                at: [0, less(axleHeight, times(0.5, size.boxSide)), times(-1, short)],
              }),
              "counterweight-axle": {
                ...rodPiece(size.axle, size.boxSide, {
                  ...iron,
                  on: "arm",
                  at: [0, axleHeight, times(-1, short)],
                }),
                ...bar,
              },
            }
          : {}),
        ...pouch.pieces,
        ...siegeRelease(size, { wood, iron }),
        "winch-shaft": {
          ...rodPiece(pin, times(2, crank), { ...iron, on: "winch", at: [0, winchHeight, 0] }),
          ...bar,
        },
        "winch-drum": rodPiece(size.drum, less(width, times(2, post)), {
          ...wood,
          on: "winch",
          at: [0, winchHeight, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          drawing: SIEGE_ENGINE_FORMS.drum,
        }),
        "winch-crank": rodPiece(pin, winchRadius, {
          ...iron,
          on: "winch",
          at: [crank, plus(winchHeight, times(0.5, winchRadius)), 0],
          drawing: SIEGE_ENGINE_FORMS.crank,
        }),
        "winch-grip": rodPiece(pin, size.crankGrip, {
          ...wood,
          on: "winch",
          at: [plus(crank, times(0.5, size.crankGrip)), grip, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
          drawing: SIEGE_ENGINE_FORMS.handle,
        }),
      },
      SIEGE_ENGINE_DRESS,
    ),
    moves: {
      arm: { type: "hinge", at: [0, axleHeight, 0], ...across, range: [down, reach] },
      ...(boxed
        ? {
            counterweight: {
              type: "hinge",
              on: "arm",
              at: [0, axleHeight, times(-1, short)],
              ...across,
              range: [times(-1, reach), cocked],
              drive: "follower",
            } as const,
          }
        : {}),
      ...(size.slingLength !== undefined
        ? {
            // Its cords turn all the way round the tip.
            sling: {
              type: "hinge",
              on: "arm",
              at: [0, axleHeight, long],
              ...across,
              range: "endless",
            } as const,
          }
        : {}),
      pin: {
        type: "slide",
        at: [0, beam, long],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: [0, size.pinTravel],
      },
      winch: {
        type: "hinge",
        at: [0, winchHeight, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        range: "endless",
      },
    },
    sites: {
      pouch: pouch.site,
      frame: {
        matter: "wood",
        at: [0, beam, 0],
        surface: { type: "rectangle", width, depth: long },
      },
      pin: bodyGrip([0, beam, long], "x+z", beam, pin, { matter: "iron", on: "pin" }),
      winch: {
        ...bodyGrip([plus(crank, times(0.5, size.crankGrip)), grip, 0], "x+y", size.crankGrip, pin, {
          matter: "wood",
          on: "winch",
        }),
        holds: { turnX: { type: "open" } },
      },
    },
    rig: {
      couplings: [
        // The box hangs plumb however the arm turns.
        ...(boxed ? [geared("counterweight", "arm", -1)] : []),
        heldAt("arm", down, { of: "pin", least: 0, most: pin }),
        {
          type: "sum",
          id: "windlassRopes",
          terms: [
            { coordinate: { of: "arm" }, factor: size.winchRatio },
            { coordinate: { of: "winch" }, factor: 1 },
          ],
          range: { least: 0, most: 0 },
          while: [home],
          at: "engaged",
        },
      ],
      // The cords resist no turn about the tip.
      ...(size.slingLength !== undefined
        ? { loose: [{ type: "joints", id: "slingSwing", joints: ["sling"] } as const] }
        : {}),
    },
  });
}
