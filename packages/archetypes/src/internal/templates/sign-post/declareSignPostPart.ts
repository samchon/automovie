import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEllipticArc,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeSignPost } from "../../../templates/architecture/AutoMovieArchetypeSignPost";
import { SIGN_POST_CONSTANTS } from "./SIGN_POST_CONSTANTS";
const { SIGN_POST_BANDS, SIGN_POST_MODELS, SIGN_POST_REFERENCE, SIGN_POST_UNITS } = SIGN_POST_CONSTANTS;

type Dimension = AutoMovieArchetypeSignPost.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Turn = { readonly out: P; readonly along?: P };

const COLORS: Readonly<Record<AutoMovieArchetypeSignPost.Colored, string>> = {
  post: "#9aa1a8",
  sign: "#c8102e",
};
const POST_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1],
  ],
});
const SIGN_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

function spanOf(values: readonly number[]): { readonly min: M; readonly mid: M; readonly length: M } {
  const [first = 0, ...others] = values;
  const min: M = others.length === 0 ? first : AutoMovieArchetypeMeasure.least([first, others[0]!, ...others.slice(1)]);
  const max: M = others.length === 0 ? first : AutoMovieArchetypeMeasure.greatest([first, others[0]!, ...others.slice(1)]);
  return {
    min,
    mid: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([min, max])]),
    length: AutoMovieArchetypeMeasure.difference(max, min),
  };
}

/** An upright square post carrying a sign blank. */
export function declareSignPostPart(
  input: AutoMovieArchetypeSignPost.IPartParams = {},
): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const sum = AutoMovieArchetypeMeasure.sum;
  const diff = AutoMovieArchetypeMeasure.difference;
  const model: AutoMovieArchetypeSignPost.Model = input.model ?? "STOP 30 in";
  const source = input.source ?? "published";
  const published: Readonly<Partial<Record<Dimension, number>>> =
    source === "specimen"
      ? SIGN_POST_REFERENCE
      : {
          ...SIGN_POST_REFERENCE,
          ...SIGN_POST_MODELS[model].figures,
        };
  const colors = { ...COLORS, ...input.colors };
  const height: M = input.height ?? 7 * AutoMovieArchetypeUnits.FOOT;
  const head: M = input.head ?? published.head ?? 30 * AutoMovieArchetypeUnits.INCH;
  const diameter: M = input.diameter ?? 2 * AutoMovieArchetypeUnits.INCH;
  const blankThickness: M = input.blankThickness ?? published.blankThickness ?? 0.003;
  const massKg: M = input.mass ?? published.mass ?? 12;

  const outline = input.outline;
  const xs = outline?.map(({ x }) => x) ?? [-0.5, 0.5];
  const ys = outline?.map(({ y }) => y) ?? [-0.5, 0.5];
  const spanX = spanOf(xs);
  const spanY = spanOf(ys);

  const halfHead: M = mul([0.5, head]);
  const octagon: IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, string> = {
    center: { x: 0, y: 0 },
    radii: { x: halfHead, y: halfHead },
    from: 22.5,
    to: 382.5,
    segments: 8,
    touch: "face",
  };
  const blankHeight: M = mul([spanY.length, head]);
  const blankWidth: M = mul([spanX.length, head]);
  const postHeight: M = sum([height, blankHeight]);
  const signOriginY: M = diff(height, mul([spanY.min, head]));
  const halfDiam: M = mul([0.5, diameter]);
  const signCenterZ: M = sum([halfDiam, mul([0.5, blankThickness])]);
  const faceZ: M = sum([halfDiam, blankThickness]);

  const sites: Record<string, Site> = {
    face: AutoMovieArchetypeContact.of({
      frame: place([mul([spanX.mid, head]), sum([signOriginY, mul([spanY.mid, head])]), faceZ], { out: [0, 0, 1], along: [1, 0, 0] }),
      shape: { type: "pad", width: blankWidth, depth: blankHeight },
    }),
    post: AutoMovieArchetypeContact.of({
      frame: place([0, mul([0.5, height]), 0], { out: [0, 0, 1], along: [0, 1, 0] }),
      shape: { type: "ledge", length: height, thickness: diameter },
    }),
  };

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const exportedSites: Record<string, IAutoMoviePartRef> = {};
  for (const [name, site] of Object.entries(sites)) {
    framePorts[name] = { frame: site.frame, accepts: "support" };
    ports[name] = AutoMovieArchetypePart.ref("body", name);
    exportedSites[name] = AutoMovieArchetypePart.ref("body", name);
  }
  const addLeaf = (
    name: string,
    shape: Shape,
    at: P,
    color: string,
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): void => {
    const useName = `body/${name}`;
    framePorts[`solid/${name}`] = { frame: place(at), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape,
        material: "composite",
        color,
        roughness: 0.8,
        weight: { type: "allocated" },
      },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  };
  addLeaf("post", { type: "box", width: diameter, height: postHeight, depth: diameter }, [0, mul([0.5, postHeight]), 0], colors.post, POST_DRAWING);
  addLeaf(
    "sign",
    {
      type: "extrusion",
      outer: outline?.map(({ x, y }) => ({ x: mul([x, head]), y: mul([y, head]) })) ?? [octagon],
      depth: blankThickness,
    },
    [0, signOriginY, signCenterZ],
    colors.sign,
    SIGN_DRAWING,
  );
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({ blankThickness, diameter, head, height, mass: massKg })) {
    if (typeof value === "number") numeric[key] = value;
  }
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "signPost",
      units: SIGN_POST_UNITS,
      bands: SIGN_POST_BANDS,
      fixed: numeric,
      limits: {
        diameter: AutoMovieArchetypeDraw.limitPositive("m", "The sign post has a side width."),
        height: AutoMovieArchetypeDraw.limitPositive("m", "The sign post stands above the ground."),
        head: AutoMovieArchetypeDraw.limitPositive("m", "The sign blank has a size."),
        blankThickness: AutoMovieArchetypeDraw.limitPositive("m", "The sign blank has a thickness."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The sign post has a mass."),
      },
    }),
    uses,
    joins,
    ports,
    sites: exportedSites,
    totalKg: massKg,
  });
}
