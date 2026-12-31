import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeStairs } from "../../../templates/architecture/AutoMovieArchetypeStairs";
import { STAIRS_CONSTANTS } from "./STAIRS_CONSTANTS";
const { STAIRS_BANDS, STAIRS_BUILD, STAIRS_COLORS, STAIRS_LANDING, STAIRS_OCCUPANCIES, STAIRS_REFERENCE, STAIRS_UNITS } = STAIRS_CONSTANTS;

type Dimension = AutoMovieArchetypeStairs.Dimension | "pitch" | "railVerticalDiameter";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Turn = { readonly out: P; readonly along?: P };

interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly material: string;
  readonly color: string;
  readonly weight: NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["weight"]>;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}

const MOST_COPIES = 0xffff_ffff;
const SOLID_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const ROD_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

/** A straight flight with course-repeated blocks, landing, numbered nosings and optional handrails. */
export function declareStairsPart(input: AutoMovieArchetypeStairs.IPartParams = {}): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const sum = AutoMovieArchetypeMeasure.sum;
  const diff = AutoMovieArchetypeMeasure.difference;

  const statedSteps: number = input.steps ?? STAIRS_REFERENCE.steps;
  const rail: AutoMovieArchetypeStairs.Rail = input.rail ?? STAIRS_REFERENCE.rail;
  const hasRails = rail !== "none";
  const build: AutoMovieArchetypeStairs.IBuild = { ...STAIRS_BUILD, ...input.build };
  const colors = { ...STAIRS_COLORS, ...input.colors };
  const defaultWidth = STAIRS_OCCUPANCIES[input.occupancy ?? "over50"].figures?.width ?? 1.118;

  const riser: M = input.riser ?? (0.102 + 0.178) / 2;
  const tread: M = input.tread ?? STAIRS_REFERENCE.tread;
  const width: M = input.width ?? defaultWidth;
  const landing: M = input.landing ?? AutoMovieArchetypeMeasure.least([width, STAIRS_LANDING]);
  const massKg: M = input.mass ?? STAIRS_REFERENCE.mass;
  const railHeight: M = input.railHeight ?? (0.865 + 0.965) / 2;
  const railDiameter: M = input.railDiameter ?? (0.032 + 0.051) / 2;

  const blocks: M = AutoMovieArchetypeMeasure.greatest([0, diff(statedSteps, 1)]);
  const risers: M = sum([blocks, 1]);
  const halfWidth: M = mul([0.5, width]);
  const fullRise: M = mul([risers, riser]);
  const lastFrontZ: M = mul([blocks, tread]);
  const landingCenterZ: M = sum([lastFrontZ, mul([0.5, landing])]);
  const slant: M = AutoMovieArchetypeMeasure.sqrt(sum([mul([riser, riser]), mul([tread, tread])]));
  const pitch: M = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(riser, tread));
  const railVertical: M = AutoMovieArchetypeMeasure.ratio(railDiameter, AutoMovieArchetypeMeasure.cos(pitch));

  const stepNumber = AutoMovieArchetypeMeasure.quantity<string>("stepNumber");
  const stepTopY: M = mul([stepNumber, riser]);
  const stepPart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "step",
    uses: {
      step: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: { frame: place([0, 0, 0]), accepts: "both" },
        "solid/block": { frame: place([0, mul([0.5, stepTopY]), mul([0.5, tread])]), accepts: "support" },
      })),
      "step/block": AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width, height: stepTopY, depth: tread },
          material: "wood",
          color: colors.steps,
          roughness: 0.8,
          weight: { type: "allocated", share: stepNumber },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: SOLID_DRAWING,
      })),
    },
    joins: {
      "step/block": AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("step", "solid/block"),
        AutoMovieArchetypePart.ref("step/block", "origin"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("step", "base") },
  });

  const nosingFrame = place([0, stepTopY, 0], { out: [0, 1, 0], along: [-1, 0, 0] });
  const nosingSite: Site = AutoMovieArchetypeContact.of({
    frame: nosingFrame,
    shape: { type: "edge", length: width },
  });
  const nosingPart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "edge",
    uses: {
      edge: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(
        {
          base: { frame: place([0, 0, 0]), accepts: "both" },
          step: { frame: nosingFrame, accepts: "support" },
        },
        { step: nosingSite },
      )),
    },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("edge", "base"),
      step: AutoMovieArchetypePart.ref("edge", "step"),
    },
    sites: { step: AutoMovieArchetypePart.ref("edge", "step") },
  });

  const solids: Record<string, ISolid> = {
    landing: {
      material: "wood",
      color: colors.steps,
      shape: { type: "box", width, height: fullRise, depth: landing },
      at: [0, mul([0.5, fullRise]), landingCenterZ],
      weight: { type: "allocated", share: mul([2, risers]) },
      drawing: SOLID_DRAWING,
    },
  };
  const sites: Record<string, Site> = {
    landing: AutoMovieArchetypeContact.of({
      frame: place([0, fullRise, landingCenterZ], { out: [0, 1, 0] }),
      shape: { type: "pad", width, depth: landing },
    }),
  };

  if (hasRails) {
    const radius: M = mul([0.5, railDiameter]);
    const railDrop: M = mul([0.5, railVertical]);
    const lowZ: M = mul([-1, tread]);
    const lowY: M = diff(railHeight, railDrop);
    const highZ: M = lastFrontZ;
    const highY: M = sum([fullRise, lowY]);
    const endZ: M = sum([highZ, build.extension]);
    const postZ: M = AutoMovieArchetypeMeasure.least([endZ, landingCenterZ]);
    const slopedLength: M = mul([risers, slant]);
    const midZ: M = mul([0.5, sum([lowZ, highZ])]);
    const midY: M = mul([0.5, sum([lowY, highY])]);
    const strut = (from: P, to: P): Shape => ({
      type: "strut",
      radius,
      from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } },
      to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } },
    });
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      if (rail !== "both" && rail !== side) continue;
      const x: M = mul([sign, diff(diff(halfWidth, build.clearance), radius)]);
      solids[`rail-${side}`] = { material: "steel", color: colors.rail, shape: strut([x, lowY, lowZ], [x, highY, highZ]), at: [0, 0, 0], weight: { type: "allocated", share: 0.4 }, drawing: ROD_DRAWING };
      solids[`rail-top-${side}`] = { material: "steel", color: colors.rail, shape: strut([x, highY, highZ], [x, highY, endZ]), at: [0, 0, 0], weight: { type: "allocated", share: 0.4 }, drawing: ROD_DRAWING };
      solids[`post-low-${side}`] = { material: "steel", color: colors.rail, shape: strut([x, 0, lowZ], [x, lowY, lowZ]), at: [0, 0, 0], weight: { type: "allocated", share: 0.4 }, drawing: ROD_DRAWING };
      solids[`post-high-${side}`] = { material: "steel", color: colors.rail, shape: strut([x, fullRise, postZ], [x, highY, postZ]), at: [0, 0, 0], weight: { type: "allocated", share: 0.4 }, drawing: ROD_DRAWING };
      sites[`${side}Handrail`] = AutoMovieArchetypeContact.of({
        frame: place([x, midY, midZ], { out: [0, tread, mul([-1, riser])], along: [0, riser, tread] }),
        shape: { type: "grip", length: slopedLength, radius },
      });
    }
  }

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = {
    base: AutoMovieArchetypePart.ref("flight", "base"),
    step: { use: "edges", name: "step", each: "copy" },
  };
  const exportedSites: Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef> = {
    step: { use: "edges", name: "step", each: "copy" },
  };
  for (const [name, site] of Object.entries(sites)) {
    framePorts[name] = { frame: site.frame, accepts: "support" };
    ports[name] = AutoMovieArchetypePart.ref("flight", name);
    exportedSites[name] = AutoMovieArchetypePart.ref("flight", name);
  }
  for (const [name, solid] of Object.entries(solids)) {
    const useName = `flight/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: solid.shape,
        material: solid.material,
        color: solid.color,
        roughness: 0.8,
        weight: solid.weight,
      },
      ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
      ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
    }));
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("flight", `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  }
  uses.flight = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));
  uses.steps = AutoMovieArchetypePart.use(stepPart, {
    course: {
      shape: { type: "line", along: "z", align: "min" },
      count: blocks,
      least: 0,
      spacing: tread,
      first: 1,
      ordinal: "stepNumber",
    },
  });
  uses.edges = AutoMovieArchetypePart.use(nosingPart, {
    course: {
      shape: { type: "line", along: "z", align: "min" },
      count: statedSteps,
      least: 0,
      spacing: tread,
      first: 1,
      ordinal: "stepNumber",
    },
  });

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({
    steps: statedSteps,
    riser: input.riser,
    tread,
    width,
    landing: input.landing,
    mass: massKg,
    railHeight: input.railHeight,
    railDiameter: input.railDiameter,
  })) if (typeof value === "number") numeric[key] = value;

  return AutoMovieArchetypePart.assemble({
    base: "flight",
    draw: AutoMovieArchetypeDraw.draw<Dimension>({
      family: "stairs",
      units: { ...STAIRS_UNITS, pitch: "degrees", railVerticalDiameter: "m" },
      bands: hasRails ? STAIRS_BANDS : { riser: STAIRS_BANDS.riser },
      fixed: numeric,
      limits: {
        steps: AutoMovieArchetypeDraw.limitCount<Dimension>(2, "A flight has at least one step below its landing.", MOST_COPIES),
        tread: AutoMovieArchetypeDraw.limitPositive("m", "A tread has a positive depth."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "A flight has a positive width."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "A positive mass per riser."),
        ...(input.landing === undefined
          ? {}
          : { landing: AutoMovieArchetypeDraw.limitPositive("m", "A positive landing depth.") }),
      },
      laws: {
        ...(hasRails
          ? {
              slant: AutoMovieArchetypeMeasure.distance(["riser", "tread"]),
              pitch: { type: "inclination", rise: "riser", run: "tread" } as const,
              railVerticalDiameter: {
                type: "incline",
                projection: "railDiameter",
                angle: "pitch",
                axis: "along",
              } as const,
            }
          : {}),
        ...(input.landing === undefined
          ? {
              landing: AutoMovieArchetypeMeasure.least([
                AutoMovieArchetypeMeasure.quantity<Dimension>("width"),
                STAIRS_LANDING,
              ]),
            }
          : {}),
      },
    }),
    uses,
    joins,
    ports,
    sites: exportedSites,
    totalKg: mul([risers, massKg]),
    ...(rail === "both"
      ? {
          rig: {
            symmetries: [
              AutoMovieArchetypeLocalFrame.mirrorSides({
                id: "sides",
                across: "x",
                pairs: [["leftHandrail", "rightHandrail"]],
              }),
            ],
          },
        }
      : {}),
  });
}
