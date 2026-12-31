import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { painted } from "../object-parts/painted";
import { product } from "../object-parts/product";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { catalogueAssembly } from "../part-templates/mechanism/catalogueAssembly";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { turnedFrame } from "../part-templates/turnedFrame";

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
  if (kind === "saucer") return dishOf(params, kind, reference[kind]);
  const rows: Readonly<Record<string, AutoMovieArchetypeTableware.Figures>> = models[kind] ?? {};
  return catalogueAssembly(kind, params.model ?? MODELS[kind], rows, (name) =>
    dishOf(params, kind, { ...reference[kind], ...rows[name] }));
}

function dishOf(
  params: AutoMovieArchetypeTableware.IPartParams,
  kind: AutoMovieArchetypeTableware.Kind,
  figures: AutoMovieArchetypeTableware.Figures,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = params.matter ?? "ceramic";
  const { size, kg } = ownSizes(
    figures as Readonly<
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
    ...turnedFrame("y", scaled<string>(-90, side)),
    surface: {
      type: "span",
      length: scaled<string>(SHARES.held, form.reach),
      radius: scaled<string>(0.5, size.thickness),
    },
    matter,
  });
  const dish = declareObjectPart({
    kg,
    pieces: painted(form.pieces, params.color),
    sites: {
      top: { at: [0, size.thickness, 0], surface: form.floor, matter },
      underside: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: form.foot, matter },
      leftEdge: edge(1),
      rightEdge: edge(-1),
    },
  });
  return form.sizing ? passedOn(dish, form.sizing) : dish;
}

/** The recorded piece of each kind that its author does not choose. */
const MODELS: Readonly<Record<AutoMovieArchetypeTableware.Kind, string>> = {
  plate: "dinnerPlate",
  platter: "serving27",
  saucer: "",
};

/** The pieces of a flat dish, its floor and foot as surfaces and half of its rim along `X`. */
interface IForm {
  readonly sizing?: IObjectPart.IPiece["sizing"];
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
  const cut: Measure = { dimension: "cutLength" };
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
  for (const [side, bearing, cornerBearing, xSign, zSign] of [
    ["front", 0, 45, 1, 1],
    ["left", 90, 135, 1, -1],
    ["back", 180, 225, -1, -1],
    ["right", 270, 315, -1, 1],
  ] as const) {
    const along = side === "front" || side === "back";
    pieces[side] = leaningWall({
      bearing,
      rim: along ? [0, scaled<string>(zSign, z)] : [scaled<string>(xSign, x), 0],
      top: difference<string>(along ? length : width, twice),
      foot: difference<string>(along ? footLength : footWidth, twice),
      axis: along ? "front" : "side",
      height,
      thickness,
      matter,
    });
    pieces[`${side}Corner`] = leaningWall({
      bearing: cornerBearing,
      rim: [scaled<string>(xSign, difference<string>(x, inner)), scaled<string>(zSign, difference<string>(z, inner))],
      top: cut,
      foot: cut,
      axis: "corner",
      height,
      thickness,
      matter,
    });
  }
  const sizing: NonNullable<IForm["sizing"]> = {
    bindings: {
      sideRun: outX,
      frontRun: outZ,
      bothRuns: sum<string>(outX, outZ),
      boardHeight: height,
      boardThickness: thickness,
      cutInset: corner,
      diagonal: 45,
    },
    draw: {
      family: "platter",
      units: {
        boardHeight: "m", boardThickness: "m", bothRuns: "m",
        cutInset: "m", cutLength: "m", diagonal: "degrees",
        sideRun: "m", frontRun: "m", cornerRun: "m",
        sideLean: "degrees", frontLean: "degrees", cornerLean: "degrees",
        sideDrop: "m", frontDrop: "m", cornerDrop: "m",
        sideDiagonal: "m", frontDiagonal: "m", cornerDiagonal: "m",
      },
      laws: {
        cutLength: { type: "distance", offsets: ["cutInset", "cutInset"] },
        cornerRun: { type: "projection", length: "bothRuns", angle: "diagonal", axis: "along" },
        ...wallLaws("side"),
        ...wallLaws("front"),
        ...wallLaws("corner"),
      },
    },
  };
  return {
    sizing,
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

type Axis = "side" | "front" | "corner";

/** Drop from the inner to the outer upper edge of a board with this flare. */
function wallLaws(axis: Axis) {
  return {
    [`${axis}Lean`]: { type: "inclination", rise: `${axis}Run`, run: "boardHeight" },
    [`${axis}Drop`]: {
      type: "projection", length: "boardThickness", angle: `${axis}Lean`, axis: "across",
    },
    [`${axis}Diagonal`]: { type: "distance", offsets: [`${axis}Run`, "boardHeight"] },
  } as const;
}

/** A board that leans out over its foot, its outer upper edge on the rim. */
function leaningWall(wall: {
  /** Where it looks, degrees from `+Z` toward `+X`. */
  readonly bearing: number;

  /** How far the middle of its rim lies from the axis along `X` and `Z`. */
  readonly rim: readonly [Measure, Measure];
  readonly top: Measure;
  readonly foot: Measure;

  /** Which pair of walls gives its flare. */
  readonly axis: Axis;
  readonly height: Measure;
  readonly thickness: Measure;
  readonly matter: IObjectPart.Matter;
}): IObjectPart.IPiece {
  const { bearing, rim, top, foot, axis, height, thickness, matter } = wall;
  const lean: Measure = { dimension: `${axis}Lean` };
  const drop: Measure = { dimension: `${axis}Drop` };
  // The outer edge of the board spans only the rise below the rim's upper inner edge.
  const rise: Measure = difference<string>(height, drop);
  const slant: Measure = product<string>(
    { dimension: `${axis}Diagonal` },
    { operator: "/", left: rise, right: { dimension: "boardHeight" } },
  );
  const mean: Measure = scaled<string>(0.5, sum<string>(top, foot));
  return {
    ...boxPiece([mean, slant, thickness], {
      matter,
      at: [rim[0], rise, rim[1]],
      mount: [0, scaled<string>(0.5, slant), scaled<string>(0.5, thickness)],
      turns: [{ axis: "y", degrees: bearing }, { axis: "x", degrees: lean }],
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
  ): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
    point: [
      scaled<string>(right, cutX ? difference<string>(x, cut) : x),
      scaled<string>(front, cutX ? z : difference<string>(z, cut)),
    ],
    corner: true,
  });
  const section = (y: Measure): AutoMovieArchetypeSketch.ISection =>
    AutoMovieArchetypeSketch.section<string>(y, [
      corner(1, -1, false),
      corner(1, 1, false),
      corner(1, 1, true),
      corner(-1, 1, true),
      corner(-1, 1, false),
      corner(-1, -1, false),
      corner(-1, -1, true),
      corner(1, -1, true),
    ]);
  return AutoMovieArchetypeSketch.loft<string>([
    section(scaled<string>(-0.5, height)),
    section(scaled<string>(0.5, height)),
  ]);
}
