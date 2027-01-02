import type {
  AutoMovieModelUnit,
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
import type { AutoMovieArchetypeRopeStanchions } from "../../../templates/architecture/AutoMovieArchetypeRopeStanchions";
import { ROPE_STANCHIONS_CONSTANTS } from "./ROPE_STANCHIONS_CONSTANTS";
const { ROPE_STANCHIONS_REFERENCE, ROPE_STANCHIONS_UNITS } = ROPE_STANCHIONS_CONSTANTS;

type Dimension = AutoMovieArchetypeRopeStanchions.Dimension | "gripLength";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Turn = { readonly out: P; readonly along?: P };

interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: Turn;
  readonly material: string;
  readonly color: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}

const COLORS = { base: "#55595f", post: "#c9a845", rope: "#8a1c2b" } as const;
const DEFAULT_SAG_GRIP = 0.1;
const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  ...ROPE_STANCHIONS_UNITS,
  gripLength: "m",
};
const BASE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.92, 0], [1, 0.04], [1, 0.18], [0.94, 0.25], [0.88, 0.32],
    [0.88, 0.72], [0.8, 0.85], [0.68, 0.94], [0.68, 1],
  ],
});
const POST_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.92, 0], [1, 0.02], [1, 0.93], [1.05, 0.95], [1.05, 0.98],
    [0.95, 1], [0, 1],
  ],
});

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

/** Two rope stanchions with base plates, posts and a straight or sagging rope. */
export function declareRopeStanchionsPart(
  input: AutoMovieArchetypeRopeStanchions.IPartParams = {},
): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const diff = AutoMovieArchetypeMeasure.difference;
  const ref = ROPE_STANCHIONS_REFERENCE;
  const length: M = input.length ?? ref.length;
  const height: M = input.height ?? ref.height;
  const post: M = input.post ?? ref.post;
  const base: M = input.base ?? ref.base;
  const ropeDiameter: M = input.ropeDiameter ?? ref.ropeDiameter;
  const plate: M = input.plate ?? ref.plate;
  const massKg: M = input.mass ?? ref.mass;
  const slack: boolean = input.sag !== undefined;
  const sag: M = input.sag ?? 0;
  const gripLength: M = input.gripLength ?? (slack ? DEFAULT_SAG_GRIP : diff(length, post));
  const colors = { ...COLORS, ...input.colors };

  const baseRadius: M = mul([0.5, base]);
  const postRadius: M = mul([0.5, post]);
  const ropeRadius: M = mul([0.5, ropeDiameter]);
  const postHeight: M = diff(height, plate);
  const run: M = diff(length, post);
  const ropeY: M = diff(height, ropeRadius);

  const solids: Record<string, ISolid> = {};
  const sites: Record<string, Site> = {};
  for (const [id, end, sign] of [["leftPost", "leftEnd", 1], ["rightPost", "rightEnd", -1]] as const) {
    const x: M = mul([sign * 0.5, length]);
    solids[`${id}-base`] = {
      material: "composite",
      color: colors.base,
      shape: { type: "tube", stations: [{ y: 0, outer: baseRadius }, { y: plate, outer: baseRadius }] },
      at: [x, 0, baseRadius],
      drawing: BASE_DRAWING,
    };
    solids[`${id}-post`] = {
      material: "composite",
      color: colors.post,
      shape: { type: "tube", stations: [{ y: 0, outer: postRadius }, { y: postHeight, outer: postRadius }] },
      at: [x, plate, baseRadius],
      drawing: POST_DRAWING,
    };
    sites[id] = AutoMovieArchetypeContact.of({
      frame: place([x, mul([0.5, height]), baseRadius], { out: [0, 0, 1], along: [0, 1, 0] }),
      shape: { type: "grip", length: height, radius: postRadius },
    });
    sites[end] = AutoMovieArchetypeContact.of({
      frame: place([diff(x, mul([sign, postRadius])), ropeY, baseRadius], { out: [0, 1, 0] }),
      shape: { type: "point" },
    });
  }
  solids.rope = slack
    ? {
        material: "fabric",
        color: colors.rope,
        shape: {
          type: "path",
          radius: ropeRadius,
          round: true,
          points: [
            { x: mul([-0.5, run]), y: sag, z: 0 },
            { bow: { x: mul([-0.25, run]), y: 0 } },
            { x: 0, y: 0, z: 0 },
            { bow: { x: mul([0.25, run]), y: 0 } },
            { x: mul([0.5, run]), y: sag, z: 0 },
          ],
        },
        at: [0, diff(ropeY, sag), baseRadius],
      }
    : {
        material: "fabric",
        color: colors.rope,
        shape: { type: "tube", stations: [{ y: 0, outer: ropeRadius }, { y: run, outer: ropeRadius }] },
        at: [mul([-0.5, run]), ropeY, baseRadius],
        turn: { out: [1, 0, 0], along: [0, 1, 0] },
      };
  sites.rope = AutoMovieArchetypeContact.of({
    frame: place([0, slack ? diff(ropeY, sag) : ropeY, baseRadius], { out: [0, 1, 0], along: [1, 0, 0] }),
    shape: { type: "grip", length: gripLength, radius: ropeRadius },
  });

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
  for (const [name, solid] of Object.entries(solids)) {
    const useName = `body/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: solid.shape,
        material: solid.material,
        color: solid.color,
        roughness: 0.8,
        weight: { type: "allocated" },
      },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
    }));
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({
    base, gripLength, height, length, mass: massKg, plate, post, ropeDiameter,
    ...(slack ? { sag } : {}),
  })) if (typeof value === "number") numeric[key] = value;
  const measured = "Measure the rope stanchion component in metres.";
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    length: AutoMovieArchetypeDraw.limitPositive("m", measured),
    height: AutoMovieArchetypeDraw.limitPositive("m", measured),
    base: AutoMovieArchetypeDraw.limitPositive("m", measured),
    ropeDiameter: AutoMovieArchetypeDraw.limitPositive("m", measured),
    gripLength: AutoMovieArchetypeDraw.limitPositive("m", "Measure the rope grip span in metres."),
    post: { ...AutoMovieArchetypeDraw.limitPositive("m", measured), maximum: "length", open: "both" },
    plate: { ...AutoMovieArchetypeDraw.limitPositive("m", measured), maximum: "height", open: "both" },
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "Weigh the rope stanchions in kilograms."),
    ...(slack ? { sag: AutoMovieArchetypeDraw.limitPositive("m", "The rope hangs below its ends.") } : {}),
  };
  const constraints: IAutoMovieModelConstraint<Dimension>[] = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { length: 1, post: -1, gripLength: -1 },
      minimum: 0,
      reason: "The rope grip span fits between the posts.",
    }),
    ...(slack
      ? [
          AutoMovieArchetypeDraw.constraint<Dimension>({
            terms: { height: 1, ropeDiameter: -1, sag: -1 },
            minimum: 0,
            reason: "The rope hangs clear of the ground.",
          }),
        ]
      : []),
  ];
  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "ropeStanchions",
      units: UNITS,
      fixed: numeric,
      limits,
      laws:
        !slack && input.gripLength === undefined
          ? {
              gripLength: diff(
                AutoMovieArchetypeMeasure.quantity<Dimension>("length"),
                AutoMovieArchetypeMeasure.quantity<Dimension>("post"),
              ),
            }
          : {},
      constraints,
    }),
    uses,
    joins,
    ports,
    sites: exportedSites,
    totalKg: massKg,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [["leftPost", "rightPost"], ["leftEnd", "rightEnd"]],
        }),
      ],
    },
  });
}
