import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;
type Outline = Bind<IAutoMovieModelOutlinePoint>[];
type Kind = "tennis" | "badminton" | "squash" | "tableTennis" | "padel";
type Build = "strung" | "blade" | "core";
type Throat = "split" | "shaft";

const SEGMENTS = 32;
const PADEL_SEGMENTS = 20;

const HEAD_EDGES: Readonly<Record<Build, IAutoMovieModelDrawingFinish.IEdge["stations"]>> = {
  strung: [[0, 0.5], [0.12, 0.2], [0.3, 0.02], [0.42, 0], [0.45, 0.08], [0.55, 0.08], [0.58, 0], [0.7, 0.02], [0.88, 0.2], [1, 0.5]],
  blade: [[0, 0.12], [0.12, 0], [0.88, 0], [1, 0.12]],
  core: [[0, 0.3], [0.05, 0.14], [0.14, 0.04], [0.26, 0], [0.74, 0], [0.86, 0.04], [0.95, 0.14], [1, 0.3]],
};

const HANDLE_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.55, 0], [0.55, 0, 0.05], [0.85, 0, 0.05], [0.96, 0, 0.14], [1, 0, 0.3],
    [1, 1, -0.3], [0.96, 1, -0.14], [0.85, 1, -0.05], [0.55, 1, -0.05], [0.55, 1],
  ],
});

const SPORTS: Readonly<Record<Kind, { readonly build: Build; readonly throat?: Throat; readonly mains?: number; readonly crosses?: number; readonly flats: number }>> = {
  tennis: { build: "strung", throat: "split", mains: 16, crosses: 19, flats: 8 },
  badminton: { build: "strung", throat: "shaft", mains: 22, crosses: 21, flats: 8 },
  squash: { build: "strung", throat: "shaft", mains: 14, crosses: 18, flats: 8 },
  tableTennis: { build: "blade", flats: 24 },
  padel: { build: "core", throat: "shaft", flats: 24 },
};

const FALLBACK: Readonly<Record<Kind, {
  readonly length: number; readonly headWidth: number; readonly headLength: number;
  readonly handleLength: number; readonly gripDiameter: number; readonly thickness: number;
  readonly mass: number; readonly neckRadius: number; readonly rimWidth: number;
  readonly shoulderAngle: number;
}>> = {
  tennis: { length: 0.6858, headWidth: 0.269, headLength: 0.355, handleLength: 0.185, gripDiameter: 0.035, thickness: 0.024, mass: 0.3, neckRadius: 0.009, rimWidth: 0.02, shoulderAngle: 45 },
  badminton: { length: 0.675, headWidth: 0.2, headLength: 0.24, handleLength: 0.2, gripDiameter: 0.027, thickness: 0.008, mass: 0.088, neckRadius: 0.004, rimWidth: 0.01, shoulderAngle: 45 },
  squash: { length: 0.68, headWidth: 0.205, headLength: 0.265, handleLength: 0.19, gripDiameter: 0.032, thickness: 0.02, mass: 0.165, neckRadius: 0.01, rimWidth: 0.011, shoulderAngle: 45 },
  tableTennis: { length: 0.257, headWidth: 0.15, headLength: 0.157, handleLength: 0.1, gripDiameter: 0.026, thickness: 0.012, mass: 0.18, neckRadius: 0.013, rimWidth: 0.01, shoulderAngle: 35 },
  padel: { length: 0.455, headWidth: 0.215, headLength: 0.265, handleLength: 0.15, gripDiameter: 0.032, thickness: 0.038, mass: 0.36, neckRadius: 0.019, rimWidth: 0.015, shoulderAngle: 45 },
};

/** Declare a racket or table tennis bat standing along +Y with hitting face toward +Z. */
export function declareRacketPart(input: {
  readonly kind?: Kind;
  readonly build?: Build;
  readonly throat?: Throat;
  readonly length?: M;
  readonly headWidth?: M;
  readonly headLength?: M;
  readonly handleLength?: M;
  readonly thickness?: M;
  readonly gripDiameter?: M;
  readonly gripCircumference?: M;
  readonly rimWidth?: M;
  readonly neckRadius?: M;
  readonly shoulderAngle?: M;
  readonly stringGauge?: M;
  readonly rubberThickness?: M;
  readonly holePitch?: M;
  readonly holeDiameter?: M;
  readonly mains?: number;
  readonly crosses?: number;
  readonly holeRings?: number;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"handle" | "frame" | "strings" | "throat" | "blade" | "frontRubber" | "backRubber" | "core", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "tennis";
  const sport = SPORTS[kind];
  const build = input.build ?? sport.build;
  const throat: Throat | undefined = build === "blade" ? undefined : (input.throat ?? sport.throat ?? "shaft");
  const fb = FALLBACK[kind];
  const colors = {
    handle: "#2c2f33", throat: "#8a8d91", frame: "#364451", strings: "#c9ccd1",
    blade: "#c9a06a", frontRubber: "#b22222", backRubber: "#1c1c1e", core: "#383f4e",
    ...input.colors,
  };

  const handleLength = input.handleLength ?? fb.handleLength;
  const headWidth = input.headWidth ?? fb.headWidth;
  const headLength = input.headLength ?? fb.headLength;
  const length = input.length ?? (build === "blade" ? AutoMovieArchetypeMeasure.sum([headLength, handleLength]) : fb.length);
  const thickness = input.thickness ?? fb.thickness;
  const gripDiameter = input.gripDiameter ?? (input.gripCircumference !== undefined ? AutoMovieArchetypeMeasure.ratio(input.gripCircumference, Math.PI) : fb.gripDiameter);
  const rimWidth = input.rimWidth ?? fb.rimWidth;
  const neckRadius = input.neckRadius ?? (throat === "shaft" ? AutoMovieArchetypeMeasure.product([0.5, thickness]) : fb.neckRadius);
  const shoulder = input.shoulderAngle ?? fb.shoulderAngle;
  const gauge = input.stringGauge ?? 0.0013;
  const rubber = input.rubberThickness ?? AutoMovieArchetypeMeasure.product([1 / 3, thickness]);
  const pitch = input.holePitch ?? 0.022;
  const holeRadius = AutoMovieArchetypeMeasure.product([0.5, input.holeDiameter ?? 0.011]);
  const mains = input.mains ?? sport.mains ?? 16;
  const crosses = input.crosses ?? sport.crosses ?? 19;
  const holeRings = input.holeRings ?? 3;
  const massKg = input.massKg ?? fb.mass;

  const gripRadius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const radii = { x: AutoMovieArchetypeMeasure.product([0.5, headWidth]), y: AutoMovieArchetypeMeasure.product([0.5, headLength]) };
  const bottom = AutoMovieArchetypeMeasure.product([-1, radii.y]);
  const middle = AutoMovieArchetypeMeasure.difference(length, radii.y);
  const foot = AutoMovieArchetypeMeasure.difference(handleLength, middle);

  const crown: Bind<IAutoMovieModelOutlinePoint> = {
    center: { x: 0, y: 0 }, radii,
    from: AutoMovieArchetypeMeasure.difference(shoulder, 90),
    to: AutoMovieArchetypeMeasure.difference(270, shoulder),
    segments: (3 * SEGMENTS) / 4,
  };
  const oval: Bind<IAutoMovieModelOutlinePoint> = {
    center: { x: 0, y: 0 }, radii, from: 0, to: 360,
    segments: build === "core" ? PADEL_SEGMENTS : SEGMENTS,
  };
  const opening: Bind<IAutoMovieModelOutlinePoint> = {
    center: { x: 0, y: 0 },
    radii: { x: AutoMovieArchetypeMeasure.difference(radii.x, rimWidth), y: AutoMovieArchetypeMeasure.difference(radii.y, rimWidth) },
    from: 0, to: 360, segments: SEGMENTS,
  };
  const armed: Outline = [crown, { x: AutoMovieArchetypeMeasure.product([-1, neckRadius]), y: foot }, { x: neckRadius, y: foot }];
  const fork = AutoMovieArchetypeMeasure.sum([foot, AutoMovieArchetypeMeasure.product([2, rimWidth])]);
  const gap: Outline = [
    {
      center: { x: 0, y: AutoMovieArchetypeMeasure.product([-0.5, rimWidth]) }, radii,
      from: AutoMovieArchetypeMeasure.difference(270, AutoMovieArchetypeMeasure.product([0.5, shoulder])),
      to: AutoMovieArchetypeMeasure.sum([270, AutoMovieArchetypeMeasure.product([0.5, shoulder])]),
      segments: SEGMENTS / 8,
    },
    { x: AutoMovieArchetypeMeasure.product([0.5, neckRadius]), y: fork },
    { x: AutoMovieArchetypeMeasure.product([-0.5, neckRadius]), y: fork },
  ];
  const body: Outline = throat === "split" ? armed : [oval];
  const gaps: Outline[] = throat === "split" ? [gap] : [];
  const headDrawing: NonNullable<IAutoMoviePartLeaf["drawing"]> = {
    type: "finish", unit: "z", bodies: [{ form: { type: "edge", stations: HEAD_EDGES[build] } }],
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: {
      frame: build === "blade" ? AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], []) : identity,
      accepts: "support",
    },
    headMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []), accepts: "support" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    handle: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        material: "composite", color: colors.handle, weight: { type: "allocated" },
        shape: build === "blade"
          ? { type: "box", width: gripDiameter, height: handleLength, depth: AutoMovieArchetypeMeasure.product([0.8, gripDiameter]) }
          : { type: "tube", stations: [{ y: 0, outer: gripRadius }, { y: handleLength, outer: gripRadius }], segments: sport.flats, radii: "face" },
      },
      ports: { base: { frame: identity, accepts: "both" } },
      drawing: HANDLE_DRAWING,
    })),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
  };
  const addHeadPart = (name: string, leaf: IAutoMoviePartLeaf, z: M = 0) => {
    framePorts[`${name}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns([0, middle, z], []), accepts: "support" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  };
  const mkLeaf = (shape: Bind<IAutoMoviePartLeaf.Shape>, material: string, color: string, options?: { opacity?: number; drawing?: IAutoMoviePartLeaf["drawing"]; weight?: Bind<IAutoMoviePartLeaf.Weight> }) =>
    AutoMovieArchetypePart.leaf({
      element: { shape, material, color, weight: options?.weight ?? { type: "allocated" }, ...(options?.opacity === undefined ? {} : { opacity: options.opacity }) },
      ports: { base: { frame: identity, accepts: "both" } },
      ...(options?.drawing === undefined ? {} : { drawing: options.drawing }),
    });

  if (throat === "shaft") {
    const shaftTop = AutoMovieArchetypeMeasure.sum([middle, AutoMovieArchetypeMeasure.sum([bottom, build === "strung" ? AutoMovieArchetypeMeasure.product([0.5, rimWidth]) : neckRadius])]);
    framePorts.throatMount = { frame: identity, accepts: "support" };
    uses.throat = AutoMovieArchetypePart.use(mkLeaf({
      type: "strut", radius: neckRadius, from: { part: null, offset: { y: handleLength } }, to: { part: null, offset: { y: shaftTop } },
    }, "composite", colors.throat));
    joins.throat = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "throatMount"), AutoMovieArchetypePart.ref("throat", "base"));
  }

  if (build === "strung") {
    addHeadPart("head", mkLeaf({ type: "extrusion", outer: body, holes: [[opening], ...gaps], depth: thickness }, "composite", colors.frame, { drawing: headDrawing }));
    addHeadPart("strings", mkLeaf({ type: "extrusion", outer: [opening], depth: AutoMovieArchetypeMeasure.product([2, gauge]) }, "nylon", colors.strings, { opacity: 0 }));
    addHeadPart("twine", mkLeaf({
      type: "pattern",
      rule: {
        type: "strings", width: gauge, depth: gauge, weave: true,
        panel: { outline: [opening] },
        families: [{ along: { x: 0, y: 1 }, gaps: mains + 1 }, { along: { x: 1, y: 0 }, gaps: crosses + 1 }],
      },
    }, "nylon", colors.strings, { weight: { type: "drawing" } }));
  } else if (build === "blade") {
    const wood = AutoMovieArchetypeMeasure.difference(thickness, AutoMovieArchetypeMeasure.product([2, rubber]));
    const sideOffset = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([wood, rubber])]);
    addHeadPart("head", mkLeaf({ type: "extrusion", outer: [crown, { x: AutoMovieArchetypeMeasure.product([-1, gripRadius]), y: bottom }, { x: gripRadius, y: bottom }], depth: wood }, "wood", colors.blade, { drawing: headDrawing }));
    addHeadPart("frontRubber", mkLeaf({ type: "extrusion", outer: [crown], depth: rubber }, "rubber", colors.frontRubber), sideOffset);
    addHeadPart("backRubber", mkLeaf({ type: "extrusion", outer: [crown], depth: rubber }, "rubber", colors.backRubber), AutoMovieArchetypeMeasure.product([-1, sideOffset]));
  } else {
    addHeadPart("head", mkLeaf({ type: "extrusion", outer: body, holes: gaps, holeGrid: { rings: holeRings, pitch, radius: holeRadius, segments: 8 }, depth: thickness }, "composite", colors.core, { drawing: headDrawing }));
  }

  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], [0, 0, -1], [0, 1, 0]),
      length: handleLength, radius: gripRadius,
    }),
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, middle, build === "strung" ? gauge : AutoMovieArchetypeMeasure.product([0.5, thickness])], [0, 0, 1], [1, 0, 0]),
      width: headWidth, depth: headLength,
    }),
    sweetSpot: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []) }),
  };

  if (throat === "split") {
    const jx = AutoMovieArchetypeMeasure.product([radii.y, AutoMovieArchetypeMeasure.sin(shoulder)]);
    const jy = AutoMovieArchetypeMeasure.product([radii.x, AutoMovieArchetypeMeasure.cos(shoulder)]);
    const armBottom = handleLength;
    const armTop = AutoMovieArchetypeMeasure.difference(middle, jx);
    const armRun = AutoMovieArchetypeMeasure.difference(armTop, armBottom);
    const armX = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([neckRadius, jy])]);
    const across = AutoMovieArchetypeMeasure.difference(neckRadius, jy);
    const armLength = AutoMovieArchetypeMeasure.sqrt(AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.power(across, 2), AutoMovieArchetypeMeasure.power(armRun, 2)]));
    sites.throat = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([armX, AutoMovieArchetypeMeasure.sum([armBottom, AutoMovieArchetypeMeasure.product([0.5, armRun])]), 0], [0, 0, -1], [across, armRun, 0]),
      length: armLength,
      radius: AutoMovieArchetypeMeasure.product([0.25, AutoMovieArchetypeMeasure.sum([rimWidth, thickness])]),
    });
  }

  for (const [name, site] of Object.entries(sites))
    framePorts[name] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, sites));
  const siteRefs = Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("frame", name)]));

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), ...siteRefs },
    sites: siteRefs,
    totalKg: massKg,
  });
}
