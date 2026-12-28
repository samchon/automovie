import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { composedTurn } from "../object-parts/composedTurn";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { product } from "../object-parts/product";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { tilted } from "../object-parts/tilted";
import { tubeVolume } from "../object-parts/tubeVolume";

type Measure = IObjectPart.Measure;
type Sizes = Readonly<Record<Exclude<AutoMovieArchetypeTableware.Dimension, "mass">, Measure>>;

/** Estimated sizes that nobody states: a foot of its rim, and how much of an edge fingers take. */
const SHARES = { foot: 0.6, footInset: 0.3, held: 0.2 } as const;

/** A flat piece with its foot on the origin: a floor and a wall that flares to the rim. */
export function declareTablewarePart(
  params: AutoMovieArchetypeTableware.IPartParams,
  models: typeof AutoMovieArchetypeTableware.MODELS,
  reference: typeof AutoMovieArchetypeTableware.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeTableware.Kind = params.kind ?? "plate";
  const matter: IObjectPart.Matter = params.matter ?? "ceramic";
  const rows: Readonly<Record<string, AutoMovieArchetypeTableware.Figures>> = models[kind] ?? {};
  const { size, kg } = ownSizes(
    { ...reference[kind], ...rows[params.model ?? MODELS[kind]] } as Readonly<
      Record<AutoMovieArchetypeTableware.Dimension, number>
    >,
    params,
    [params.matter, params.foot, params.footLength, params.footWidth],
  );
  const inset: Measure = scaled<string>(SHARES.footInset, size.width);
  // What an outline lacks has no size here and is not read below.
  const sizes: Sizes = {
    ...size,
    foot: params.foot ?? scaled<string>(SHARES.foot, size.diameter),
    footLength: params.footLength ?? difference<string>(size.length, inset),
    footWidth: params.footWidth ?? difference<string>(size.width, inset),
  };
  const form = kind === "platter" ? rectangularOf(sizes, matter) : roundOf(sizes, matter);
  const rim: Measure = difference<string>(size.height, scaled<string>(0.5, size.thickness));
  const edge = (side: 1 | -1): IObjectPart.ISite => ({
    at: [
      scaled<string>(side, difference<string>(form.reach, scaled<string>(0.5, size.thickness))),
      rim,
      0,
    ],
    turn: side > 0 ? OBJECT_TURNS.X_TO_POS_Z : X_TO_NEG_Z,
    surface: {
      type: "span",
      length: scaled<string>(SHARES.held, form.reach),
      radius: scaled<string>(0.5, size.thickness),
    },
    matter,
  });
  return declareObjectPart({
    kg,
    pieces: painted(form.pieces, params.color),
    sites: {
      top: { at: [0, size.thickness, 0], surface: form.floor, matter },
      underside: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: form.foot, matter },
      leftEdge: edge(1),
      rightEdge: edge(-1),
    },
  });
}

/** The recorded piece of each kind that its author does not choose. */
const MODELS: Readonly<Record<AutoMovieArchetypeTableware.Kind, string>> = {
  plate: "dinnerPlate",
  platter: "serving27",
  saucer: "",
};

/** The edge of the right side, seen from outside like that of the left one. */
const X_TO_NEG_Z: IObjectPart.Turn = [0, Math.SQRT1_2, 0, Math.SQRT1_2];

/** The pieces of a flat dish, its floor and foot as surfaces and half of its rim along `X`. */
interface IForm {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly floor: IObjectPart.ISite["surface"];
  readonly foot: IObjectPart.ISite["surface"];
  readonly reach: Measure;
}

/** A turned dish. Its wall leans like the floor's edge, so that another one stands in it. */
function roundOf(sizes: Sizes, matter: IObjectPart.Matter): IForm {
  const { height, thickness } = sizes;
  const foot: Measure = scaled<string>(0.5, sizes.foot);
  const rim: Measure = scaled<string>(0.5, sizes.diameter);
  const lean: Measure = {
    operator: "/",
    left: product<string>(difference<string>(rim, foot), thickness),
    right: height,
  };
  // The wall seen from above; a steep one is still as thick as the floor.
  const wall: Measure = { operator: "max", left: lean, right: thickness };
  const floor: Measure = sum<string>(difference<string>(foot, wall), lean);
  const middle: Measure = scaled<string>(0.5, sum<string>(foot, rim));
  return {
    reach: rim,
    floor: { type: "round", radius: floor },
    foot: { type: "round", radius: foot },
    pieces: {
      body: {
        matter,
        shape: {
          type: "ring",
          profile: [
            { x: 0, y: 0 },
            { x: foot, y: 0 },
            { x: rim, y: height },
            { x: difference<string>(rim, wall), y: height },
            { x: floor, y: thickness },
            { x: 0, y: thickness },
          ],
        },
        volume: sum<string>(
          tubeVolume(foot, 0, thickness),
          tubeVolume(
            middle,
            difference<string>(middle, wall),
            difference<string>(height, thickness),
          ),
        ),
        drawing: turnedWall<string>({ foot, rim, wall, height }),
      },
    },
  };
}

/** A pressed dish with cut corners: a floor and eight leaning boards. */
function rectangularOf(sizes: Sizes, matter: IObjectPart.Matter): IForm {
  const { length, width, height, thickness, corner, footLength, footWidth } = sizes;
  const x: Measure = scaled<string>(0.5, length);
  const z: Measure = scaled<string>(0.5, width);
  const outX: Measure = scaled<string>(0.5, difference<string>(length, footLength));
  const outZ: Measure = scaled<string>(0.5, difference<string>(width, footWidth));
  const twice: Measure = scaled<string>(2, corner);
  const cut: Measure = scaled<string>(Math.SQRT2, corner);
  const inner: Measure = scaled<string>(0.5, corner);
  const pieces: Record<string, IObjectPart.IPiece> = {
    floor: {
      ...boxPiece([footLength, thickness, footWidth], {
        matter,
        at: [0, scaled<string>(0.5, thickness), 0],
      }),
      drawing: cutPlate(footLength, thickness, footWidth, corner),
    },
  };
  for (const [index, side] of ["front", "left", "back", "right"].entries()) {
    const along: boolean = index % 2 === 0;
    pieces[side] = leaningWall({
      bearing: 90 * index,
      rim: along ? [0, z] : [x, 0],
      top: difference<string>(along ? length : width, twice),
      foot: difference<string>(along ? footLength : footWidth, twice),
      run: along ? outZ : outX,
      height,
      thickness,
      matter,
    });
    pieces[`${side}Corner`] = leaningWall({
      bearing: 90 * index + 45,
      rim: [difference<string>(x, inner), difference<string>(z, inner)],
      top: cut,
      foot: cut,
      run: scaled<string>(Math.SQRT1_2, sum<string>(outX, outZ)),
      height,
      thickness,
      matter,
    });
  }
  return {
    reach: x,
    floor: {
      type: "rectangle",
      width: difference<string>(footLength, scaled<string>(2, thickness)),
      depth: difference<string>(footWidth, scaled<string>(2, thickness)),
    },
    foot: { type: "rectangle", width: footLength, depth: footWidth },
    pieces,
  };
}

/** A board that leans out over its foot, its outer upper edge on the rim. */
function leaningWall(wall: {
  /** Where it looks, degrees from `+Z` toward `+X`. */
  readonly bearing: number;

  /** How far the middle of its rim lies from the axis along `X` and `Z`. */
  readonly rim: readonly [Measure, Measure];
  readonly top: Measure;
  readonly foot: Measure;

  /** How far it leans out over its height. */
  readonly run: Measure;
  readonly height: Measure;
  readonly thickness: Measure;
  readonly matter: IObjectPart.Matter;
}): IObjectPart.IPiece {
  const { bearing, rim, top, foot, run, height, thickness, matter } = wall;
  const norm: number = ((bearing % 360) + 360) % 360;
  const signX: number = norm % 180 === 0 ? 0 : norm < 180 ? 1 : -1;
  const signZ: number = (norm + 90) % 180 === 0 ? 0 : norm < 90 || norm > 270 ? 1 : -1;
  const signs: readonly [number, number] = [signX, signZ];
  const outward: readonly [Measure, Measure] = [
    signX === 0 ? 0 : MEASURE.sine(norm),
    signZ === 0 ? 0 : MEASURE.cosine(norm),
  ];
  const lean: Measure = { function: "atan", of: { operator: "/", left: run, right: height } };
  const sine: Measure = { function: "sin", of: lean };
  const cosine: Measure = { function: "cos", of: lean };
  // Its inner upper edge ends at the height of the rim, its outer lower one on the table.
  const rise: Measure = difference<string>(height, product<string>(thickness, sine));
  const slant: Measure = { operator: "/", left: rise, right: cosine };
  const back: Measure = scaled<string>(
    0.5,
    sum<string>(product<string>(slant, sine), product<string>(thickness, cosine)),
  );
  const place = (axis: 0 | 1): Measure =>
    signs[axis] === 0
      ? 0
      : difference<string>(
          scaled<string>(signs[axis], rim[axis]),
          MEASURE.times(outward[axis], back),
        );
  const mean: Measure = scaled<string>(0.5, sum<string>(top, foot));
  return {
    ...boxPiece([mean, slant, thickness], {
      matter,
      at: [place(0), scaled<string>(0.5, height), place(1)],
      turn: composedTurn(tilted("y", bearing), tilted("x", lean)),
    }),
    drawing: taperedDrawing([
      { y: scaled<string>(-0.5, slant), width: foot, depth: thickness },
      { y: scaled<string>(0.5, slant), width: top, depth: thickness },
    ]),
  };
}

/** A level plate with its four corners cut off, about its own middle. */
function cutPlate(
  width: Measure,
  height: Measure,
  depth: Measure,
  cut: Measure,
): IObjectPart.IPiece["drawing"] {
  const x: Measure = scaled<string>(0.5, width);
  const z: Measure = scaled<string>(0.5, depth);
  const corner = (
    right: 1 | -1,
    front: 1 | -1,
    cutX: boolean,
  ): Sketch.ISection["outline"][number] => ({
    point: [
      scaled<string>(right, cutX ? difference<string>(x, cut) : x),
      scaled<string>(front, cutX ? z : difference<string>(z, cut)),
    ],
    corner: true,
  });
  const section = (y: Measure): Sketch.ISection =>
    Sketch.section<string>(y, [
      corner(1, -1, false),
      corner(1, 1, false),
      corner(1, 1, true),
      corner(-1, 1, true),
      corner(-1, 1, false),
      corner(-1, -1, false),
      corner(-1, -1, true),
      corner(1, -1, true),
    ]);
  return Sketch.loft<string>([
    section(scaled<string>(-0.5, height)),
    section(scaled<string>(0.5, height)),
  ]);
}
