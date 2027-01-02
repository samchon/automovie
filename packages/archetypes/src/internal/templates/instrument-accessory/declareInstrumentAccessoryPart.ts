import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
  IAutoMovieSweepSectionSuperellipse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeInstrumentAccessory } from "../../../templates/music/AutoMovieArchetypeInstrumentAccessory";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const EDGE_EXPONENTS = { upperRight: 4, upperLeft: 4, lowerLeft: 4, lowerRight: 4 } as const;
const PAD_EXPONENTS = { upperRight: 3, upperLeft: 3, lowerLeft: 3, lowerRight: 3 } as const;
const DEFAULT_PLECTRUM_OUTLINE = [
  { out: 0.05, up: 0.5 }, { out: 0.16, up: 0.42 }, { out: 0.4, up: 0 },
  { out: 0.5, up: -0.25 }, { out: 0.44, up: -0.41 }, { out: 0.25, up: -0.5 },
] as const;

/** Declares a guitar strap, saxophone strap or plectrum as a composable part. */
export function declareInstrumentAccessoryPart(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams = { kind: "guitarStrap" },
): IAutoMoviePartAssembly {
  if (params.kind === "saxophoneStrap") return declareSaxophoneStrap(params);
  if (params.kind === "plectrum") return declarePlectrum(params);
  return declareGuitarStrap(params);
}

function declareGuitarStrap(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"guitarStrap">,
): IAutoMoviePartAssembly {
  const span: Measure = params.span ?? 0.5;
  const drop: Measure = params.drop ?? 0.45;
  const width: Measure = params.width ?? 0.05;
  const thickness: Measure = params.thickness ?? 0.003;
  const kg: number | undefined = params.kg ?? (params.span === undefined && params.drop === undefined && params.width === undefined && params.thickness === undefined ? 0.12 : undefined);
  const middle: Measure = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const halfWidth: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const across: Measure = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, span]), middle]);
  const up: Measure = AutoMovieArchetypeMeasure.sum([drop, middle]);
  const arch = { center: { x: 0, y: 0 }, radii: { x: across, y: up }, from: 0, to: 180 };
  const section = (
    wShare: number,
    tShare: number,
    exponents: typeof EDGE_EXPONENTS | typeof PAD_EXPONENTS,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieSweepSectionSuperellipse, string> => ({
    type: "superellipse",
    right: AutoMovieArchetypeMeasure.product([wShare, halfWidth]),
    left: AutoMovieArchetypeMeasure.product([wShare, halfWidth]),
    up: AutoMovieArchetypeMeasure.product([tShare, middle]),
    down: AutoMovieArchetypeMeasure.product([tShare, middle]),
    exponents,
  });
  const endTab = section(0.78, 1.25, EDGE_EXPONENTS);
  const tabShoulder = section(0.92, 1.25, EDGE_EXPONENTS);
  const mainBand = section(1, 1, EDGE_EXPONENTS);
  const shoulderPad = section(1, 1.35, PAD_EXPONENTS);
  const downTurn = AutoMovieArchetypeLocalFrame.facing([0, drop, 0], [0, -1, 0], [0, 0, 1]);
  const endSite = (sign: 1 | -1): Site => AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([sign, across]), 0, 0], [0, -1, 0], [0, 0, 1]),
    width,
    depth: thickness,
    material: "leather",
  });
  const shoulderSite: Site = AutoMovieArchetypeContact.pad({ frame: downTurn, width, depth: width, material: "leather" });
  const tailEnd = endSite(-1);
  const heelEnd = endSite(1);
  const linePorts: Record<string, IAutoMoviePartPort> = params.matter === undefined
    ? {}
    : {
        lineTail: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.quaternion([AutoMovieArchetypeMeasure.product([-1, across]), 0, 0], [0, 0, 0, 1]),
          "support",
        ),
        lineHeel: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.quaternion([across, 0, 0], [0, 0, 0, 1]),
          "support",
        ),
      };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
        base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
        "piece:band": AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
        shoulder: AutoMovieArchetypeLocalFrame.port(shoulderSite.frame, "support"),
        tailEnd: AutoMovieArchetypeLocalFrame.port(tailEnd.frame, "support"),
        heelEnd: AutoMovieArchetypeLocalFrame.port(heelEnd.frame, "support"),
        ...linePorts,
      }, { shoulder: shoulderSite, tailEnd, heelEnd })),
      band: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...AutoMovieArchetypeMatter.weighed("leather"),
          shape: { type: "path", section: { width, thickness, across: { x: 0, y: 0, z: 1 } }, points: [arch] },
          weight: kg === undefined ? { type: "density", kgPerM3: 710 } : { type: "allocated", density: 710 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        drawing: AutoMovieArchetypeSketch.sweep<string>({
          spine: { points: [{ ...arch, segments: 4 }], normal: { x: 0, y: 0, z: 1 }, tangents: { start: { x: 0, y: 1, z: 0 }, end: { x: 0, y: -1, z: 0 } } },
          walls: "smooth",
          stations: [
            { at: 0, section: endTab }, { at: 0.08, section: tabShoulder }, { at: 0.14, section: mainBand },
            { at: 0.5, section: shoulderPad }, { at: 0.86, section: mainBand }, { at: 0.92, section: tabShoulder }, { at: 1, section: endTab },
          ],
        }),
      })),
    },
    joins: { band: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:band"), AutoMovieArchetypePart.ref("band", "origin")) },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      shoulder: AutoMovieArchetypePart.ref("body", "shoulder"),
      tailEnd: AutoMovieArchetypePart.ref("body", "tailEnd"),
      heelEnd: AutoMovieArchetypePart.ref("body", "heelEnd"),
    },
    sites: {
      shoulder: AutoMovieArchetypePart.ref("body", "shoulder"),
      tailEnd: AutoMovieArchetypePart.ref("body", "tailEnd"),
      heelEnd: AutoMovieArchetypePart.ref("body", "heelEnd"),
    },
    ...(params.matter === undefined
      ? {}
      : {
          lines: {
            band: {
              from: { at: AutoMovieArchetypePart.ref("body", "lineTail") },
              to: { at: AutoMovieArchetypePart.ref("body", "lineHeel") },
              length: AutoMovieArchetypeMeasure.product([Math.PI, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([across, up])])]),
              section: { width, thickness, across: { x: 0, y: 0, z: 1 } },
              matter: params.matter,
            },
          },
        }),
    rig: { symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "mirror", across: "x", pairs: [["tailEnd", "heelEnd"]] })] },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declareSaxophoneStrap(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"saxophoneStrap">,
): IAutoMoviePartAssembly {
  const neckWidth: Measure = params.neckWidth ?? 0.16;
  const neckDrop: Measure = params.neckDrop ?? 0.26;
  const lead: Measure = params.lead ?? 0.08;
  const cordDiameter: Measure = params.cordDiameter ?? 0.007;
  const hookRadius: Measure = params.hookRadius ?? 0.009;
  const hookMouth: number = params.build?.hookMouth ?? 90;
  const hookWire: number = params.build?.hookWire ?? 0.5;
  const adj = params.build?.adjuster ?? { width: 3, height: 2.5, depth: 1.5 };
  const kg: number | undefined = params.kg ?? (params.build === undefined && params.neckWidth === undefined && params.neckDrop === undefined && params.lead === undefined && params.cordDiameter === undefined && params.hookRadius === undefined ? 0.06 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const cord: Measure = AutoMovieArchetypeMeasure.product([0.5, cordDiameter]);
  const across: Measure = AutoMovieArchetypeMeasure.product([0.5, neckWidth]);
  const down: Measure = AutoMovieArchetypeMeasure.product([0.5, neckDrop]);
  const low: Measure = AutoMovieArchetypeMeasure.sum([cord, AutoMovieArchetypeMeasure.product([2, down])]);
  const end: Measure = AutoMovieArchetypeMeasure.sum([low, lead]);
  const neg = (v: Measure): Measure => AutoMovieArchetypeMeasure.product([-1, v]);
  const wire: Measure = AutoMovieArchetypeMeasure.product([hookWire, cord]);
  const adjW: Measure = AutoMovieArchetypeMeasure.product([adj.width, cordDiameter]);
  const adjH: Measure = AutoMovieArchetypeMeasure.product([adj.height, cordDiameter]);
  const adjD: Measure = AutoMovieArchetypeMeasure.product([adj.depth, cordDiameter]);

  const neckSite: Site = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, neg(cordDiameter), 0], [0, -1, 0], [0, 0, 1]), material: "fabric" });
  const hookSite: Site = AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, neg(AutoMovieArchetypeMeasure.sum([end, hookRadius])), 0], [0, 1, 0], [1, 0, 0]), radius: hookRadius, material: "steel" });
  const adjusterSite: Site = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, neg(low), 0], [0, 0, 1], [0, 1, 0]), length: adjH, radius: AutoMovieArchetypeMeasure.product([0.5, adjD]), material: "plastic" });

  const saxLinePorts: Record<string, IAutoMoviePartPort> = params.matter === undefined
    ? {}
    : {
        lineAdjuster: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, neg(low), 0], [0, 0, 0, 1]), "support"),
        lineHook: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, neg(end), 0], [0, 0, 0, 1]), "support"),
      };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
      "piece:loop": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, neg(AutoMovieArchetypeMeasure.sum([cord, down])), 0], [0, 0, 0, 1]), "support"),
      "piece:lead": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, neg(AutoMovieArchetypeMeasure.sum([low, AutoMovieArchetypeMeasure.product([0.5, lead])])), 0], [0, 0, 0, 1]), "support"),
      "piece:adjuster": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, neg(low), 0], [0, 0, 0, 1]), "support"),
      "piece:hook": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, neg(AutoMovieArchetypeMeasure.sum([end, hookRadius])), 0], [0, 0, 1], [0, 1, 0]), "support"),
      neck: AutoMovieArchetypeLocalFrame.port(neckSite.frame, "support"),
      hook: AutoMovieArchetypeLocalFrame.port(hookSite.frame, "support"),
      adjuster: AutoMovieArchetypeLocalFrame.port(adjusterSite.frame, "support"),
      ...saxLinePorts,
    }, { neck: neckSite, hook: hookSite, adjuster: adjusterSite })),
    loop: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.weighed("fabric"), shape: { type: "path", points: [{ center: { x: 0, y: 0 }, radii: { x: across, y: down }, from: 0, to: 360 }], radius: cord, closed: true, round: true }, weight: w(1569) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    lead: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.weighed("fabric"), shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, lead]), outer: cord, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, lead]), outer: cord, inner: 0 }] }, weight: w(1569) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    adjuster: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.weighed("plastic"), shape: { type: "box", width: adjW, height: adjH, depth: adjD }, weight: w(1200) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    hook: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.weighed("steel"), shape: { type: "torus", radius: hookRadius, tube: wire, arc: { from: 0, to: AutoMovieArchetypeMeasure.difference(360, hookMouth) } }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
  };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins: {
      loop: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:loop"), AutoMovieArchetypePart.ref("loop", "origin")),
      lead: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:lead"), AutoMovieArchetypePart.ref("lead", "origin")),
      adjuster: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:adjuster"), AutoMovieArchetypePart.ref("adjuster", "origin")),
      hook: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:hook"), AutoMovieArchetypePart.ref("hook", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      neck: AutoMovieArchetypePart.ref("body", "neck"),
      hook: AutoMovieArchetypePart.ref("body", "hook"),
      adjuster: AutoMovieArchetypePart.ref("body", "adjuster"),
    },
    sites: {
      neck: AutoMovieArchetypePart.ref("body", "neck"),
      hook: AutoMovieArchetypePart.ref("body", "hook"),
      adjuster: AutoMovieArchetypePart.ref("body", "adjuster"),
    },
    ...(params.matter === undefined
      ? {}
      : {
          lines: {
            lead: {
              from: { at: AutoMovieArchetypePart.ref("body", "lineAdjuster") },
              to: { at: AutoMovieArchetypePart.ref("body", "lineHook") },
              length: lead,
              radius: cord,
              matter: params.matter,
            },
          },
        }),
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

function declarePlectrum(
  params: AutoMovieArchetypeInstrumentAccessory.IPartParams<"plectrum">,
): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 0.03;
  const width: Measure = params.width ?? 0.025;
  const thickness: Measure = params.thickness ?? 0.0008;
  const outline = params.build?.outline ?? DEFAULT_PLECTRUM_OUTLINE;
  const pick = params.build?.pick ?? { up: -0.25, wide: 0.5 };
  const kg: number | undefined = params.kg ?? (params.build === undefined && params.length === undefined && params.width === undefined && params.thickness === undefined ? 0.0005 : undefined);
  const middle: Measure = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const corner = (side: 1 | -1) => (pt: AutoMovieArchetypeInstrumentAccessory.IEdgePoint) => ({
    x: AutoMovieArchetypeMeasure.product([side, pt.out, width]),
    y: AutoMovieArchetypeMeasure.product([pt.up, length]),
  });
  const points = [...outline.map(corner(1)), ...[...outline].reverse().map(corner(-1))];
  const pickSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, middle, AutoMovieArchetypeMeasure.product([pick.up, length])], [0, 0, -1], [1, 0, 0]),
    length: AutoMovieArchetypeMeasure.product([pick.wide, width]),
    radius: middle,
    material: "plastic",
  });
  const tipSite: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, middle, AutoMovieArchetypeMeasure.product([0.5, length])], [0, 0, 1], [1, 0, 0]),
    material: "plastic",
  });
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    "piece:plate": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, middle, 0], [0, 0, 1], [1, 0, 0]), "support"),
    pick: AutoMovieArchetypeLocalFrame.port(pickSite.frame, "support"),
    pickTip: AutoMovieArchetypeLocalFrame.port(tipSite.frame, "support"),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
    pick: AutoMovieArchetypePart.ref("body", "pick"),
    pickTip: AutoMovieArchetypePart.ref("body", "pickTip"),
  };
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, { pick: pickSite, pickTip: tipSite })),
      plate: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...AutoMovieArchetypeMatter.weighed("plastic"),
          shape: { type: "extrusion", outer: points, depth: thickness },
          weight: kg === undefined ? { type: "density", kgPerM3: 1209 } : { type: "allocated", density: 1209 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        drawing: AutoMovieArchetypeSketch.sweep<string>({
          spine: { points: [{ x: 0, y: 0, z: AutoMovieArchetypeMeasure.product([-1, middle]) }, { x: 0, y: 0, z: middle }], normal: { x: 1, y: 0, z: 0 } },
          walls: "smooth",
          stations: [{ at: 0, section: { type: "polygon", points } }, { at: 1, section: { type: "polygon", points } }],
          scale: [{ at: 0, value: 0.94 }, { at: 0.2, value: 1 }, { at: 0.8, value: 1 }, { at: 1, value: 0.94 }],
        }),
      })),
    },
    joins: { plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:plate"), AutoMovieArchetypePart.ref("plate", "origin")) },
    ports,
    sites: { pick: AutoMovieArchetypePart.ref("body", "pick"), pickTip: AutoMovieArchetypePart.ref("body", "pickTip") },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
