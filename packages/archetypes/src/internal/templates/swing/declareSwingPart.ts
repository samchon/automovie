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
import { SWING_CONSTANTS } from "./SWING_CONSTANTS";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type Point = readonly [E, E, E];
type Dir = readonly [number, number, number];
type Matter = AutoMovieArchetypeMatter.Matter;

type Dimension =
  | "pivot" | "clearance" | "seatWidth" | "seatDepth" | "thickness"
  | "chainDiameter" | "grip" | "gripLength" | "sideAllowance"
  | "postDiameter" | "beamDiameter" | "mass" | "seatMass";
type Colored = "frame" | "seat" | "chain";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
  readonly units: Readonly<Record<Dimension, AutoMovieModelUnit>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
}

const DIMENSIONS: readonly Dimension[] = [
  "pivot", "clearance", "seatWidth", "seatDepth", "thickness", "chainDiameter",
  "grip", "gripLength", "sideAllowance", "postDiameter", "beamDiameter", "mass", "seatMass",
];
const LIMITS: Readonly<Record<Dimension, string>> = {
  pivot: "Beam axis height.", clearance: "Seat top clearance above ground.",
  seatWidth: "Seat width.", seatDepth: "Seat depth.", thickness: "Seat thickness.",
  chainDiameter: "Chain diameter.", grip: "Grip height above seat.",
  gripLength: "Chain grip length.", sideAllowance: "Post clearance beside seat.",
  postDiameter: "Post diameter.", beamDiameter: "Beam diameter.",
  mass: "Total swing mass.", seatMass: "Swinging seat and chains mass.",
};
const X = [1, 0, 0] as const;
const Y = [0, 1, 0] as const;
const Z = [0, 0, 1] as const;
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

/** A playground swing on two chains under a fixed posts and crossbeam. */
export function declareSwingPart(params: IInput = {}, data: IData = SWING_CONSTANTS): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const bindings: Record<string, E> = {};
  for (const dimension of DIMENSIONS) bindings[dimension] = params[dimension] ?? data.reference[dimension];
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {};
  for (const dimension of DIMENSIONS) {
    limits[dimension] = AutoMovieArchetypeDraw.limitPositive<Dimension>(data.units[dimension], LIMITS[dimension]);
  }
  const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { clearance: 1, thickness: -1 }, minimum: 0, open: "minimum",
      reason: "The seat hangs clear of the ground.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { pivot: 1, clearance: -1 }, minimum: 0, open: "minimum",
      reason: "The seat hangs below its pivot.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { pivot: 1, beamDiameter: -0.5 }, minimum: 0, open: "minimum",
      reason: "The posts carry the beam.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { sideAllowance: 1, postDiameter: -0.5, chainDiameter: -0.5 }, minimum: 0,
      reason: "The seat and its chains hang between the posts.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { mass: 1, seatMass: -1 }, minimum: 0,
      reason: "The seat is a part of the swing's mass.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { grip: 1, gripLength: -0.5 }, minimum: 0,
      reason: "The bottom of the grip is on the chain above the seat.",
    }),
    AutoMovieArchetypeDraw.constraint<Dimension>({
      terms: { pivot: 1, clearance: -1, grip: -1, gripLength: -0.5 }, minimum: 0,
      reason: "The top of the grip reaches no farther than the pivot.",
    }),
  ];
  const draw: IAutoMovieModelDraw<Dimension> = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "swing",
    units: data.units,
    limits,
    constraints,
  });

  const q = (name: Dimension): E => ({ dimension: name });
  const pivot = q("pivot");
  const clearance = q("clearance");
  const seatWidth = q("seatWidth");
  const seatDepth = q("seatDepth");
  const thickness = q("thickness");
  const chainDiameter = q("chainDiameter");
  const grip = q("grip");
  const gripLength = q("gripLength");
  const sideAllowance = q("sideAllowance");
  const postDiameter = q("postDiameter");
  const beamDiameter = q("beamDiameter");
  const mass = q("mass");
  const seatMass = q("seatMass");

  const halfSeat = half(seatWidth);
  const postX = plus(halfSeat, sideAllowance);
  const beamRadius = half(beamDiameter);
  const postRadius = half(postDiameter);
  const postHeight = minus(pivot, beamRadius);
  const chainRadius = half(chainDiameter);
  const chainLength = minus(pivot, clearance);
  const chainMidY = plus(clearance, half(chainLength));
  const frameMass = minus(mass, seatMass);
  const postMass = scale(frameMass, 0.35);
  const beamMass = scale(frameMass, 0.3);

  const frameMounts: Record<string, IAutoMoviePartPort> = {
    base: basePort(),
    "joint:swing": { frame: facingAt(point(0, pivot, 0), X, Z), accepts: "support" },
    "solid:leftPost": { frame: turnsAt(point(postX, half(postHeight), 0), "y", 0), accepts: "support" },
    "solid:rightPost": { frame: turnsAt(point(scale(postX, -1), half(postHeight), 0), "y", 0), accepts: "support" },
    "solid:beam": { frame: turnsAt(point(0, pivot, 0), "z", -90), accepts: "support" },
  };
  const seatMounts: Record<string, IAutoMoviePartPort> = {
    "joint:swing": { frame: facingAt(point(0, pivot, 0), X, Z), accepts: "base" },
    "solid:seat": { frame: turnsAt(point(0, minus(clearance, half(thickness)), 0), "y", 0), accepts: "support" },
    "solid:leftChainLink": { frame: turnsAt(point(halfSeat, chainMidY, 0), "y", 0), accepts: "support" },
    "solid:rightChainLink": { frame: turnsAt(point(scale(halfSeat, -1), chainMidY, 0), "y", 0), accepts: "support" },
  };
  const seatFrame = turnsAt(point(0, clearance, half(seatDepth)), "y", 0);
  const leftChainFrame = facingAt(point(halfSeat, plus(clearance, grip), 0), MINUS_Z, Y);
  const rightChainFrame = facingAt(point(scale(halfSeat, -1), plus(clearance, grip), 0), MINUS_Z, Y);
  seatMounts.seat = { frame: seatFrame, accepts: "both" };
  seatMounts.leftChain = { frame: leftChainFrame, accepts: "both" };
  seatMounts.rightChain = { frame: rightChainFrame, accepts: "both" };
  const seatSites: Record<string, Site> = {
    seat: AutoMovieArchetypeContact.seat({ frame: seatFrame, width: seatWidth, depth: seatDepth }),
    leftChain: AutoMovieArchetypeContact.grip({ frame: leftChainFrame, length: gripLength, radius: chainRadius }),
    rightChain: AutoMovieArchetypeContact.grip({ frame: rightChainFrame, length: gripLength, radius: chainRadius }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const addLeaf = (member: "frame" | "seat", solid: string, part: IAutoMoviePartLeaf): void => {
    const key = `${member}-${solid}`;
    uses[key] = AutoMovieArchetypePart.use(part);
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

  addLeaf("frame", "leftPost", cylinder(postRadius, postHeight, measured("steel", colors.frame, postMass)));
  addLeaf("frame", "rightPost", cylinder(postRadius, postHeight, measured("steel", colors.frame, postMass)));
  addLeaf("frame", "beam", cylinder(beamRadius, scale(postX, 2), measured("steel", colors.frame, beamMass)));
  addLeaf("seat", "seat", box(seatWidth, thickness, seatDepth, allocated("wood", colors.seat, 2)));
  addLeaf("seat", "leftChainLink", cylinder(chainRadius, chainLength, allocated("steel", colors.chain, 0.5)));
  addLeaf("seat", "rightChainLink", cylinder(chainRadius, chainLength, allocated("steel", colors.chain, 0.5)));

  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frameMounts));
  uses.seat = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(seatMounts, seatSites));
  joins.swing = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("frame", "joint:swing"),
    AutoMovieArchetypePart.ref("seat", "joint:swing"),
    [-90, 90],
  );
  const siteRefs: Record<string, IAutoMoviePartAssembly.IRef> = {
    seat: AutoMovieArchetypePart.ref("seat", "seat"),
    leftChain: AutoMovieArchetypePart.ref("seat", "leftChain"),
    rightChain: AutoMovieArchetypePart.ref("seat", "rightChain"),
  };
  const inner = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...siteRefs },
    sites: siteRefs,
    controls: { swing: { joint: "swing" } },
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sidesAlike",
          across: "x",
          pairs: [["leftChain", "rightChain"]],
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
