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
import { ROUNDABOUT_CONSTANTS } from "./ROUNDABOUT_CONSTANTS";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type Point = readonly [E, E, E];
type Dir = readonly [number, number, number];
type Matter = AutoMovieArchetypeMatter.Matter;

type Dimension =
  | "radius" | "height" | "deck" | "spindleRadius" | "inboard" | "barHeight"
  | "barDiameter" | "gripLength" | "barReach" | "mass" | "discMass";
type DrawDimension = Dimension | "bars";
type Colored = "spindle" | "platform" | "bar";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Exclude<Dimension, "barReach">, number>>;
  readonly units: Readonly<Record<Dimension, AutoMovieModelUnit>>;
}
interface IInput extends Readonly<Partial<Record<Exclude<Dimension, "barReach">, E>>> {
  readonly bars?: number;
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
}

const DIMENSIONS: readonly Dimension[] = [
  "radius", "height", "deck", "spindleRadius", "inboard", "barHeight",
  "barDiameter", "gripLength", "barReach", "mass", "discMass",
];
const LIMITS: Readonly<Partial<Record<Dimension, string>>> = {
  radius: "Disc radius.",
  height: "Platform height.",
  deck: "Deck thickness.",
  spindleRadius: "Spindle radius.",
  inboard: "Bar inset from rim.",
  barReach: "The grab bars stand away from the spindle axis.",
  barHeight: "Grab bar height.",
  barDiameter: "Grab bar diameter.",
  gripLength: "Grab grip length.",
  mass: "Total roundabout mass.",
  discMass: "Rotating disc mass.",
};
const X = [1, 0, 0] as const;
const Y = [0, 1, 0] as const;
const Z = [0, 0, 1] as const;

function point(x: E, y: E, z: E): Point { return [x, y, z]; }
function half(value: E): E { return AutoMovieArchetypeMeasure.product([0.5, value]); }
function minus(a: E, b: E): E { return AutoMovieArchetypeMeasure.difference(a, b); }
function by(name: Dimension): IAutoMovieModelDeclaration.IExpression<DrawDimension> { return { dimension: name }; }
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

/** A playground roundabout with a fixed spindle and a turning disc of grab bars. */
export function declareRoundaboutPart(params: IInput = {}, data: IData = ROUNDABOUT_CONSTANTS): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const bars = params.bars ?? 4;
  const bindings: Record<string, E> = { bars };
  for (const dimension of DIMENSIONS) {
    if (dimension === "barReach") continue;
    bindings[dimension] = params[dimension] ?? data.reference[dimension];
  }
  const limits: Partial<Record<DrawDimension, IAutoMovieModelLimit<DrawDimension>>> = {};
  for (const dimension of DIMENSIONS) {
    const reason = LIMITS[dimension];
    if (reason !== undefined) limits[dimension] = AutoMovieArchetypeDraw.limitPositive<DrawDimension>(data.units[dimension], reason);
  }
  limits.bars = AutoMovieArchetypeDraw.limitCount<DrawDimension>(1, "A roundabout has a bar to hold.");
  const constraints: readonly IAutoMovieModelConstraint<DrawDimension>[] = [
    AutoMovieArchetypeDraw.constraint<DrawDimension>({
      terms: { height: 1, deck: -1 }, minimum: 0, open: "minimum",
      reason: "The platform turns above the ground.",
    }),
    AutoMovieArchetypeDraw.constraint<DrawDimension>({
      terms: { radius: 1, spindleRadius: -1 }, minimum: 0,
      reason: "The spindle stands inside the platform.",
    }),
    AutoMovieArchetypeDraw.constraint<DrawDimension>({
      terms: { radius: 1, inboard: -1 }, minimum: 0,
      reason: "The grab bars stand on their own side of the spindle.",
    }),
    AutoMovieArchetypeDraw.constraint<DrawDimension>({
      terms: { barHeight: 1, gripLength: -1 }, minimum: 0,
      reason: "A hand's hold lies on its bar.",
    }),
    AutoMovieArchetypeDraw.constraint<DrawDimension>({
      terms: { mass: 1, discMass: -1 }, minimum: 0,
      reason: "The disc is a part of the roundabout's mass.",
    }),
  ];
  const draw: IAutoMovieModelDraw<DrawDimension> = AutoMovieArchetypeDraw.draw<DrawDimension>({
    family: "roundabout",
    units: { ...data.units, bars: "" },
    laws: {
      barReach: AutoMovieArchetypeMeasure.difference<DrawDimension>(by("radius"), by("inboard")),
    },
    limits,
    constraints,
  });

  const q = (name: Dimension): E => ({ dimension: name });
  const radius = q("radius");
  const height = q("height");
  const deck = q("deck");
  const spindleRadius = q("spindleRadius");
  const barHeight = q("barHeight");
  const barDiameter = q("barDiameter");
  const gripLength = q("gripLength");
  const barReach = q("barReach");
  const mass = q("mass");
  const discMass = q("discMass");
  const spindleHeight = minus(height, deck);
  const barRadius = half(barDiameter);
  const spindleMass = minus(mass, discMass);

  const barUses: Record<string, IAutoMoviePartUse> = {};
  const barJoins: Record<string, Join> = {};
  const barFrames: Record<string, Record<string, IAutoMoviePartPort>> = { body: { base: basePort() } };
  const barSites: Record<string, Record<string, Site>> = { body: {} };
  const barLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...allocated("steel", colors.bar, 0.4),
      shape: { type: "cylinder", radius: barRadius, height: barHeight },
    },
    ports: { base: basePort() },
  });
  barFrames.body!["solid:post"] = { frame: turnsAt(point(0, half(barHeight), barReach), "y", 0), accepts: "support" };
  barUses["body-post"] = AutoMovieArchetypePart.use(barLeaf);
  barJoins["fixed:body-post"] = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("body", "solid:post"),
    AutoMovieArchetypePart.ref("body-post", "base"),
  );
  const barFrame = facingAt(point(0, minus(barHeight, half(gripLength)), barReach), Z, Y);
  const footFrame = turnsAt(point(0, 0, barReach), "y", 0);
  barFrames.body!.bar = { frame: barFrame, accepts: "both" };
  barFrames.body!.foot = { frame: footFrame, accepts: "both" };
  barSites.body!.bar = AutoMovieArchetypeContact.grip({ frame: barFrame, length: gripLength, radius: barRadius });
  barSites.body!.foot = AutoMovieArchetypeContact.round({ frame: footFrame, radius: barRadius });
  barUses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(barFrames.body!, barSites.body));
  const barPart = AutoMovieArchetypePart.assemble({
    base: "body",
    uses: barUses,
    joins: barJoins,
    ports: {
      bar: AutoMovieArchetypePart.ref("body", "bar"),
      foot: AutoMovieArchetypePart.ref("body", "foot"),
    },
    sites: {
      bar: AutoMovieArchetypePart.ref("body", "bar"),
      foot: AutoMovieArchetypePart.ref("body", "foot"),
    },
  });

  const bodyMounts: Record<string, IAutoMoviePartPort> = {
    base: basePort(),
    joint: portAt(facingAt(point(0, height, 0), Y), "support"),
    spindleMount: { frame: turnsAt(point(0, half(spindleHeight), 0), "y", 0), accepts: "support" },
  };
  const discMounts: Record<string, IAutoMoviePartPort> = {
    joint: portAt(facingAt(point(0, 0, 0), Y), "base"),
    platformMount: { frame: turnsAt(point(0, AutoMovieArchetypeMeasure.product([-0.5, deck]), 0), "y", 0), accepts: "support" },
    platform: portAt(facingAt(point(0, 0, 0), Y), "both"),
  };
  const discSites: Record<string, Site> = {
    platform: AutoMovieArchetypeContact.round({ frame: facingAt(point(0, 0, 0), Y), radius }),
  };
  const discAssembly = AutoMovieArchetypePart.assemble({
    base: "disc",
    uses: {
      disc: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(discMounts, discSites)),
      "disc-platform": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...allocated("steel", colors.platform, 6),
          shape: { type: "cylinder", radius, height: deck },
        },
        ports: { base: basePort() },
      })),
      bars: AutoMovieArchetypePart.course(AutoMovieArchetypePart.use(barPart), {
        shape: { type: "circle" },
        count: bars,
        least: 0,
        first: 0,
      }),
    },
    joins: {
      "fixed:disc-platform": AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("disc", "platformMount"),
        AutoMovieArchetypePart.ref("disc-platform", "base"),
      ),
    },
    ports: {
      joint: AutoMovieArchetypePart.ref("disc", "joint"),
      platform: AutoMovieArchetypePart.ref("disc", "platform"),
      bar: { use: "bars", name: "bar", each: "copy" as const },
      foot: { use: "bars", name: "foot", each: "copy" as const },
    },
    sites: {
      platform: AutoMovieArchetypePart.ref("disc", "platform"),
      bar: { use: "bars", name: "bar", each: "copy" as const },
      foot: { use: "bars", name: "foot", each: "copy" as const },
    },
    rig: {
      relations: [{
        type: "apart",
        id: "barsApart",
        a: ["bars"],
        b: ["bars"],
        gap: 0,
      }],
    },
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyMounts)),
    "body-spindle": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...measured("steel", colors.spindle, spindleMass),
        shape: { type: "cylinder", radius: spindleRadius, height: spindleHeight },
      },
      ports: { base: basePort() },
    })),
    disc: AutoMovieArchetypePart.use(discAssembly),
  };
  const joins: Record<string, Join> = {
    "fixed:body-spindle": AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "spindleMount"),
      AutoMovieArchetypePart.ref("body-spindle", "base"),
    ),
    disc: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", "joint"),
      AutoMovieArchetypePart.ref("disc", "joint"),
      "endless",
    ),
  };
  const inner = AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      platform: AutoMovieArchetypePart.ref("disc", "platform"),
      bar: { use: "disc", name: "bar", each: "copy" as const },
      foot: { use: "disc", name: "foot", each: "copy" as const },
    },
    sites: {
      platform: AutoMovieArchetypePart.ref("disc", "platform"),
      bar: { use: "disc", name: "bar", each: "copy" as const },
      foot: { use: "disc", name: "foot", each: "copy" as const },
    },
    controls: { disc: { joint: "disc" } },
    rig: {
      relations: [{
        type: "covered",
        id: "barsStand",
        of: "foot",
        on: "platform",
      }],
    },
    totalKg: mass,
  });
  return wrap(inner, draw, bindings);
}

function portAt(frame: Frame, accepts: IAutoMoviePartPort["accepts"]): IAutoMoviePartPort {
  return { frame, accepts };
}

function wrap<D extends string>(inner: IAutoMoviePartAssembly, draw: IAutoMovieModelDraw<D>, bindings: Readonly<Record<string, E>>): IAutoMoviePartAssembly {
  const refs = (field: "ports" | "sites" | "controls" | "bands"): Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> => {
    const result: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = {};
    for (const [name, entry] of Object.entries(inner[field] ?? {})) {
      result[name] = entry && typeof entry === "object" && "each" in entry && entry.each === "copy"
        ? { use: "drawn", name, each: "copy" }
        : AutoMovieArchetypePart.ref("drawn", name);
    }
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
