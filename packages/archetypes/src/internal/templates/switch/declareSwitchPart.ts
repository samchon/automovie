import type {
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
import type { AutoMovieArchetypeSwitch } from "../../../templates/architecture/AutoMovieArchetypeSwitch";
import { SWITCH_CONSTANTS } from "./SWITCH_CONSTANTS";
const { SWITCH_BANDS, SWITCH_REFERENCE, SWITCH_UNITS } = SWITCH_CONSTANTS;

type Dimension = AutoMovieArchetypeSwitch.AuthoredDimension;
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Turn = { readonly out: P; readonly along?: P };
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const FACE_POS_Z: Turn = { out: [0, 0, 1], along: [1, 0, 0] };
const FACE_NEG_Z: Turn = { out: [0, 0, -1], along: [1, 0, 0] };
const FACE_NEG_X: Turn = { out: [-1, 0, 0], along: [0, 1, 0] };
const COLORS = {
  rocker: { plate: "#e9e6df", face: "#f7f5f0" },
  button: { plate: "#e9e6df", face: "#c9ccd1" },
} as const;
const ROCKER_FACE_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.06 });
const BUTTON_FACE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

/** A wall-mounted rocker switch or round call button as a movement-ready part. */
export function declareSwitchPart(
  input: AutoMovieArchetypeSwitch.IPartParams = { kind: "rocker" },
): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const sum = AutoMovieArchetypeMeasure.sum;
  const sub = AutoMovieArchetypeMeasure.difference;
  const kind: AutoMovieArchetypeSwitch.Kind = input.kind ?? "rocker";
  const def = SWITCH_REFERENCE[kind];
  const height: M = input.height ?? 0.8;
  const size: M = input.size ?? def.size;
  const width: M = input.width ?? def.width;
  const faceDepth: M = input.faceDepth ?? def.faceDepth;
  const plateDepth: M = input.plateDepth ?? def.plateDepth;
  const margin: M = input.margin ?? def.margin;
  const massKg: M = input.mass ?? def.mass;
  const travel: M = input.travel ?? 0.002;
  const tilt: M = input.tilt ?? 4;
  const colors = { ...COLORS[kind], ...input.colors };

  const beside: M = mul([2, margin]);
  const plateWidth: M = sum([width, beside]);
  const plateHeight: M = sum([size, beside]);
  const frontZ: M = sum([plateDepth, faceDepth]);
  const halfPlate: M = mul([0.5, plateDepth]);
  const halfFace: M = mul([0.5, faceDepth]);
  const halfSize: M = mul([0.5, size]);

  const rect = (w: M, h: M) => [
    { x: mul([-0.5, w]), y: mul([-0.5, h]) },
    { x: mul([0.5, w]), y: mul([-0.5, h]) },
    { x: mul([0.5, w]), y: mul([0.5, h]) },
    { x: mul([-0.5, w]), y: mul([0.5, h]) },
  ];
  const leaf = (shape: Shape, color: string, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { shape, material: "composite", color, roughness: 0.8, weight: { type: "allocated" } },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(drawing === undefined ? {} : { drawing }),
    });

  const plateLeaf = leaf({
    type: "extrusion",
    outer: rect(plateWidth, plateHeight),
    holes: kind === "button"
      ? [[{ center: { x: 0, y: 0 }, radii: { x: halfSize, y: halfSize }, from: 0, to: 360 }]]
      : [rect(width, size)],
    depth: plateDepth,
  }, colors.plate);

  const faceLeaf = kind === "button"
    ? leaf({ type: "tube", stations: [{ y: 0, outer: halfSize }, { y: faceDepth, outer: halfSize }] }, colors.face, BUTTON_FACE_DRAWING)
    : leaf({ type: "box", width, height: size, depth: faceDepth }, colors.face, ROCKER_FACE_DRAWING);

  const atJoint: P = kind === "button" ? [0, height, frontZ] : [0, height, plateDepth];
  const jointFrame = place(atJoint, kind === "button" ? FACE_NEG_Z : FACE_NEG_X);

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
    "solid/plate": { frame: place([0, height, halfPlate]), accepts: "support" },
    "joint/press": { frame: jointFrame, accepts: "support" },
    ...(kind === "rocker"
      ? { "stop/plate": { frame: place([0, height, plateDepth], FACE_POS_Z), accepts: "support" } }
      : {}),
  };

  const pressSites: NonNullable<IAutoMoviePartLeaf["sites"]> = kind === "button"
    ? {
        press: AutoMovieArchetypeContact.of({
          frame: place([0, height, frontZ], FACE_POS_Z),
          shape: { type: "round", radius: halfSize },
        }),
      }
    : {
        upper: AutoMovieArchetypeContact.of({
          frame: place([0, sum([height, mul([0.25, size])]), frontZ], FACE_POS_Z),
          shape: { type: "pad", width, depth: halfSize },
        }),
        lower: AutoMovieArchetypeContact.of({
          frame: place([0, sub(height, mul([0.25, size])), frontZ], FACE_POS_Z),
          shape: { type: "pad", width, depth: halfSize },
        }),
      };

  const pressPorts: Record<string, IAutoMoviePartPort> = {
    "joint/press": { frame: jointFrame, accepts: "base" },
    "solid/face": {
      frame: kind === "button"
        ? place([0, height, plateDepth], FACE_POS_Z)
        : place([0, height, sum([plateDepth, halfFace])]),
      accepts: "support",
    },
    ...(kind === "button"
      ? { press: { frame: place([0, height, frontZ], FACE_POS_Z), accepts: "support" } }
      : {
          upper: { frame: place([0, sum([height, mul([0.25, size])]), frontZ], FACE_POS_Z), accepts: "support" },
          lower: { frame: place([0, sub(height, mul([0.25, size])), frontZ], FACE_POS_Z), accepts: "support" },
          "stop/upper": { frame: place([0, sum([height, halfSize]), plateDepth]), accepts: "support" },
          "stop/lower": { frame: place([0, sub(height, halfSize), plateDepth]), accepts: "support" },
        }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts)),
    "body/plate": AutoMovieArchetypePart.use(plateLeaf),
    press: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(pressPorts, pressSites)),
    "press/face": AutoMovieArchetypePart.use(faceLeaf),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    "body/plate": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "solid/plate"),
      AutoMovieArchetypePart.ref("body/plate", "origin"),
    ),
    "press/face": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("press", "solid/face"),
      AutoMovieArchetypePart.ref("press/face", "origin"),
    ),
    press: kind === "button"
      ? AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("body", "joint/press"),
          AutoMovieArchetypePart.ref("press", "joint/press"),
          [0, travel],
          { home: 0 },
        )
      : AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref("body", "joint/press"),
          AutoMovieArchetypePart.ref("press", "joint/press"),
          [mul([-1, tilt]), tilt],
          {
            home: 0,
            stops: [
              { point: AutoMovieArchetypePart.ref("press", "stop/upper"), plane: AutoMovieArchetypePart.ref("body", "stop/plate") },
              { point: AutoMovieArchetypePart.ref("press", "stop/lower"), plane: AutoMovieArchetypePart.ref("body", "stop/plate") },
            ],
          },
        ),
  };

  const sites: Record<string, IAutoMoviePartRef> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  for (const name of Object.keys(pressSites)) {
    sites[name] = AutoMovieArchetypePart.ref("press", name);
    ports[name] = AutoMovieArchetypePart.ref("press", name);
  }

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({
    height: input.height, size, width, faceDepth, plateDepth, margin, mass: massKg,
    ...(kind === "button" ? { travel } : { tilt }),
  })) if (typeof value === "number") numeric[key] = value;

  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: AutoMovieArchetypeDraw.limitPositive("m", "The switch has a mounting height."),
    size: AutoMovieArchetypeDraw.limitPositive("m", "The switch face has a size."),
    width: AutoMovieArchetypeDraw.limitPositive("m", "The switch face has a width."),
    faceDepth: AutoMovieArchetypeDraw.limitPositive("m", "The switch face stands off its plate."),
    plateDepth: AutoMovieArchetypeDraw.limitPositive("m", "The wall plate has a depth."),
    margin: AutoMovieArchetypeDraw.limitPositive("m", "The wall plate surrounds the face."),
    mass: AutoMovieArchetypeDraw.limitPositive("kg", "The switch has a mass."),
    ...(kind === "button"
      ? { travel: AutoMovieArchetypeDraw.limitPositive("m", "The button moves into the plate.") }
      : { tilt: AutoMovieArchetypeDraw.limitPositive("degrees", "The rocker tilts either way.") }),
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "switch",
      units: SWITCH_UNITS,
      bands: SWITCH_BANDS[kind],
      fixed: numeric,
      limits,
      constraints:
        kind === "button"
          ? [
              AutoMovieArchetypeDraw.constraint<Dimension>({
                terms: { faceDepth: 1, travel: -1 },
                minimum: 0,
                reason: "The button stops before disappearing behind its plate.",
              }),
            ]
          : [],
    }),
    uses,
    joins,
    ports,
    sites,
    controls: { press: { joint: "press" } },
    totalKg: massKg,
  });
}
