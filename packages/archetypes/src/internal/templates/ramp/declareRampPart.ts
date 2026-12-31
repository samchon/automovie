import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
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
import type { AutoMovieArchetypeRamp } from "../../../templates/architecture/AutoMovieArchetypeRamp";
import { RAMP_CONSTANTS } from "./RAMP_CONSTANTS";
const { RAMP_BANDS, RAMP_BUILD, RAMP_COLORS, RAMP_REFERENCE, RAMP_UNITS } = RAMP_CONSTANTS;

type Dimension = AutoMovieArchetypeRamp.Dimension;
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
  readonly share: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}

const RAIL_HEIGHT_BAND = AutoMovieArchetypeDraw.band("m", 0.865, 0.965, {
  type: "several",
  sources: [
    {
      type: "web",
      title: "2010 ADA Standards",
      address: "https://www.access-board.gov/ada/chapter/ch05/",
      reads: "505.4, gripping surface 34 to 38 in (865 to 965 mm) above the nosings",
    },
    {
      type: "web",
      title: "IBC 2021, read in its Illinois adoption",
      address: "https://up.codes/viewer/illinois/ibc-2021/chapter/10/means-of-egress",
      reads: "1014.2",
    },
  ],
});
const RAIL_DIAMETER_BAND = AutoMovieArchetypeDraw.band("m", 0.032, 0.051, {
  type: "web",
  title: "2010 ADA Standards",
  address: "https://www.access-board.gov/ada/chapter/ch05/",
  reads: "505.7.1, circular gripping surface 1-1/4 to 2 in (32 to 51 mm)",
});
const SLOPE_DRAWING = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
const ROD_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
});

function place(at: P, turn?: Turn): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, turn.out, turn.along);
}

function roundRod(length: M, radius: M): Shape {
  return { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] };
}

/** A straight inclined ramp with a level landing and optional handrails. */
export function declareRampPart(input: AutoMovieArchetypeRamp.IPartParams = {}): IAutoMoviePartAssembly {
  const mul = AutoMovieArchetypeMeasure.product;
  const sum = AutoMovieArchetypeMeasure.sum;
  const diff = AutoMovieArchetypeMeasure.difference;
  const rail: AutoMovieArchetypeRamp.Rail = input.rail ?? "both";
  const hasRails = rail !== "none";
  const build: AutoMovieArchetypeRamp.IBuild = { ...RAMP_BUILD, ...input.build };
  const colors = { ...RAMP_COLORS, ...input.colors };

  const slope: M = input.slope ?? (1 / 20 + 1 / 12) / 2;
  const rise: M = input.rise ?? (0.15 + 0.76) / 2;
  const width: M = input.width ?? RAMP_REFERENCE.width;
  const massKg: M = input.mass ?? RAMP_REFERENCE.mass;
  const railHeight: M = input.railHeight ?? (0.865 + 0.965) / 2;
  const railDiameter: M = input.railDiameter ?? (0.032 + 0.051) / 2;

  const run: M = AutoMovieArchetypeMeasure.ratio(rise, slope);
  const length: M = AutoMovieArchetypeMeasure.sqrt(sum([
    AutoMovieArchetypeMeasure.power(run, 2),
    AutoMovieArchetypeMeasure.power(rise, 2),
  ]));
  const halfW: M = mul([0.5, width]);
  const halfRise: M = mul([0.5, rise]);
  const halfRun: M = mul([0.5, run]);
  const halfLanding: M = mul([0.5, build.landing]);
  const normal: P = [0, run, mul([-1, rise])];

  const section = (sign: 1 | -1) => {
    const x: M = mul([sign, halfW]);
    return [{ x, y: 0, z: 0 }, { x, y: 0, z: run }, { x, y: rise, z: run }] as const;
  };
  const solids: Record<string, ISolid> = {
    incline: {
      material: "concrete",
      color: colors.ramp,
      shape: { type: "loft", outer: [section(-1), section(1)] },
      at: [0, 0, 0],
      share: 4,
    },
    landing: {
      material: "concrete",
      color: colors.ramp,
      shape: { type: "box", width, height: rise, depth: build.landing },
      at: [0, halfRise, sum([run, halfLanding])],
      share: 4,
      drawing: SLOPE_DRAWING,
    },
  };
  const sites: Record<string, Site> = {
    slope: AutoMovieArchetypeContact.of({
      frame: place([0, halfRise, halfRun], { out: normal }),
      shape: { type: "pad", width, depth: length },
    }),
    top: AutoMovieArchetypeContact.of({
      frame: place([0, rise, run], { out: [0, 1, 0], along: [-1, 0, 0] }),
      shape: { type: "edge", length: width },
    }),
    landing: AutoMovieArchetypeContact.of({
      frame: place([0, rise, sum([run, halfLanding])], { out: [0, 1, 0] }),
      shape: { type: "pad", width, depth: build.landing },
    }),
  };

  const numeric: Record<string, number> = {};
  for (const [key, value] of Object.entries({
    slope: input.slope,
    rise: input.rise,
    width,
    mass: massKg,
    railHeight: input.railHeight,
    railDiameter: input.railDiameter,
  })) if (typeof value === "number") numeric[key] = value;

  const draw = AutoMovieArchetypeDraw.draw<Dimension>({
    family: "ramp",
    units: RAMP_UNITS,
    bands: {
      ...RAMP_BANDS,
      ...(hasRails ? { railHeight: RAIL_HEIGHT_BAND, railDiameter: RAIL_DIAMETER_BAND } : {}),
    },
    fixed: numeric,
    limits: {
      width: AutoMovieArchetypeDraw.limitPositive("m", "The ramp is clear between its rails."),
      mass: AutoMovieArchetypeDraw.limitPositive("kg", "A positive ramp mass."),
    },
    laws: {
      run: AutoMovieArchetypeMeasure.ratio(
        AutoMovieArchetypeMeasure.quantity<Dimension>("rise"),
        AutoMovieArchetypeMeasure.quantity<Dimension>("slope"),
      ),
      length: AutoMovieArchetypeMeasure.distance(["run", "rise"]),
    },
  });

  const buildBody = (withTotal: boolean): IAutoMoviePartAssembly => {
    const framePorts: Record<string, IAutoMoviePartPort> = {
      base: { frame: place([0, 0, 0]), accepts: "both" },
    };
    const uses: Record<string, IAutoMoviePartUse> = {};
    const joins: Record<string, IAutoMoviePartFixed> = {};
    const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("ramp", "base") };
    const exportedSites: Record<string, IAutoMoviePartRef> = {};
    for (const [name, site] of Object.entries(sites)) {
      framePorts[name] = { frame: site.frame, accepts: "support" };
      ports[name] = AutoMovieArchetypePart.ref("ramp", name);
      exportedSites[name] = AutoMovieArchetypePart.ref("ramp", name);
    }
    for (const [name, solid] of Object.entries(solids)) {
      const useName = `ramp/${name}`;
      framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
      uses[useName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape,
          material: solid.material,
          color: solid.color,
          roughness: 0.8,
          weight: { type: "allocated", share: solid.share },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
      }));
      joins[useName] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("ramp", `solid/${name}`),
        AutoMovieArchetypePart.ref(useName, "origin"),
      );
    }
    uses.ramp = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));
    return AutoMovieArchetypePart.assemble({
      base: "ramp",
      ...(withTotal ? { draw, totalKg: massKg } : {}),
      uses,
      joins,
      ports,
      sites: exportedSites,
    });
  };

  if (!hasRails) return buildBody(true);

  const radius: M = mul([0.5, railDiameter]);
  const negRadius: M = mul([-1, radius]);
  const levelY: M = diff(railHeight, radius);
  const topLevelY: M = sum([rise, levelY]);
  const startZ: M = mul([-1, build.extension]);
  const endZ: M = sum([run, build.extension]);
  const slopeRailFrame = place([0, negRadius, mul([0.5, length])], { out: [0, 1, 0], along: [0, 0, 1] });
  const slopeRailPart: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "mount",
    uses: {
      mount: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: { frame: place([0, 0, 0]), accepts: "base" },
            bar: { frame: place([0, negRadius, 0], { out: [0, 0, 1] }), accepts: "support" },
            rail: { frame: slopeRailFrame, accepts: "support" },
          },
          {
            rail: AutoMovieArchetypeContact.of({
              frame: slopeRailFrame,
              shape: { type: "grip", length, radius },
            }),
          },
        ),
      ),
      bar: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: roundRod(length, radius),
          material: "steel",
          color: colors.rail,
          roughness: 0.8,
          weight: { type: "allocated", share: 0.25 },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        drawing: ROD_DRAWING,
      })),
    },
    joins: {
      bar: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("mount", "bar"),
        AutoMovieArchetypePart.ref("bar", "origin"),
      ),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("mount", "base"),
      rail: AutoMovieArchetypePart.ref("mount", "rail"),
    },
    sites: { rail: AutoMovieArchetypePart.ref("mount", "rail") },
  });

  const railMounts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    ramp: { frame: place([0, 0, 0]), accepts: "support" },
  };
  const railUses: Record<string, IAutoMoviePartUse> = {};
  const railJoins: Record<string, IAutoMoviePartFixed> = {};
  const exportedPorts: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
    slope: AutoMovieArchetypePart.ref("ramp", "slope"),
    top: AutoMovieArchetypePart.ref("ramp", "top"),
    landing: AutoMovieArchetypePart.ref("ramp", "landing"),
  };
  const exportedSites: Record<string, IAutoMoviePartRef> = {
    slope: AutoMovieArchetypePart.ref("ramp", "slope"),
    top: AutoMovieArchetypePart.ref("ramp", "top"),
    landing: AutoMovieArchetypePart.ref("ramp", "landing"),
  };

  for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
    if (rail !== "both" && rail !== side) continue;
    const x: M = mul([sign, sum([halfW, radius])]);
    solids[`rail-foot-${side}`] = {
      shape: roundRod(build.extension, radius), at: [x, levelY, startZ], turn: { out: [0, 0, 1] },
      material: "steel", color: colors.rail, share: 0.25, drawing: ROD_DRAWING,
    };
    solids[`rail-top-${side}`] = {
      shape: roundRod(build.extension, radius), at: [x, topLevelY, run], turn: { out: [0, 0, 1] },
      material: "steel", color: colors.rail, share: 0.25, drawing: ROD_DRAWING,
    };
    solids[`post-low-${side}`] = {
      shape: roundRod(levelY, radius), at: [x, 0, startZ],
      material: "steel", color: colors.rail, share: 0.25, drawing: ROD_DRAWING,
    };
    solids[`post-mid-${side}`] = {
      shape: roundRod(levelY, radius), at: [x, halfRise, halfRun],
      material: "steel", color: colors.rail, share: 0.25, drawing: ROD_DRAWING,
    };
    solids[`post-high-${side}`] = {
      shape: roundRod(topLevelY, radius), at: [x, 0, endZ],
      material: "steel", color: colors.rail, share: 0.25, drawing: ROD_DRAWING,
    };
    const useKey = `rail-${side}`;
    railMounts[useKey] = { frame: place([x, railHeight, 0], { out: normal }), accepts: "support" };
    railUses[useKey] = AutoMovieArchetypePart.use(slopeRailPart);
    railJoins[useKey] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", useKey),
      AutoMovieArchetypePart.ref(useKey, "base"),
    );
    exportedPorts[`${side}Handrail`] = AutoMovieArchetypePart.ref(useKey, "rail");
    exportedSites[`${side}Handrail`] = AutoMovieArchetypePart.ref(useKey, "rail");
  }

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    draw,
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
    uses: {
      frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(railMounts)),
      ramp: AutoMovieArchetypePart.use(buildBody(false)),
      ...railUses,
    },
    joins: {
      ramp: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("frame", "ramp"),
        AutoMovieArchetypePart.ref("ramp", "base"),
      ),
      ...railJoins,
    },
    ports: exportedPorts,
    sites: exportedSites,
    totalKg: massKg,
  });
}
