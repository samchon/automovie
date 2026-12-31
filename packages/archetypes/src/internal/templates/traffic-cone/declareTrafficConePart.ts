import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeTrafficCone } from "../../../templates/architecture/AutoMovieArchetypeTrafficCone";
import { TRAFFIC_CONE_CONSTANTS } from "./TRAFFIC_CONE_CONSTANTS";
const { TRAFFIC_CONE_MODELS, TRAFFIC_CONE_REFERENCE, TRAFFIC_CONE_UNITS } = TRAFFIC_CONE_CONSTANTS;

type Dimension = AutoMovieArchetypeTrafficCone.Dimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const WALL = 0.004;
const COLORS: Readonly<Record<AutoMovieArchetypeTrafficCone.Colored, string>> = {
  cone: "#ff6a13",
  collar: "#f2f2f2",
  base: "#1d1d1d",
};

const EASED_RING = AutoMovieArchetypeFinish.ring({
  section: [
    [0.7, 0], [1, 0, 0.3], [1, 1, -0.3], [0.7, 1],
    [0.2, 1], [0, 1, -0.2], [0, 0, 0.2], [0.2, 0],
  ],
});

function place(at: P, turn?: { readonly out: P; readonly along?: P }): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

/** Declare a hollow traffic cone on its square foot plate as a reusable part. */
export function declareTrafficConePart(
  input: AutoMovieArchetypeTrafficCone.IPartParams = {},
): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const sum = AutoMovieArchetypeMeasure.sum;
  const diff = AutoMovieArchetypeMeasure.difference;
  const model: AutoMovieArchetypeTrafficCone.Model = input.model ?? "cone 28 in";
  const source = input.source ?? "published";
  const fallback: Readonly<Partial<Record<Dimension, number>>> =
    source === "specimen"
      ? { wall: WALL }
      : {
          wall: WALL,
          ...TRAFFIC_CONE_MODELS[model].figures,
          ...TRAFFIC_CONE_REFERENCE[model],
        };
  const colors = { ...COLORS, ...input.colors };

  const height: M = input.height ?? fallback.height ?? 0;
  const base: M = input.base ?? fallback.base ?? 0;
  const foot: M = input.foot ?? fallback.foot ?? 0;
  const tip: M = input.tip ?? fallback.tip ?? 0;
  const massKg: M = input.mass ?? fallback.mass ?? 0;
  const wall: M = input.wall ?? fallback.wall ?? WALL;
  const baseHeight: M = input.baseHeight ?? fallback.baseHeight ?? 0.025;

  const halfBase: M = mul([0.5, base]);
  const negHalfBase: M = mul([-0.5, base]);
  const halfFoot: M = mul([0.5, foot]);
  const halfTip: M = mul([0.5, tip]);
  const halfBaseHeight: M = mul([0.5, baseHeight]);
  const taper: M = diff(height, baseHeight);
  const slope: M = AutoMovieArchetypeMeasure.ratio(mul([0.5, diff(foot, tip)]), taper);
  const outerAt = (below: M): M => sum([halfTip, mul([below, slope])]);

  const bands: { from: M; to: M; color: string; enabled?: M }[] = [];
  if (input.collars === undefined) {
    const upper: M = mul([1 / 3, taper]);
    const lower: M = mul([2 / 3, taper]);
    bands.push({ from: 0, to: upper, color: colors.cone });
    bands.push({ from: upper, to: lower, color: colors.collar });
    bands.push({ from: lower, to: taper, color: colors.cone });
  } else {
    let reached: M = 0;
    const shell = (from: M, to: M): void => {
      bands.push({
        from,
        to,
        color: colors.cone,
        enabled: AutoMovieArchetypeMeasure.gt(
          AutoMovieArchetypeMeasure.greatest([from, to]),
          AutoMovieArchetypeMeasure.least([from, to]),
        ),
      });
    };
    for (const collar of input.collars) {
      shell(reached, collar.below);
      reached = sum([collar.below, collar.height]);
      bands.push({ from: collar.below, to: reached, color: colors.collar });
    }
    shell(reached, taper);
  }

  const topFrame = place([0, height, 0], { out: [0, 0, 1], along: [0, 1, 0] });
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    top: { frame: topFrame, accepts: "support" },
    "solid/base": { frame: place([0, halfBaseHeight, 0], { out: [0, 0, 1], along: [1, 0, 0] }), accepts: "support" },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    top: AutoMovieArchetypeContact.of({
      frame: topFrame,
      shape: { type: "grip", length: tip, radius: halfTip },
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const baseShape: Shape = {
    type: "extrusion",
    outer: [
      { x: negHalfBase, y: negHalfBase },
      { x: halfBase, y: negHalfBase },
      { x: halfBase, y: halfBase },
      { x: negHalfBase, y: halfBase },
    ],
    holes: [[{
      center: { x: 0, y: 0 },
      radii: { x: diff(halfFoot, wall), y: diff(halfFoot, wall) },
      from: 0,
      to: 360,
    }]],
    depth: baseHeight,
  };
  const makeUse = (name: string, shape: Shape, color: string, enabled?: M, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartRef => {
    const useName = `body/${name}`;
    const leaf = AutoMovieArchetypePart.leaf({
      element: {
        shape,
        material: "composite",
        color,
        roughness: 0.8,
        weight: { type: "allocated" },
      },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(drawing === undefined ? {} : { drawing }),
    });
    uses[useName] = enabled === undefined
      ? AutoMovieArchetypePart.use(leaf)
      : AutoMovieArchetypePart.use(leaf, { enabled });
    return AutoMovieArchetypePart.ref(useName, "origin");
  };
  const baseRef = makeUse("base", baseShape, colors.base);
  joins["body/base"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid/base"), baseRef);
  bands.forEach((band, index) => {
    const id = `cone-${bands.length - index}`;
    const yBot: M = diff(height, band.to);
    const yTop: M = diff(height, band.from);
    const rBot: M = outerAt(band.to);
    const rTop: M = outerAt(band.from);
    const shape: Shape = {
      type: "tube",
      stations: [
        { y: yBot, outer: rBot, inner: diff(rBot, wall) },
        { y: yTop, outer: rTop, inner: diff(rTop, wall) },
      ],
    };
    framePorts[`solid/${id}`] = { frame: place([0, 0, 0]), accepts: "support" };
    const ref = makeUse(id, shape, band.color, band.enabled, index === 0 ? EASED_RING : undefined);
    joins[`body/${id}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid/${id}`), ref);
  });
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({ height, base, foot, tip, wall, baseHeight, mass: massKg })) {
    if (typeof value === "number") numeric[key] = value;
  }
  const lengthLimit: IAutoMovieModelLimit<Dimension> = AutoMovieArchetypeDraw.limitPositive(
    "m",
    "The traffic cone has this length.",
  );
  const last = input.collars?.at(-1);
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { tip: 0.5, wall: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The cone stays open inside up to its tip.",
    }),
    ...(last === undefined
      ? []
      : [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { height: 1, baseHeight: -1 },
            minimum: sum([last.below, last.height]),
            reason: "The collars lie on the cone.",
          }),
        ]),
  ];
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "trafficCone",
      units: TRAFFIC_CONE_UNITS,
      fixed: numeric,
      limits: {
        base: lengthLimit,
        baseHeight: { ...lengthLimit, maximum: "height", open: "both" },
        foot: { ...lengthLimit, maximum: "base" },
        height: lengthLimit,
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the traffic cone in kilograms."),
        tip: { ...lengthLimit, maximum: "foot", open: "both" },
        wall: lengthLimit,
      },
      constraints,
    }),
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      top: AutoMovieArchetypePart.ref("body", "top"),
    },
    sites: { top: AutoMovieArchetypePart.ref("body", "top") },
    totalKg: massKg,
  });
}
