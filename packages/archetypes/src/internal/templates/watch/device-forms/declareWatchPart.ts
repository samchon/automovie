import { WATCH_REFERENCE } from "./WATCH_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWatch } from "../../../../templates/props/AutoMovieArchetypeWatch";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { followingJoint } from "../part-templates/followingJoint";
import { WORN_PROP_DRAW_BANDS } from "../wearable-geometry/WORN_PROP_DRAW_BANDS";
import { strapRing } from "./strapRing";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the case with its module and the empty room in it, kg/m³. With it the F-91W on
 * the reference strap has the mass that Casio publishes.
 */
const CASE: number = 675;

/** The published figure of one size of the F-91W. */
function published(size: "width" | "caseLength" | "height" | "mass"): number {
  const { value } = WORN_PROP_DRAW_BANDS.watch[size] as { readonly value: number };
  return value;
}

/** A wristwatch dial up with 12 o'clock toward `-Z`, its strap straight or round a wrist. */
export function declareWatchPart(
  params: AutoMovieArchetypeWatch.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeWatch.REFERENCE = WATCH_REFERENCE;
  const { size, kg } = ownSizes(
    {
      width: published("width"),
      caseLength: published("caseLength"),
      height: published("height"),
      mass: published("mass"),
    },
    params,
    [params.depth, params.thickness, params.strapWidth, params.crownDiameter, params.minuteLength],
  );
  const { width, caseLength, height } = size;
  const depth: Measure = params.depth ?? reference.depth;
  const thickness: Measure = params.thickness ?? reference.thickness;
  const strapWidth: Measure = params.strapWidth ?? reference.strapWidth;
  // Estimates, which stand until the author states the sizes.
  const bezel: Measure = params.bezelDepth ?? times(0.1, caseLength);
  const buckle = {
    width: params.buckleWidth ?? times(1.2, strapWidth),
    length: params.buckleLength ?? times(0.5, strapWidth),
    height: params.buckleThickness ?? times(1.5, thickness),
  };

  const wide: Measure | undefined = params.wristDiameter;
  const wrist =
    wide === undefined
      ? null
      : { deep: times(0.5, params.wristDepth ?? wide), wide: times(0.5, wide) };
  // A closed strap stands on its lowest point, and the case lies on its highest one.
  const seat: Measure =
    wrist === null ? thickness : times(2, plus(wrist.deep, thickness));
  const dial: Measure = plus(seat, height);
  const buckleZ: Measure =
    wrist === null ? times(0.5, less(depth, buckle.length)) : 0;
  const pieces: Record<string, IObjectPart.IPiece> = {
    ...(wrist === null
      ? {
          strap: boxPiece([strapWidth, thickness, depth], {
            matter: "rubber",
            at: [0, times(0.5, thickness), 0],
          }),
        }
      : strapRing({ ...wrist, width: strapWidth, thickness }, { matter: "rubber" })),
    buckle: boxPiece([buckle.width, buckle.height, buckle.length], {
      matter: "steel",
      at: [0, times(0.5, buckle.height), buckleZ],
    }),
    case: boxPiece([width, height, caseLength], {
      matter: "plastic",
      kgPerM3: CASE,
      at: [0, plus(seat, times(0.5, height)), 0],
      slab: { along: "y", corner: times(0.1, width), round: times(0.1, height) },
    }),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {
    grip: bodyGrip(
      [0, plus(seat, times(0.5, height)), 0],
      "z+y",
      caseLength,
      times(0.5, width),
      { matter: "plastic" },
    ),
    face: {
      at: [0, dial, 0],
      surface: { type: "rectangle", width, depth: caseLength },
      matter: "glass",
    },
    bezel: {
      at: [0, dial, times(0.5, less(bezel, caseLength))],
      surface: { type: "rectangle", width, depth: bezel },
      matter: "plastic",
    },
    wear: {
      at: [0, less(seat, thickness), 0],
      turn: OBJECT_TURNS.X_TO_POS_Z_DOWN,
      surface: { type: "point" },
      matter: "rubber",
    },
    clasp:
      wrist === null
        ? bodyGrip(
            [0, times(0.5, buckle.height), buckleZ],
            "x+z",
            buckle.width,
            times(0.5, buckle.height),
            { matter: "steel" },
          )
        : bodyGrip(
            [0, times(0.5, buckle.height), 0],
            "z-y",
            buckle.length,
            times(0.5, buckle.width),
            { matter: "steel" },
          ),
  };
  if (params.crownDiameter !== undefined) addCrown(params.crownDiameter);
  if (params.minuteLength !== undefined) addHands(params.minuteLength);
  return declareObjectPart({
    kg,
    pieces,
    moves,
    sites,
    ...(params.minuteLength === undefined
      ? {}
      : { rig: { couplings: [followingJoint("hourHand", "minuteHand", MEASURE.over(1, 12))] } }),
  });

  /** The winding crown on the middle of one side of the case. */
  function addCrown(diameter: Measure): void {
    const reach: Measure = params.crownReach ?? times(0.75, diameter);
    const sign: 1 | -1 = params.crownSide === "left" ? -1 : 1;
    const turn: IObjectPart.Turn =
      sign === 1 ? OBJECT_TURNS.Y_TO_POS_X : OBJECT_TURNS.Y_TO_NEG_X;
    const at: IObjectPart.Point = [
      times(scaled<never>(0.5, sign), plus(width, reach)),
      plus(seat, times(0.5, height)),
      0,
    ];
    pieces["crown"] = rodPiece(times(0.5, diameter), reach, {
      matter: "steel",
      on: "crown",
      at,
      turn,
    });
    moves["crown"] = { type: "hinge", range: "endless", at, turn };
    sites["crownPinch"] = bodyGrip(at, "x+y", reach, times(0.5, diameter), {
      matter: "steel",
      on: "crown",
    });
  }

  /** Both hands at 12 o'clock. The minute hand turns clockwise and takes the other along. */
  function addHands(minuteLength: Measure): void {
    const thick: Measure = params.handHeight ?? times(0.03, minuteLength);
    const broad: Measure = params.handWidth ?? times(0.08, minuteLength);
    for (const [name, length, under] of [
      ["hourHand", params.hourLength ?? times(0.65, minuteLength), 0],
      ["minuteHand", minuteLength, 1],
    ] as const) {
      const y: Measure = plus(dial, times(under, thick));
      pieces[name] = boxPiece([broad, thick, length], {
        matter: "steel",
        on: name,
        at: [0, plus(y, times(0.5, thick)), times(-0.5, length)],
      });
      moves[name] = {
        type: "hinge",
        range: "endless",
        at: [0, dial, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        ...(under === 0 ? { drive: "follower" as const } : {}),
      };
      sites[`${name}Tip`] = {
        at: [0, plus(y, thick), times(-1, length)],
        surface: { type: "point" },
        matter: "steel",
        on: name,
      };
    }
  }
}
