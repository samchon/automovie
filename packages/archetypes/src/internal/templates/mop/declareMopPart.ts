import { MOP_REFERENCE } from "./MOP_REFERENCE";
import { MOP_COLORS } from "./MOP_COLORS";
import { MOP_UNITS } from "./MOP_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeMop } from "../../../templates/props/tool/AutoMovieArchetypeMop";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A flat mop with a two-control swivel pad on a two-hand shaft. */
export function declareMopPart(
  params: AutoMovieArchetypeMop.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeMop.REFERENCE = MOP_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeMop.COLORS = MOP_COLORS;
  const units: typeof AutoMovieArchetypeMop.UNITS = MOP_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["width", "length", "shaftDiameter", "upperGripHeight", "lowerGripHeight", "headHeight", "headDepth", "swivel"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) && params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const width: M = params.width ?? reference.width;
  const length: M = params.length ?? reference.length;
  const shaftDiameter: M = params.shaftDiameter ?? reference.shaftDiameter;
  const upperGripHeight: M = params.upperGripHeight ?? reference.upperGripHeight;
  const lowerGripHeight: M = params.lowerGripHeight ?? reference.lowerGripHeight;
  const headHeight: M = params.headHeight ?? 0.03;
  const headDepth: M = params.headDepth ?? 0.12;
  const swivel: M = params.swivel ?? 45;
  const crossHeight: M = 0.025;
  const radius = AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]);
  const pivot = AutoMovieArchetypeMeasure.sum([headHeight, crossHeight]);
  const halfPad = AutoMovieArchetypeMeasure.product([0.5, headHeight]);
  const pivotOffset = AutoMovieArchetypeMeasure.difference(pivot, halfPad);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const tiltFrame = AutoMovieArchetypeLocalFrame.turns([0, pivot, 0], [{ axis: "z", degrees: -90 }]);
  const rollFrame = AutoMovieArchetypeLocalFrame.turns([0, pivot, 0], [{ axis: "x", degrees: 90 }]);
  const padLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter("fabric", colors.pad, 300), shape: { type: "box", width, height: headHeight, depth: headDepth } },
    ports: {
      base: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, pivotOffset, 0], [{ axis: "x", degrees: 90 }]),
        accepts: "both",
      },
    },
    sites: {
      face: AutoMovieArchetypeContact.rest({
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, headHeight]), 0], [{ axis: "x", degrees: 180 }]),
        width,
        depth: headDepth,
      }),
    },
  });
  const padFrame = AutoMovieArchetypePart.frame({
    base: { frame: tiltFrame, accepts: "both" },
    rollMount: { frame: rollFrame, accepts: "support" },
  });
  const padUnit = AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(padFrame),
      pad: AutoMovieArchetypePart.use(padLeaf),
    },
    joins: {
      roll: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("frame", "rollMount"),
        AutoMovieArchetypePart.ref("pad", "base"),
        [AutoMovieArchetypeMeasure.product([-1, swivel]), swivel],
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites: { face: AutoMovieArchetypePart.ref("pad", "face") },
    controls: { roll: { joint: "roll" } },
  });
  const shaftBottom = AutoMovieArchetypeMeasure.sum([pivot, crossHeight]);
  const shaftLength = AutoMovieArchetypeMeasure.difference(length, shaftBottom);
  const shaftLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.shaft, 800),
    stations: [{ y: 0, radius }, { y: shaftLength, radius }],
  });
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([shaftBottom, length])]), 0], [0, 0, -1], [0, 1, 0]),
    length: shaftLength,
    radius,
  });
  const upper = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, upperGripHeight, 0], [0, 0, -1], [0, 1, 0]),
    length: 0.1,
    radius,
  });
  const lower = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, lowerGripHeight, 0], [0, 0, -1], [0, 1, 0]),
    length: 0.1,
    radius,
  });
  const suppliedHandle = params.handle !== undefined;
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = suppliedHandle
    ? {}
    : { grip, upperGrip: upper, lowerGrip: lower };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    tiltMount: { frame: tiltFrame, accepts: "support" },
    shaftMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, shaftBottom, 0], []), accepts: "support" },
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const handleDemand = {
    mount: "base",
    sites: {
      grip: { surface: "point" as const },
      upperGrip: { surface: "point" as const },
      lowerGrip: { surface: "point" as const },
    },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    root: AutoMovieArchetypePart.use(root),
    padUnit: AutoMovieArchetypePart.use(padUnit),
    shaft: params.handle === undefined
      ? AutoMovieArchetypePart.use(shaftLeaf)
      : AutoMovieArchetypePart.use(
          "part" in params.handle ? params.handle.part : params.handle,
          {
            ...("part" in params.handle ? params.handle : {}),
            slot: AutoMovieArchetypePart.slot("part" in params.handle ? params.handle.slot : undefined, handleDemand),
          },
        ),
  };
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins: {
      tilt: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "tiltMount"),
        AutoMovieArchetypePart.ref("padUnit", "base"),
        [AutoMovieArchetypeMeasure.product([-1, swivel]), swivel],
      ),
      shaft: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "shaftMount"),
        AutoMovieArchetypePart.ref("shaft", "base"),
      ),
    },
    controls: {
      tilt: { joint: "tilt" },
      roll: AutoMovieArchetypePart.ref("padUnit", "roll"),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("padUnit", "face"),
      grip: AutoMovieArchetypePart.ref(suppliedHandle ? "shaft" : "root", "grip"),
      upperGrip: AutoMovieArchetypePart.ref(suppliedHandle ? "shaft" : "root", "upperGrip"),
      lowerGrip: AutoMovieArchetypePart.ref(suppliedHandle ? "shaft" : "root", "lowerGrip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "mop", units },
  });
}
