import type {
  AutoMovieModelUnit,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { SEESAW_CONSTANTS } from "./SEESAW_CONSTANTS";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type Point = readonly [E, E, E];
type Dir = readonly [number, number, number];
type Matter = AutoMovieArchetypeMatter.Matter;

type Dimension =
  | "pivot" | "length" | "postWidth" | "beamWidth" | "beamDepth"
  | "seatWidth" | "seatDepth" | "seatThickness" | "handleRise" | "handleInset"
  | "handleDiameter" | "gripOffset" | "gripLength" | "mass" | "beamMass";
type Colored = "post" | "beam" | "seat" | "handle";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
  readonly units: Readonly<Record<Dimension, AutoMovieModelUnit>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
}

const DIMENSIONS: readonly Dimension[] = [
  "pivot", "length", "postWidth", "beamWidth", "beamDepth", "seatWidth", "seatDepth",
  "seatThickness", "handleRise", "handleInset", "handleDiameter", "gripOffset",
  "gripLength", "mass", "beamMass",
];
const LIMITS: Readonly<Record<Dimension, string>> = {
  pivot: "Pivot height.", length: "Beam length.", postWidth: "Pivot post width.",
  beamWidth: "Beam width.", beamDepth: "Beam depth.", seatWidth: "Seat width.",
  seatDepth: "Seat depth.", seatThickness: "Seat thickness.",
  handleRise: "Handle rise above seat.", handleInset: "Handle inset from seat.",
  handleDiameter: "Handle bar diameter.", gripOffset: "Grip lateral offset.",
  gripLength: "Grip span length.", mass: "Total seesaw mass.",
  beamMass: "Rocking beam mass.",
};
const X = [1, 0, 0] as const;
const Y = [0, 1, 0] as const;
const Z = [0, 0, 1] as const;
const MINUS_X = [-1, 0, 0] as const;
const MINUS_Z = [0, 0, -1] as const;

function point(x: E, y: E, z: E): Point { return [x, y, z]; }
function half(value: E): E { return AutoMovieArchetypeMeasure.product([0.5, value]); }
function scale(value: E, factor: number): E { return AutoMovieArchetypeMeasure.product([factor, value]); }
function plus(a: E, b: E): E { return AutoMovieArchetypeMeasure.sum([a, b]); }
function minus(a: E, b: E): E { return AutoMovieArchetypeMeasure.difference(a, b); }
function turnsAt(xyz: Point, axis: "x" | "y" | "z", degrees: number): Frame {
  return AutoMovieArchetypeLocalFrame.turns(xyz, [{ axis, degrees }]);
}
function facingAt(xyz: Point, out: Dir, along?: Dir): Frame {
  const side = along ?? (out[0] !== 0 ? Z : X);
  return AutoMovieArchetypeLocalFrame.facing(xyz, out, side);
}
function basePort(): IAutoMoviePartPort {
  return { frame: turnsAt([0, 0, 0], "y", 0), accepts: "both" };
}
function allocated(kind: AutoMovieArchetypeMatter.Kind, color: string, share: E): Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color, weight: { type: "allocated", share } };
}
function measured(kind: AutoMovieArchetypeMatter.Kind, color: string, kg: E): Matter {
  return { ...AutoMovieArchetypeMatter.shared(kind), color, weight: { type: "measured", kg } };
}

/** A playground seesaw with a rock-able beam, two seats and four handle grips. */
export function declareSeesawPart(params: IInput = {}, data: IData = SEESAW_CONSTANTS): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const bindings: Record<string, E> = {};
  for (const dimension of DIMENSIONS) bindings[dimension] = params[dimension] ?? data.reference[dimension];
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const dimension of DIMENSIONS) {
    limits[dimension] = AutoMovieArchetypeDraw.limitPositive<Dimension>(data.units[dimension], LIMITS[dimension]);
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { pivot: 1, beamDepth: -0.5 }, minimum: 0, open: "minimum",
      reason: "The beam rocks above the ground.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { length: 1, postWidth: -1 }, minimum: 0, open: "minimum",
      reason: "The beam reaches beyond its post.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { length: 1, seatDepth: -2, handleInset: -2, handleDiameter: -1 },
      minimum: 0, open: "minimum",
      reason: "The two handles stand on their own sides of the pivot.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { gripOffset: 1, gripLength: -0.5, handleDiameter: -0.5 }, minimum: 0,
      reason: "Each hand holds the bar on its own side of the post.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { mass: 1, beamMass: -1 }, minimum: 0,
      reason: "The beam is a part of the seesaw's mass.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { handleInset: 1, handleDiameter: -0.5 }, minimum: 0,
      reason: "Each handle post clears the inboard edge of its seat.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { beamWidth: 1, handleDiameter: -1 }, minimum: 0,
      reason: "Each handle post stands across its full diameter on the beam.",
    }),
  ];
  const draw: IAutoMovieModelDraw<Dimension> = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "seesaw",
    units: data.units,
    limits,
    constraints,
  });

  const q = (name: Dimension): E => ({ dimension: name });
  const pivot = q("pivot");
  const length = q("length");
  const postWidth = q("postWidth");
  const beamWidth = q("beamWidth");
  const beamDepth = q("beamDepth");
  const seatWidth = q("seatWidth");
  const seatDepth = q("seatDepth");
  const seatThickness = q("seatThickness");
  const handleRise = q("handleRise");
  const handleInset = q("handleInset");
  const handleDiameter = q("handleDiameter");
  const gripOffset = q("gripOffset");
  const gripLength = q("gripLength");
  const mass = q("mass");
  const beamMass = q("beamMass");

  const halfLen = half(length);
  const halfDepth = half(beamDepth);
  const postHeight = minus(pivot, halfDepth);
  const seatTopY = plus(plus(pivot, halfDepth), seatThickness);
  const barY = plus(seatTopY, handleRise);
  const handlePostHeight = plus(seatThickness, handleRise);
  const radius = half(handleDiameter);
  const halfSpan = plus(gripOffset, half(gripLength));
  const inboard = plus(seatDepth, handleInset);
  const postMass = minus(mass, beamMass);

  const postMounts: Record<string, IAutoMoviePartPort> = {
    base: basePort(),
    "joint:beam": { frame: facingAt(point(0, pivot, 0), X, Z), accepts: "support" },
    "stop:front": { frame: turnsAt([0, 0, 0], "y", 0), accepts: "both" },
    "stop:rear": { frame: turnsAt([0, 0, 0], "y", 0), accepts: "both" },
    "solid:post": { frame: turnsAt(point(0, half(postHeight), 0), "y", 0), accepts: "support" },
  };
  const beamMounts: Record<string, IAutoMoviePartPort> = {
    "joint:beam": { frame: facingAt(point(0, pivot, 0), X, Z), accepts: "base" },
    "stop:front": { frame: turnsAt(point(0, postHeight, halfLen), "y", 0), accepts: "both" },
    "stop:rear": { frame: turnsAt(point(0, postHeight, scale(halfLen, -1)), "y", 0), accepts: "both" },
    "solid:beam": { frame: turnsAt(point(0, pivot, 0), "y", 0), accepts: "support" },
  };
  const beamSites: Record<string, Site> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const addLeaf = (member: "post" | "beam", solid: string, leaf: IAutoMoviePartLeaf): void => {
    const key = `${member}-${solid}`;
    uses[key] = AutoMovieArchetypePart.use(leaf);
    joins[`fixed:${key}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(member, `solid:${solid}`),
      AutoMovieArchetypePart.ref(key, "base"),
    );
  };
  const box = (width: E, height: E, depth: E, mat: Matter): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...mat, shape: { type: "box", width, height, depth } },
      ports: { base: basePort() },
    });
  const cylinder = (size: E, height: E, mat: Matter): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...mat, shape: { type: "cylinder", radius: size, height } },
      ports: { base: basePort() },
    });

  addLeaf("post", "post", box(postWidth, postHeight, postWidth, measured("steel", colors.post, postMass)));
  addLeaf("beam", "beam", box(beamWidth, beamDepth, length, allocated("wood", colors.beam, 5)));

  const ends = [
    { name: "front", end: 1 as const, seat: "frontSeat", left: "frontLeftGrip", right: "frontRightGrip" },
    { name: "rear", end: -1 as const, seat: "rearSeat", left: "rearLeftGrip", right: "rearRightGrip" },
  ] as const;
  for (const { name, end, seat, left, right } of ends) {
    const seatCenterZ = scale(minus(halfLen, half(seatDepth)), end);
    const seatFrontZ = scale(minus(halfLen, seatDepth), end);
    const handleZ = scale(minus(halfLen, inboard), end);
    beamMounts[`solid:${name}Seat`] = {
      frame: turnsAt(point(0, plus(plus(pivot, halfDepth), half(seatThickness)), seatCenterZ), "y", 0),
      accepts: "support",
    };
    addLeaf("beam", `${name}Seat`, box(seatWidth, seatThickness, seatDepth, allocated("plastic", colors.seat, 1)));
    beamMounts[`solid:${name}HandlePost`] = {
      frame: turnsAt(point(0, plus(plus(pivot, halfDepth), half(handlePostHeight)), handleZ), "y", 0),
      accepts: "support",
    };
    addLeaf("beam", `${name}HandlePost`, cylinder(radius, handlePostHeight, allocated("steel", colors.handle, 0.3)));
    beamMounts[`solid:${name}HandleBar`] = {
      frame: turnsAt(point(0, barY, handleZ), "z", -90),
      accepts: "support",
    };
    addLeaf("beam", `${name}HandleBar`, cylinder(radius, scale(halfSpan, 2), allocated("steel", colors.handle, 0.4)));

    const seatFrame = facingAt(point(0, seatTopY, seatFrontZ), Y, end > 0 ? MINUS_X : X);
    beamMounts[seat] = { frame: seatFrame, accepts: "both" };
    beamSites[seat] = AutoMovieArchetypeContact.seat({ frame: seatFrame, width: seatWidth, depth: seatDepth });
    const leftFrame = facingAt(point(scale(gripOffset, -end), barY, handleZ), end > 0 ? Z : MINUS_Z, X);
    const rightFrame = facingAt(point(scale(gripOffset, end), barY, handleZ), end > 0 ? Z : MINUS_Z, X);
    beamMounts[left] = { frame: leftFrame, accepts: "both" };
    beamMounts[right] = { frame: rightFrame, accepts: "both" };
    beamSites[left] = AutoMovieArchetypeContact.grip({ frame: leftFrame, length: gripLength, radius });
    beamSites[right] = AutoMovieArchetypeContact.grip({ frame: rightFrame, length: gripLength, radius });
  }
  uses.post = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(postMounts));
  uses.beam = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(beamMounts, beamSites));
  joins.beam = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("post", "joint:beam"),
    AutoMovieArchetypePart.ref("beam", "joint:beam"),
    [-90, 90],
    {
      stops: [
        { point: AutoMovieArchetypePart.ref("beam", "stop:front"), plane: AutoMovieArchetypePart.ref("post", "stop:front") },
        { point: AutoMovieArchetypePart.ref("beam", "stop:rear"), plane: AutoMovieArchetypePart.ref("post", "stop:rear") },
      ],
    },
  );
  const siteRefs: Record<string, IAutoMoviePartAssembly.IRef> = {};
  for (const name of ["frontSeat", "rearSeat", "frontLeftGrip", "frontRightGrip", "rearLeftGrip", "rearRightGrip"]) {
    siteRefs[name] = AutoMovieArchetypePart.ref("beam", name);
  }
  const inner = AutoMovieArchetypePart.assemble({
    base: "post",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("post", "base"), ...siteRefs },
    sites: siteRefs,
    controls: { beam: { joint: "beam" } },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sidesAlike",
          across: "x",
          pairs: [["frontLeftGrip", "frontRightGrip"], ["rearLeftGrip", "rearRightGrip"]],
        }),
      ],
    },
    totalKg: mass,
  });
  return wrap(inner, draw, bindings);
}

function wrap<D extends string>(inner: IAutoMoviePartAssembly, draw: IAutoMovieModelDraw<D>, bindings: Readonly<Record<string, E>>): IAutoMoviePartAssembly {
  const refs = (field: "ports" | "sites" | "controls" | "bands"): Record<string, IAutoMoviePartAssembly.IRef> => {
    const result: Record<string, IAutoMoviePartAssembly.IRef> = {};
    for (const name of Object.keys(inner[field] ?? {})) result[name] = AutoMovieArchetypePart.ref("drawn", name);
    return result;
  };
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw: { ...draw, unseeded: "midpoint" }, bindings }) },
    joins: {},
    ports: refs("ports"),
    sites: refs("sites"),
    controls: refs("controls"),
    bands: refs("bands"),
  });
}
