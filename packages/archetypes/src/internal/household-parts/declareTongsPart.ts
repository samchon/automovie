import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { KITCHEN_UTENSIL_COLORS } from "../kitchen-utensil/KITCHEN_UTENSIL_COLORS";
import { turnedWall } from "../detail-forms/turnedWall";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** Spring tongs open on their long edges along `+Z`, one strip bent round at the origin. */
export function declareTongsPart(
  params: AutoMovieArchetypeKitchenUtensil.ITongsPartParams,
  reference: (typeof AutoMovieArchetypeKitchenUtensil.REFERENCE)["tongs"],
): IAutoMoviePartAssembly {
  const colors = { ...KITCHEN_UTENSIL_COLORS, ...params.colors };
  const { size, kg } = ownSizes(reference, params, [
    params.tipLength,
    params.tipThickness,
    params.tipHeight,
    params.bendWidth,
  ]);
  const { armLength: length, armWidth, armThickness: thin, openWidth } = size;
  const tipHeight: Measure = params.tipHeight ?? armWidth;
  const tipLong: Measure = scaled<string>(0.5, params.tipLength ?? scaled<string>(0.06, length));
  const tipThick: Measure = scaled<string>(0.5, params.tipThickness ?? scaled<string>(3, thin));
  const bend: Measure = scaled<string>(0.5, params.bendWidth ?? armWidth);
  const half: Measure = scaled<string>(0.5, openWidth);
  // The wider of strip and tips lies on the ground.
  const y: Measure = scaled<string>(0.5, larger<string>(armWidth, tipHeight));
  const inner: Measure = difference<string>(half, tipThick);
  // An arm turns about its end of the bend until the inner side of its tip is in the middle.
  const out: Measure = difference<string>(inner, bend);
  const closing: Measure = sum<string>(
    { function: "atan", of: quotient<string>(out, length) },
    {
      function: "asin",
      of: quotient<string>(bend, {
        function: "sqrt",
        of: sum<string>(product<string>(length, length), product<string>(out, out)),
      }),
    },
  );
  const steel = { matter: "steel", color: colors.steel } as const;
  const pieces: Record<string, IObjectPart.IPiece> = {
    spring: turnedPiece(
      [
        { y: 0, radius: bend, bore: difference<string>(bend, thin) },
        { y: armWidth, radius: bend, bore: difference<string>(bend, thin) },
      ],
      {
        ...steel,
        at: [0, difference<string>(y, scaled<string>(0.5, armWidth)), 0],
        arc: { from: 180, to: 360 },
        drawing: turnedWall<string>({
          foot: bend,
          rim: bend,
          wall: thin,
          height: armWidth,
          arc: { from: 180, to: 360 },
        }),
      },
    ),
  };
  const moves: Record<string, IObjectPart.IMove> = {};
  const sites: Record<string, IObjectPart.ISite> = {};
  for (const [name, side] of [["left", 1], ["right", -1]] as const) {
    const on: string = `${name}Arm`;
    const across = (x: Measure): Measure => scaled<string>(side, x);
    pieces[`${name}Strip`] = {
      ...steel,
      on,
      at: [0, y, 0],
      shape: {
        type: "plate",
        width: armWidth,
        thickness: thin,
        across: { x: 0, y: 1, z: 0 },
        from: { part: null, offset: { x: across(bend) } },
        to: { part: null, offset: { x: across(half), z: length } },
        lies: side > 0 ? "above" : "below",
      },
      volume: product<string>(armWidth, thin, length),
    };
    pieces[`${name}TipPad`] = {
      ...steel,
      on,
      at: [across(half), y, length],
      shape: {
        type: "ellipsoid",
        radii: { x: tipThick, y: scaled<string>(0.5, tipHeight), z: tipLong },
      },
      volume: product<string>((2 / 3) * Math.PI, tipThick, tipHeight, tipLong),
    };
    moves[on] = {
      type: "hinge",
      range: [0, closing],
      ...(side < 0 ? { drive: "follower" as const } : {}),
      at: [across(bend), y, 0],
      turn: side > 0 ? OBJECT_TURNS.Y_TO_NEG_Y : OBJECT_TURNS.IDENTITY,
    };
    sites[`${name}Tip`] = {
      at: [across(inner), y, length],
      turn: BAR_LAYS[side > 0 ? "y-x" : "y+x"].site,
      surface: { type: "rectangle", width: scaled<string>(0.5, tipHeight), depth: tipLong },
      matter: "steel",
      on,
    };
  }
  return declareObjectPart({
    kg,
    pieces,
    moves,
    sites: {
      // The hand goes round both open arms at their middle.
      grip: bodyGrip(
        [0, y, scaled<string>(0.5, length)],
        "z+y",
        difference<string>(length, scaled<string>(2, tipLong)),
        scaled<string>(0.5, sum<string>(half, bend)),
        { matter: "steel" },
      ),
      ...sites,
      tips: { at: [0, y, length], surface: { type: "span", length: openWidth } },
    },
    rig: {
      couplings: [
        {
          type: "sum",
          id: "bothArms",
          terms: [
            { coordinate: { of: "rightArm" }, factor: 1 },
            { coordinate: { of: "leftArm" }, factor: -1 },
          ],
          range: { least: 0, most: 0 },
        },
      ],
    },
  });
}
