import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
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
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeCourse } from "../../../templates/mechanisms/AutoMovieArchetypeCourse";
import type { AutoMovieArchetypeValve } from "../../../templates/architecture/AutoMovieArchetypeValve";
import { VALVE_CONSTANTS } from "./VALVE_CONSTANTS";
const { VALVE_COLORS, VALVE_MODELS, VALVE_REFERENCE, VALVE_UNITS } = VALVE_CONSTANTS;

type Dimension = AutoMovieArchetypeValve.Dimension | "wheelTurn" | "spokes";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Turn = { readonly out: P; readonly along?: P };

interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: Turn;
  readonly color: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
interface IGroup {
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites?: Readonly<Record<string, Site>>;
  readonly ports?: Readonly<Record<string, P>>;
  readonly extraUses?: Readonly<Record<string, IAutoMoviePartUse>>;
  readonly extraJoins?: Readonly<Record<string, IAutoMoviePartAssembly["joins"][string]>>;
}

const MOST_COPIES = 0xffff_ffff;
const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  ...VALVE_UNITS,
  wheelTurn: "degrees",
  spokes: "",
};
const BONNET_DRAWING = AutoMovieArchetypeFinish.ring({
  section: [
    [0.5, 0], [0.75, 0.067], [0.933, 0.25], [1, 0.5], [0.933, 0.75], [0.75, 0.933],
    [0.5, 1], [0.25, 0.933], [0.067, 0.75], [0, 0.5], [0.067, 0.25], [0.25, 0.067],
  ],
});
const SPOKE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

function group(name: string, body: IGroup): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = {
    root: { frame: place([0, 0, 0]), accepts: "base" },
  };
  const sites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    root: AutoMovieArchetypePart.ref(name, "root"),
  };
  const uses: Record<string, IAutoMoviePartUse> = { ...(body.extraUses ?? {}) };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = { ...(body.extraJoins ?? {}) };
  for (const [key, at] of Object.entries(body.ports ?? {})) {
    framePorts[key] = { frame: place(at), accepts: "support" };
    ports[key] = AutoMovieArchetypePart.ref(name, key);
  }
  for (const [key, site] of Object.entries(body.sites ?? {})) {
    framePorts[key] = { frame: site.frame, accepts: "support" };
    sites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref(name, key);
  }
  for (const [key, solid] of Object.entries(body.solids)) {
    const useName = `${name}/${key}`;
    framePorts[`solid/${key}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: solid.shape,
        material: "steel",
        color: solid.color,
        roughness: 0.8,
        weight: { type: "allocated" },
      },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
    }));
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(name, `solid/${key}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  }
  uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));
  return AutoMovieArchetypePart.assemble({
    base: name,
    draw: { family: "valveGroup", units: {} },
    uses,
    joins,
    ports,
    ...(Object.keys(sites).length === 0
      ? {}
      : { sites: Object.fromEntries(Object.keys(sites).map((key) => [key, AutoMovieArchetypePart.ref(name, key)])) }),
  });
}

function rod(length: M, radius: M, bore?: M): Shape {
  return {
    type: "tube",
    stations: [
      { y: 0, outer: radius, ...(bore === undefined ? {} : { inner: bore }) },
      { y: length, outer: radius, ...(bore === undefined ? {} : { inner: bore }) },
    ],
  };
}

/** Declare a flanged gate valve with its handwheel and rising gate as a reusable part. */
export function declareValvePart(
  input: AutoMovieArchetypeValve.IPartParams = {},
): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const sum = AutoMovieArchetypeMeasure.sum;
  const diff = AutoMovieArchetypeMeasure.difference;
  const model: AutoMovieArchetypeValve.Model = input.model ?? "4in";
  const reference = VALVE_REFERENCE[model];
  const figures = VALVE_MODELS[model];
  const colors = { ...VALVE_COLORS, ...input.colors };
  const usePublished = (input.source ?? "published") === "published";
  const pickPublished = (
    key: AutoMovieArchetypeValve.Published,
    published: number | undefined,
    fallback: number,
  ): M => {
    const stated = input[key];
    if (stated !== undefined) return stated;
    if (usePublished && published !== undefined) return published;
    return fallback;
  };
  const bore: M = pickPublished("bore", figures.bore, model === "6in" ? 0.15 : 0.1);
  const height: M = pickPublished("height", figures.height, model === "6in" ? 0.789 : 0.61);
  const wheel: M = pickPublished("wheel", figures.wheel, model === "6in" ? 0.305 : 0.254);
  const pipeLength: M = input.pipeLength ?? reference.pipeLength;
  const pipeWall: M = input.pipeWall ?? reference.pipeWall;
  const bodyDiameter: M = input.bodyDiameter ?? reference.bodyDiameter;
  const bodyLength: M = input.bodyLength ?? reference.bodyLength;
  const gateThickness: M = input.gateThickness ?? reference.gateThickness;
  const stemLead: M = input.stemLead ?? reference.stemLead;
  const bonnetDiameter: M = input.bonnetDiameter ?? reference.bonnetDiameter;
  const bonnetHeight: M = input.bonnetHeight ?? reference.bonnetHeight;
  const stemDiameter: M = input.stemDiameter ?? reference.stemDiameter;
  const rimDiameter: M = input.rimDiameter ?? reference.rimDiameter;
  const spokeDiameter: M = input.spokeDiameter ?? reference.spokeDiameter;
  const massKg: M = input.mass ?? reference.mass;
  const spokeCount: number = input.spokes ?? 4;
  const wheelTurn: M = mul([360, AutoMovieArchetypeMeasure.ratio(bore, stemLead)]);

  const inner: M = mul([0.5, bore]);
  const outer: M = sum([inner, pipeWall]);
  const bodyRadius: M = mul([0.5, bodyDiameter]);
  const wheelRadius: M = mul([0.5, wheel]);
  const stemRadius: M = mul([0.5, stemDiameter]);
  const bonnetRadius: M = mul([0.5, bonnetDiameter]);
  const rimRadius: M = mul([0.5, rimDiameter]);
  const spokeRadius: M = mul([0.5, spokeDiameter]);
  const bonnetBaseY: M = sum([bodyRadius, outer]);
  const bonnetTopY: M = sum([bonnetBaseY, bonnetHeight]);
  const hubY: M = sum([bodyRadius, height]);
  const halfSpan = (length: M): M => mul([0.5, diff(length, gateThickness)]);
  const startX = (length: M, sign: 1 | -1): M =>
    sign === 1 ? mul([0.5, gateThickness]) : mul([-0.5, length]);
  const spokeLength: M = diff(diff(wheelRadius, rimDiameter), stemRadius);
  const facingX: Turn = { out: [1, 0, 0], along: [0, 1, 0] };

  const bodySolids: Record<string, ISolid> = {};
  for (const end of [
    { pipe: "pipe", body: "body", sign: -1 },
    { pipe: "pipeFar", body: "bodyFar", sign: 1 },
  ] as const) {
    bodySolids[end.pipe] = {
      shape: rod(halfSpan(pipeLength), outer, inner),
      at: [startX(pipeLength, end.sign), bodyRadius, 0],
      turn: facingX,
      color: colors.body,
    };
    bodySolids[end.body] = {
      shape: rod(halfSpan(bodyLength), bodyRadius, outer),
      at: [startX(bodyLength, end.sign), bodyRadius, 0],
      turn: facingX,
      color: colors.body,
    };
  }
  bodySolids.bonnet = {
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer: bonnetRadius, inner: diff(bonnetRadius, pipeWall) },
        { y: diff(bonnetHeight, mul([2, pipeWall])), outer: bonnetRadius, inner: diff(bonnetRadius, pipeWall) },
        { y: diff(bonnetHeight, pipeWall), outer: bonnetRadius, inner: 0 },
        { y: bonnetHeight, outer: bonnetRadius, inner: 0 },
      ],
    },
    at: [0, bonnetBaseY, 0],
    color: colors.body,
    drawing: BONNET_DRAWING,
  };
  bodySolids.stem = {
    shape: rod(diff(hubY, bonnetTopY), stemRadius),
    at: [0, bonnetTopY, 0],
    color: colors.stem,
  };

  const singleSpoke: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { frame: place([0, 0, 0]), accepts: "base" },
          bar: { frame: place([stemRadius, 0, 0], facingX), accepts: "support" },
        }),
      ),
      bar: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: rod(spokeLength, spokeRadius),
            material: "steel",
            color: colors.wheel,
            roughness: 0.8,
            weight: { type: "allocated" },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: SPOKE_DRAWING,
        }),
      ),
    },
    joins: {
      bar: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "bar"),
        AutoMovieArchetypePart.ref("bar", "origin"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
  });
  const spokesRing: IAutoMoviePartAssembly = AutoMovieArchetypeCourse.part({
    member: singleSpoke,
    course: { shape: { type: "circle" }, count: spokeCount, least: 0 },
  });

  const body = group("body", {
    solids: bodySolids,
    ports: { wheelMount: [0, hubY, 0], gateMount: [0, bodyRadius, 0] },
  });
  const wheelPart = group("wheel", {
    solids: {
      rim: {
        shape: { type: "torus", radius: diff(wheelRadius, rimRadius), tube: rimRadius },
        at: [0, 0, 0],
        color: colors.wheel,
      },
    },
    sites: {
      wheel: AutoMovieArchetypeContact.of({
        frame: place([0, 0, 0], { out: [0, 1, 0], along: [1, 0, 0] }),
        shape: { type: "round", radius: wheelRadius, thickness: rimDiameter },
      }),
    },
    ports: { spokes: [0, 0, 0] },
    extraUses: { spokes: AutoMovieArchetypePart.use(spokesRing) },
    extraJoins: {
      spokes: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("wheel", "spokes"),
        AutoMovieArchetypePart.ref("spokes", "base"),
      ),
    },
  });
  const gatePart = group("gate", {
    solids: {
      gate: {
        shape: rod(gateThickness, inner),
        at: [mul([-0.5, gateThickness]), 0, 0],
        turn: facingX,
        color: colors.stem,
      },
    },
  });

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({
    bore: usePublished || input.bore !== undefined ? bore : undefined,
    height: usePublished || input.height !== undefined ? height : undefined,
    wheel: usePublished || input.wheel !== undefined ? wheel : undefined,
    pipeLength, pipeWall, bodyDiameter, bodyLength, gateThickness,
    stemLead, bonnetDiameter, bonnetHeight, stemDiameter, rimDiameter, spokeDiameter,
    mass: massKg, spokes: spokeCount,
  })) if (typeof value === "number") numeric[key] = value;
  const lengthLimit = AutoMovieArchetypeDraw.limitPositive<Dimension>("m", "The valve has a size.");
  const specimenLimit = (reason: string) =>
    AutoMovieArchetypeDraw.limitRange<Dimension>("m", 0, null, reason, { open: "minimum", required: true as const });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "valve",
      units: UNITS,
      fixed: numeric,
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {
              limits: {
                bore: lengthLimit,
                height: lengthLimit,
                wheel: lengthLimit,
              },
            },
            specimen: {
              limits: {
                bore: specimenLimit("The specimen has a bore."),
                height: specimenLimit("The specimen has a height."),
                wheel: specimenLimit("The specimen has a wheel."),
              },
              ...(input.model !== undefined
                ? { choices: { model: { value: input.model, options: { none: {} } } } }
                : {}),
            },
          },
        },
      },
      limits: {
        spokes: AutoMovieArchetypeDraw.limitCount<Dimension>(1, "A spoke holds the rim of the wheel.", MOST_COPIES),
        pipeLength: lengthLimit,
        pipeWall: lengthLimit,
        bodyDiameter: lengthLimit,
        bodyLength: lengthLimit,
        gateThickness: lengthLimit,
        stemLead: lengthLimit,
        bonnetDiameter: lengthLimit,
        bonnetHeight: lengthLimit,
        stemDiameter: lengthLimit,
        rimDiameter: lengthLimit,
        spokeDiameter: lengthLimit,
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The valve on its pipe has a mass."),
      },
      laws: {
        wheelTurn: mul([
          360,
          AutoMovieArchetypeMeasure.ratio(
            AutoMovieArchetypeMeasure.quantity<Dimension>("bore"),
            AutoMovieArchetypeMeasure.quantity<Dimension>("stemLead"),
          ),
        ]),
      },
      constraints: [
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { wheel: 1, stemDiameter: -1, rimDiameter: -2 },
          minimum: 0,
          reason: "The rim surrounds the stem.",
        }),
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { pipeLength: 1, gateThickness: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The pipe stands on both sides of the gate.",
        }),
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { bodyDiameter: 1, bore: -1, pipeWall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The body closes round the pipe.",
        }),
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { bodyLength: 1, bonnetDiameter: -1 },
          minimum: 0,
          reason: "The bonnet stands on the body.",
        }),
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { bonnetDiameter: 1, pipeWall: -2, bore: -1 },
          minimum: 0,
          reason: "The gate rises into the bonnet.",
        }),
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { bodyLength: 1, gateThickness: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The body stands on both sides of the gate.",
        }),
        AutoMovieArchetypeDraw.constraint<Dimension>({
          terms: { bonnetHeight: 1, pipeWall: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The bonnet is hollow under its top.",
        }),
      ],
    }),
    uses: {
      body: AutoMovieArchetypePart.use(body),
      wheel: AutoMovieArchetypePart.use(wheelPart),
      gate: AutoMovieArchetypePart.use(gatePart),
    },
    joins: {
      wheel: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", "wheelMount"),
        AutoMovieArchetypePart.ref("wheel", "root"),
        [0, wheelTurn],
      ),
      gate: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("body", "gateMount"),
        AutoMovieArchetypePart.ref("gate", "root"),
        [0, bore],
        { drive: "follower" },
      ),
    },
    controls: { wheel: { joint: "wheel" } },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "root"),
      wheel: AutoMovieArchetypePart.ref("wheel", "wheel"),
    },
    sites: { wheel: AutoMovieArchetypePart.ref("wheel", "wheel") },
    rig: {
      couplings: [
        AutoMovieArchetypeCoupling.follow(
          { id: "gateGear", leader: "wheel", follower: "gate" },
          { operator: "/", left: stemLead, right: 360 },
        ),
      ],
    },
    totalKg: massKg,
  });
}
