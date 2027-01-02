import { BAG_REFERENCE } from "./BAG_REFERENCE";
import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { AutoMovieArchetypeBag } from "../../../../templates/props/AutoMovieArchetypeBag";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAG_BUILDS } from "../container-geometry/BAG_BUILDS";
import { BAG_FORMS } from "../container-geometry/BAG_FORMS";
import { BAG_HANDLE } from "../container-geometry/BAG_HANDLE";
import { BAG_MODELS } from "../container-geometry/BAG_MODELS";
import { BAG_PULLS } from "../container-geometry/BAG_PULLS";
import { BAG_BANDS } from "../handheld-accessories/BAG_BANDS";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { joinObjects } from "../object-parts/joinObjects";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import type { IBagPartBuild } from "./IBagPartBuild";
import { bagShell } from "./bagShell";
import { bagStraps } from "./bagStraps";
import { bagWebbing } from "./bagWebbing";
import { bagWheels } from "./bagWheels";
import { bagZip } from "./bagZip";

type Measure = IObjectPart.Measure;
type Fragment = Pick<IObjectPart, "pieces" | "moves" | "sites">;

/** A bag from the parts of its kind: a hollow shell, its handles and what its author adds. */
export function declareBagPart(
  params: AutoMovieArchetypeBag.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeBag.REFERENCE = BAG_REFERENCE;
  const kind: AutoMovieArchetypeBag.Kind = params.kind ?? "suitcase";
  const form: AutoMovieArchetypeBag.IForm = params.form ?? BAG_FORMS[kind];
  const isSpecimen: boolean = params.sizes === "specimen" || params.form !== undefined;
  const matter: IObjectPart.Matter = params.matter ?? MATTERS[kind];
  const buildBase = params.form !== undefined && params.kind === undefined
    ? BAG_BUILDS.tote
    : BAG_BUILDS[kind];
  const build: AutoMovieArchetypeBag.IBuild = { ...buildBase, ...params.build };
  const { size, kg } = ownSizes(
    referenceOf(kind, isSpecimen ? undefined : params.model, isSpecimen, reference),
    params,
    [
      params.form,
      params.sizes === "specimen" ? "specimen" : undefined,
      params.build,
      params.model === "lufthansa" ? undefined : params.model,
      params.matter,
      params.handleLength,
      params.handleClearance,
      params.handleDrop,
      params.strapDrop,
      params.lid,
      params.hoist,
      params.wheels,
      params.wear,
      params.zip,
    ],
  );
  const bag: IBagPartBuild = {
    size,
    build,
    matter,
    sheet: params.sheet,
    cord: params.cord,
    bar: scaled<string>(0.5, size.handleDiameter),
  };
  const handles = HANDLES[kind];
  const drop: Measure | undefined = params.handleDrop ?? reference[kind].handleDrop;
  const clearance: Measure =
    form.handle === "drop" && drop !== undefined
      ? difference<string>(drop, size.handleDiameter)
      : (params.handleClearance ?? handles.clearance);
  const length: Measure =
    params.handleLength ??
    handles.length ??
    scaled<string>(bag.build.loops.handle, size.width);
  // The handle of an open bag stands on its front wall and the shoulder strap on its back one.
  const edge: Measure =
    form.opening === "open"
      ? scaled<string>(0.5, difference<string>(size.depth, bag.build.wall))
      : 0;
  const strapDrop: Measure | undefined = params.strapDrop ?? reference[kind].strapDrop;
  const joined = joinObjects(
      bagShell(form, bag, params.lid),
      // A supplied top lid brings its own handle.
      ...(form.opening === "top" && params.lid !== undefined
        ? []
        : [
            carry("handle", bag, {
              site: "grip",
              foot: "HandleFoot",
              z: edge,
              length,
              clearance,
              ...(form.opening === "top" ? { on: "lid" } : {}),
            }),
          ]),
      ...(form.shoulderStrap && strapDrop !== undefined
        ? [
            carry("strap", bag, {
              site: "strapGrip",
              foot: "StrapFoot",
              z: scaled<string>(-1, edge),
              length: scaled<string>(bag.build.loops.strap, size.width),
              clearance: difference<string>(strapDrop, size.handleDiameter),
            }),
          ]
        : []),
      ...(form.backStraps ? [bagStraps(bag, params.wear?.strapClearance)] : []),
      ...(form.telescope
        ? [
            telescope(
              bag,
              params.pullHeight ??
                BAG_PULLS.suitcase[params.pull ?? "pull100"].pullHeight,
            ),
          ]
        : []),
      ...(params.hoist === true ? [hoist(bag, length, clearance)] : []),
      ...(params.wheels !== undefined ? [bagWheels(bag, params.wheels)] : []),
      ...(params.zip !== undefined ? [bagZip(form.opening, bag, params.zip)] : []),
    );
  const dressedPieces = dressPieces(joined.pieces, BAG_DRESS);
  const paintedPieces: Record<string, IObjectPart.IPiece> =
    params.colors === undefined
      ? dressedPieces
      : Object.fromEntries(
          Object.entries(dressedPieces).map(([name, piece]) => {
            const swatch = colorForPiece(name, params.colors!);
            return [name, swatch === undefined ? piece : { ...piece, color: swatch }];
          }),
        );
  const totalKg: Measure | undefined =
    kg !== undefined && params.load !== undefined
      ? sum<string>(kg, params.load)
      : kg;
  const assembly: IAutoMoviePartAssembly = {
    ...declareObjectPart({
      kg: totalKg,
      ...joined,
      pieces: paintedPieces,
    }),
    acoustic: form.acoustic,
  };
  const draw = buildBagDraw(params, form, size, build.wall, kg, isSpecimen);
  return draw === undefined ? assembly : { ...assembly, draw };
}

function colorForPiece(
  name: string,
  colors: Readonly<Partial<Record<AutoMovieArchetypeBag.Colored, string>>>,
): string | undefined {
  if (/^(?:pullBar|zipTrack|.*Wheel)$/.test(name)) return colors.trim;
  if (/^(?:pull(?:Left|Right)Post|zipPull)$/.test(name)) return colors.metal;
  if (/Fork/.test(name)) return colors.forks;
  if (/pocket/i.test(name)) return colors.pocket;
  if (/^(?:handle|strap|side)/.test(name)) return colors.webbing;
  return colors.cover;
}

type BagDrawDim = "depth" | "wall" | "mass" | "load" | "grossLimit" | "pullHeight" | "handleDrop";

function buildBagDraw(
  params: AutoMovieArchetypeBag.IPartParams,
  form: AutoMovieArchetypeBag.IForm,
  size: Readonly<Record<"width" | "height" | "depth" | "handleDiameter" | "mass", Measure>>,
  wall: number,
  kg: number | undefined,
  isSpecimen: boolean,
): ReturnType<typeof AutoMovieArchetypeDraw.draw<BagDrawDim>> | undefined {
  const fixed: Partial<Record<BagDrawDim, number>> = {};
  const limits: Partial<Record<BagDrawDim, IAutoMovieModelLimit<BagDrawDim>>> = {};
  const constraints: IAutoMovieModelConstraint<BagDrawDim>[] = [];

  if (!form.telescope && params.pullHeight !== undefined) {
    if (typeof params.pullHeight === "number") fixed.pullHeight = params.pullHeight;
    limits.pullHeight = {
      unit: "m",
      minimum: null,
      maximum: -1,
      source: "Not part of this bag form.",
    };
  }
  if (form.handle !== "drop" && params.handleDrop !== undefined) {
    if (typeof params.handleDrop === "number") fixed.handleDrop = params.handleDrop;
    limits.handleDrop = {
      unit: "m",
      minimum: null,
      maximum: -1,
      source: "Not part of this bag form.",
    };
  }
  if (isSpecimen || params.depth !== undefined) {
    if (typeof size.depth === "number") fixed.depth = size.depth;
    fixed.wall = wall;
    constraints.push(
      AutoMovieArchetypeDraw.constraint<BagDrawDim>({
        terms: { depth: 1, wall: -2 },
        minimum: 0,
        reason: "The bag's walls fit before its seam.",
      }),
    );
  }
  if (params.grossLimit !== undefined) {
    const emptyMass = kg ?? 0;
    fixed.mass = emptyMass;
    if (typeof params.load === "number") fixed.load = params.load;
    if (typeof params.grossLimit === "number") fixed.grossLimit = params.grossLimit;
    constraints.push(
      AutoMovieArchetypeDraw.constraint<BagDrawDim>({
        terms: { grossLimit: 1, mass: -1, load: -1 },
        minimum: 0,
        reason: "The packed bag stays within its gross limit.",
      }),
    );
  }
  if (Object.keys(limits).length === 0 && constraints.length === 0) return undefined;
  return AutoMovieArchetypeDraw.draw<BagDrawDim>({
    family: "bag",
    units: {
      depth: "m",
      wall: "m",
      mass: "kg",
      load: "kg",
      grossLimit: "kg",
      pullHeight: "m",
      handleDrop: "m",
    },
    fixed,
    ...(Object.keys(limits).length > 0 ? { limits } : {}),
    ...(constraints.length > 0 ? { constraints } : {}),
  });
}

const BAG_DRESS: readonly IDetailForm.Row[] = [
  [/^pullBar$/, APPARATUS_DRESSES.grip],
  [/^pull(?:Left|Right)Post$/, ROUND_DRESSES.telescope],
  [/Bar$/, ROUND_DRESSES.contouredGrip],
  [/Post[AB]$/, ROUND_DRESSES.bar],
  [/Wheel/, PROP_DRESSES.wheel],
  [/^(?:floor|front|back|left|right|lid|top)$/, FIXTURE_DRESSES.housing],
];

/** A loop over the top with the places of its hold and its two feet. */
function carry(
  name: "handle" | "strap",
  { size, bar, cord }: IBagPartBuild,
  loop: {
    readonly site: string;
    readonly foot: string;
    readonly z: Measure;

    /** From the axis of one foot to that of the other. */
    readonly length: Measure;
    readonly clearance: Measure;
    readonly on?: string;
  },
): Fragment {
  const on: Pick<IObjectPart.IPlaced, "on"> =
    loop.on !== undefined ? { on: loop.on } : {};
  const stand: Measure = sum<string>(loop.clearance, bar);
  const foot = (at: IObjectPart.Point): IObjectPart.ISite => ({
    ...on,
    at,
    surface: { type: "round", radius: bar },
    matter: "fabric",
  });
  const left: Measure = scaled<string>(0.5, loop.length);
  const right: Measure = scaled<string>(-0.5, loop.length);
  const start: IObjectPart.Point = [left, size.height, loop.z];
  const end: IObjectPart.Point = [right, size.height, loop.z];
  const feet = { [`left${loop.foot}`]: foot(start), [`right${loop.foot}`]: foot(end) };
  if (cord !== undefined) {
    const top: Measure = sum<string>(size.height, stand);
    const grip = bodyGrip([0, top, loop.z], "x+y", difference<string>(loop.length, size.handleDiameter),
      bar, { ...on, matter: "fabric" });
    return {
      pieces: {
        [name]: bagWebbing(cord, bar, [start, [left, top, loop.z], [right, top, loop.z], end], loop.site, grip),
      },
      sites: feet,
    };
  }
  const { pieces, site } = barHandle(name, {
    ...on,
    lay: "x+y",
    at: [0, size.height, loop.z],
    length: sum<string>(loop.length, size.handleDiameter),
    radius: bar,
    stand,
    matter: "fabric",
  });
  return { pieces, sites: { [loop.site]: site, ...feet } };
}

/** A second handle on the left side, by which and the top one two hands lift the bag. */
function hoist(
  { size, bar, cord }: IBagPartBuild,
  length: Measure,
  clearance: Measure,
): Fragment {
  const x: Measure = scaled<string>(0.5, size.width);
  const middle: Measure = scaled<string>(0.5, size.height);
  const stand: Measure = sum<string>(clearance, bar);
  if (cord !== undefined) {
    const out: Measure = sum<string>(x, stand);
    const half: Measure = scaled<string>(0.5, length);
    const low: Measure = difference<string>(middle, half);
    const high: Measure = sum<string>(middle, half);
    const grip = bodyGrip([out, middle, 0], "y+x", difference<string>(length, size.handleDiameter),
      bar, { matter: "fabric" });
    return {
      pieces: {
        side: bagWebbing(cord, bar, [[x, low, 0], [out, low, 0], [out, high, 0], [x, high, 0]], "supportGrip", grip),
      },
    };
  }
  const { pieces, site } = barHandle("side", {
    lay: "y+x",
    at: [x, middle, 0],
    length: sum<string>(length, size.handleDiameter),
    radius: bar,
    stand,
    matter: "fabric",
  });
  return { pieces, sites: { supportGrip: site } };
}

/** A bar on two posts that slide up out of the back until the bar is at its pull height. */
function telescope(
  { size, build: { pull }, bar }: IBagPartBuild,
  pullHeight: Measure,
): Fragment {
  const top: Measure = sum<string>(size.height, pull.rise);
  const travel: Measure = difference<string>(pullHeight, top);
  const z: Measure = sum<string>(scaled<string>(-0.5, size.depth), pull.inset);
  const length: Measure = scaled<string>(pull.reach, size.width);
  const post = (sign: 1 | -1): IObjectPart.IPiece =>
    rodPiece(pull.post, travel, {
      matter: "aluminium",
      on: "telescope",
      at: [
        scaled<string>(sign, difference<string>(scaled<string>(0.5, length), bar)),
        difference<string>(top, scaled<string>(0.5, travel)),
        z,
      ],
    });
  return {
    pieces: {
      pullBar: rodPiece(bar, length, {
        matter: "plastic",
        on: "telescope",
        at: [0, top, z],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      pullLeftPost: post(1),
      pullRightPost: post(-1),
    },
    moves: {
      telescope: { type: "slide", at: [0, top, z], range: [0, travel] },
    },
    sites: {
      pullGrip: {
        on: "telescope",
        at: [0, top, z],
        surface: {
          type: "span",
          length: difference<string>(length, scaled<string>(4, bar)),
          radius: bar,
        },
        matter: "plastic",
      },
    },
  };
}

/** The published or reference sizes of a kind, metres and kilograms. */
function referenceOf(
  kind: AutoMovieArchetypeBag.Kind,
  model: AutoMovieArchetypeBag.Model | undefined,
  isSpecimen: boolean,
  reference: typeof AutoMovieArchetypeBag.REFERENCE,
): Readonly<Record<"width" | "height" | "depth" | "handleDiameter" | "mass", number>> {
  const own = reference[kind];
  const cited =
    !isSpecimen && kind === "suitcase"
      ? BAG_MODELS.suitcase[model ?? "lufthansa"]
      : undefined;
  const read = (key: "width" | "height" | "depth"): number =>
    cited?.[key] ?? own[key] ?? BAG_BANDS[kind][key]?.value ?? BAG_MODELS.suitcase.lufthansa[key];
  return {
    width: read("width"),
    height: read("height"),
    depth: read("depth"),
    handleDiameter: own.handleDiameter!,
    mass: own.mass!,
  };
}

/** The common matter of each kind's walls. */
const MATTERS: Readonly<Record<AutoMovieArchetypeBag.Kind, IObjectPart.Matter>> = {
  tote: "fabric",
  backpack: "fabric",
  suitcase: "plastic",
  briefcase: "leather",
  // At its published size and mass its walls weigh as a plastic and not as sheet steel.
  toolbox: "plastic",
  handbag: "leather",
  duffel: "fabric",
};

/**
 * The carrying handle of each kind, metres. A backpack's is a short webbing loop, an estimate.
 * A tote's takes its share of the width.
 */
const HANDLES: Readonly<
  Record<
    AutoMovieArchetypeBag.Kind,
    { readonly length?: number; readonly clearance: number }
  >
> = {
  tote: { clearance: BAG_HANDLE.clearance },
  backpack: { length: 0.08, clearance: 0.03 },
  suitcase: BAG_HANDLE,
  briefcase: BAG_HANDLE,
  toolbox: BAG_HANDLE,
  duffel: BAG_HANDLE,
  handbag: BAG_HANDLE,
};
