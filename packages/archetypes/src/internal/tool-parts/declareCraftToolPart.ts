import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCraftTool } from "../../models/props/tool/AutoMovieArchetypeCraftTool";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CRAFT_TOOL_FORMS } from "../hand-tool-geometry/CRAFT_TOOL_FORMS";
import { CRAFT_TOOL_KNOBS } from "../hand-tool-geometry/CRAFT_TOOL_KNOBS";
import { CRAFT_TOOL_SIZES } from "../hand-tool-geometry/CRAFT_TOOL_SIZES";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Sizes = Readonly<Record<Exclude<AutoMovieArchetypeCraftTool.Dimension, "mass">, Measure>>;

/** Lies along the tool, its own `+Y` toward the tip. */
const ALONG: IObjectPart.Turn = OBJECT_TURNS.Y_TO_POS_Z;

/** Shares of the sizes that no author states, all estimates. */
const SHARES = { belly: 1.15, bellyHeight: 0.35, flat: 1.4, eyeWidth: 1, chamfer: 0.25 } as const;

/** Estimated density of a tuft whose nylon hairs fill half of its room, kilograms per cubic metre. */
const HAIRS: number = 575;

/** How far the two ends of a knob stand out on the way from the shaft to its full width. */
const KNOB_ENDS: number = 0.5;

/** The wood of slender tools and the cork of a baton's bulb. */
const WOOD: Pick<IObjectPart.IPiece, "matter" | "kgPerM3"> = {
  matter: "wood",
  kgPerM3: MATERIAL_DENSITIES.birch,
};
const CORK: Pick<IObjectPart.IPiece, "matter" | "kgPerM3"> = {
  matter: "wood",
  kgPerM3: MATERIAL_DENSITIES.cork,
};

/** A slender tool along `+Z` from its butt at the origin to its working tip. */
export function declareCraftToolPart(
  params: AutoMovieArchetypeCraftTool.IPartParams,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeCraftTool.Kind = params.kind ?? "paintbrush";
  const form = params.form ?? CRAFT_TOOL_FORMS[kind];
  const bulb = params.form !== undefined || params.knob === undefined ? undefined : CRAFT_TOOL_KNOBS[kind];
  const butt = bulb ?? form.butt;
  const reference = CRAFT_TOOL_SIZES[kind];
  const { size, kg } = ownSizes(
    { ...reference },
    params,
    [
      bulb,
      params.form,
      params.belly,
      params.bellyHeight,
      params.flat,
      params.eyeWidth,
      params.knobChamfer,
      params.handle,
    ],
  );
  // A different end or butt can need a dimension the named tool has never had.
  // Leave missing measurements for the enclosing draw to bind or report by name.
  const required = (name: keyof Sizes): Measure => params[name] ?? size[name] ?? { dimension: name };
  const length = required("length");
  const radius = required("radius");
  const grip = required("grip");
  const tipLength = required("tipLength");
  const knobLength = params.knobLength ?? reference.knobLength ?? grip;
  const sizes: Sizes = {
    length, radius, grip, tipLength, knobLength,
    tipRadius: required("tipRadius"),
    ferrule: required("ferrule"),
    eye: required("eye"),
    stitch: required("stitch"),
    loop: required("loop"),
    wire: required("wire"),
    knob: required("knob"),
    knobChamfer: params.knobChamfer ?? scaled<string>(SHARES.chamfer, knobLength),
    belly: params.belly ?? scaled<string>(SHARES.belly, radius),
    bellyHeight: params.bellyHeight ?? scaled<string>(SHARES.bellyHeight, tipLength),
    flat: params.flat ?? scaled<string>(SHARES.flat, radius),
    eyeWidth: params.eyeWidth ?? scaled<string>(SHARES.eyeWidth, radius),
  };
  const matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3"> =
    form.material === "wood" ? WOOD : { matter: "steel" };
  const leans: boolean = form.end === "hairs" && params.give !== undefined;
  const head = HEADS[form.end](sizes, matter, leans ? { on: "lean" } : {}, form.density);
  const rear: Pick<IObjectPart, "pieces"> & { readonly sites?: IObjectPart["sites"]; readonly from?: Measure } =
    butt === "eye"
      ? eyeOf(sizes, matter)
      : butt === "plain"
        ? { pieces: {} }
        : { pieces: { knob: knobOf(sizes, butt.material === "cork" ? CORK : WOOD) } };
  const from: Measure = rear.from ?? 0;
  const handle = fitHandle(
    params.handle,
    { at: [0, 0, head.foot], turn: OBJECT_TURNS.Y_TO_NEG_Z },
    {
      pieces: {
        shaft: rodPiece(radius, difference<string>(head.foot, from), {
          ...matter,
          at: [0, 0, scaled<string>(0.5, sum<string>(head.foot, from))],
          turn: ALONG,
        }),
        ...rear.pieces,
      },
      sites: {
        grip: bodyGrip(
          [0, 0, scaled<string>(0.5, grip)],
          "z-y",
          grip,
          typeof butt !== "string" && butt.held ? sizes.knob : radius,
          { matter: matter.matter },
        ),
        ...rear.sites,
      },
    },
  );
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      { ...head.pieces, ...handle.pieces },
      [
        [/^shaft$/, ROUND_DRESSES.bar],
        [/^ferrule$/, ROUND_DRESSES.easedRing],
        [/^knob$/, ROUND_DRESSES.contouredGrip],
        [/^eye/, JOINERY_DRESSES.board],
      ],
    ),
    components: handle.components,
    moves:
      leans && params.give !== undefined
        ? {
            lean: {
              type: "hinge",
              // The hairs give way at their root, before the ferrule.
              at: [0, 0, difference<string>(length, sizes.tipLength)],
              turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
              range: leanOf(params.give, sizes.tipLength),
            },
          }
        : {},
    sites: {
      tip: head.tip,
      ...(form.stitch === true
        ? {
            stitch: {
              at: [0, radius, difference<string>(length, sizes.stitch)],
              surface: {
                type: "rectangle",
                width: scaled<string>(2, radius),
                // As far behind its middle as the point begins before it.
                depth: scaled<string>(2, difference<string>(sizes.stitch, sizes.tipLength)),
              },
              matter: matter.matter,
            } as const,
          }
        : {}),
      ...handle.sites,
    },
  });
}

/** What works at the end of a tool, and where the shaft ends before it. */
interface IHead extends Pick<IObjectPart, "pieces"> {
  readonly foot: Measure;
  readonly tip: IObjectPart.ISite;
}

const HEADS: Readonly<
  Record<
    AutoMovieArchetypeCraftTool.IForm["end"],
    (
      sizes: Sizes,
      matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
      carried: Pick<IObjectPart.IPlaced, "on">,
      density?: number,
    ) => IHead
  >
> = {
  point: ({ length, radius, tipLength, tipRadius }, matter) => {
    const foot: Measure = difference<string>(length, tipLength);
    return {
      foot,
      pieces: {
        point: turnedPiece(
          [
            { y: 0, radius },
            { y: tipLength, radius: tipRadius },
          ],
          { ...matter, at: [0, 0, foot], turn: ALONG },
        ),
      },
      tip: {
        at: [0, 0, length],
        surface: { type: "round", radius: tipRadius },
        matter: matter.matter,
      },
    };
  },
  hairs: (sizes, _matter, carried, density = HAIRS) => {
    const { length, radius, tipLength, tipRadius, ferrule, belly } = sizes;
    const root: Measure = difference<string>(length, tipLength);
    const foot: Measure = difference<string>(root, ferrule);
    return {
      foot,
      pieces: {
        ferrule: rodPiece(belly, ferrule, {
          matter: "steel",
          kgPerM3: MATERIAL_DENSITIES.brass,
          at: [0, 0, sum<string>(foot, scaled<string>(0.5, ferrule))],
          turn: ALONG,
        }),
        hairs: turnedPiece(
          [
            { y: 0, radius },
            { y: sizes.bellyHeight, radius: belly },
            { y: tipLength, radius: tipRadius },
          ],
          { matter: "plastic", kgPerM3: density, at: [0, 0, root], turn: ALONG, ...carried },
        ),
      },
      tip: {
        at: [0, 0, length],
        turn: ALONG,
        surface: { type: "round", radius: tipRadius },
        matter: "plastic",
        ...carried,
      },
    };
  },
  loop: ({ length, loop, wire }) => {
    const station = (up: number, out: number) => ({
      y: scaled<string>(up, wire),
      radius: sum<string>(loop, scaled<string>(out, wire)),
      bore: difference<string>(loop, scaled<string>(out, wire)),
    });
    return {
      // The shaft ends on the centre line of the wire.
      foot: difference<string>(length, sum<string>(scaled<string>(2, loop), wire)),
      pieces: {
        loop: turnedPiece(
          // Eight flat sides, as wide and as high as the wire.
          [
            station(-1, OCTAGON),
            station(-OCTAGON, 1),
            station(OCTAGON, 1),
            station(1, OCTAGON),
          ],
          { matter: "steel", at: [0, 0, difference<string>(length, sum<string>(loop, wire))] },
        ),
      },
      tip: {
        at: [0, 0, length],
        surface: { type: "round", radius: wire },
        matter: "steel",
      },
    };
  },
};

/** Half a side of an octagon, of its half width. */
const OCTAGON: number = Math.SQRT2 - 1;

/** A flattened butt with an eye for a thread, closed by a web of the shaft's radius at either end. */
function eyeOf(
  { radius, eye, eyeWidth, flat }: Sizes,
  matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
): Required<Pick<IObjectPart, "pieces" | "sites">> & { readonly from: Measure } {
  const from: Measure = sum<string>(eye, scaled<string>(2, radius));
  const middle: Measure = scaled<string>(0.5, from);
  const wall: Measure = difference<string>(radius, scaled<string>(0.5, eyeWidth));
  const side = (sign: 1 | -1): IObjectPart.IPiece =>
    boxPiece([wall, flat, from], {
      ...matter,
      at: [
        scaled<string>(0.5 * sign, sum<string>(radius, scaled<string>(0.5, eyeWidth))),
        0,
        middle,
      ],
    });
  const web = (z: Measure): IObjectPart.IPiece =>
    boxPiece([eyeWidth, flat, radius], { ...matter, at: [0, 0, z] });
  return {
    from,
    pieces: {
      eyeLeft: side(1),
      eyeRight: side(-1),
      eyeButt: web(scaled<string>(0.5, radius)),
      eyeHead: web(difference<string>(from, scaled<string>(0.5, radius))),
    },
    sites: {
      eye: {
        at: [0, 0, middle],
        surface: { type: "round", radius: scaled<string>(0.5, eyeWidth) },
      },
    },
  };
}

/** A rounded knob round the butt of the shaft. */
function knobOf(
  { radius, knob, knobLength, knobChamfer }: Sizes,
  matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
): IObjectPart.IPiece {
  const ends: Measure = scaled<string>(KNOB_ENDS, sum<string>(radius, knob));
  return turnedPiece(
    [
      { y: 0, radius: ends, bore: radius },
      { y: knobChamfer, radius: knob, bore: radius },
      { y: difference<string>(knobLength, knobChamfer), radius: knob, bore: radius },
      { y: knobLength, radius: ends, bore: radius },
    ],
    { ...matter, turn: ALONG },
  );
}

/** The turn that carries the end of the hairs `give` aside, to either side. */
function leanOf(give: Measure, tipLength: Measure): IObjectPart.IMove["range"] {
  const most: Measure = { function: "asin", of: quotient<string>(give, tipLength) };
  return [scaled<string>(-1, most), most];
}
