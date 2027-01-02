import { BROOM_REFERENCE } from "./BROOM_REFERENCE";
import { BROOM_COLORS } from "./BROOM_COLORS";
import { BROOM_UNITS } from "./BROOM_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeBroom } from "../../../templates/props/tool/AutoMovieArchetypeBroom";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A broom standing on bristles with a two-hand shaft and an optional bristle lean hinge. */
export function declareBroomPart(
  params: AutoMovieArchetypeBroom.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeBroom.REFERENCE = BROOM_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeBroom.COLORS = BROOM_COLORS;
  const units: typeof AutoMovieArchetypeBroom.UNITS = BROOM_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["width", "length", "shaftDiameter", "upperGripHeight", "lowerGripHeight", "headHeight", "headDepth", "bristle", "lean"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) && params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const width: M = params.width ?? reference.width;
  const length: M = params.length ?? reference.length;
  const shaftDiameter: M = params.shaftDiameter ?? reference.shaftDiameter;
  const upperGripHeight: M = params.upperGripHeight ?? reference.upperGripHeight;
  const lowerGripHeight: M = params.lowerGripHeight ?? reference.lowerGripHeight;
  const headHeight: M = params.headHeight ?? 0.04;
  const headDepth: M = params.headDepth ?? 0.05;
  const bristle: M = params.bristle ?? 0.05;
  const radius = AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]);
  const halfBristle = AutoMovieArchetypeMeasure.product([0.5, bristle]);
  const headBottom = AutoMovieArchetypeMeasure.sum([bristle, 0]);
  const shaftBottom = AutoMovieArchetypeMeasure.sum([headBottom, headHeight]);
  const shaftLength = AutoMovieArchetypeMeasure.difference(length, shaftBottom);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated
      ? { type: "allocated" as const }
      : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const leanFrame = AutoMovieArchetypeLocalFrame.turns([0, bristle, 0], [{ axis: "z", degrees: -90 }]);
  const bristleLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter("composite", colors.bristles, 155), shape: { type: "box", width, height: bristle, depth: headDepth } },
    ports: {
      base: {
        frame: AutoMovieArchetypeLocalFrame.turns([0, halfBristle, 0], [{ axis: "z", degrees: -90 }]),
        accepts: "both",
      },
    },
    sites: {
      face: AutoMovieArchetypeContact.rest({
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, bristle]), 0], [{ axis: "x", degrees: 180 }]),
        width,
        depth: headDepth,
      }),
    },
  });
  const headLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter("wood", colors.head, 800), shape: { type: "box", width, height: headHeight, depth: headDepth } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const shaftLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.shaft, 800),
    stations: [
      { y: 0, radius },
      { y: shaftLength, radius },
    ],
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
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    leanMount: { frame: leanFrame, accepts: "support" },
    headMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([bristle, AutoMovieArchetypeMeasure.product([0.5, headHeight])]), 0], []),
      accepts: "support",
    },
    shaftMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, shaftBottom, 0], []), accepts: "support" },
  };
  const asHandleUse = (handle: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    if (!("part" in handle)) {
      return AutoMovieArchetypePart.use(handle, { slot: { demand: { mount: "base" } } });
    }
    const { part, ...rest } = handle;
    return AutoMovieArchetypePart.use(part, {
      ...rest,
      slot: AutoMovieArchetypePart.slot(rest.slot, { mount: "base" }),
    });
  };
  const root = AutoMovieArchetypePart.frame(
    ports,
    params.handle === undefined ? { grip, upperGrip: upper, lowerGrip: lower } : {},
  );
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    root: AutoMovieArchetypePart.use(root),
    bristles: AutoMovieArchetypePart.use(bristleLeaf),
    head: AutoMovieArchetypePart.use(headLeaf),
    shaft: params.handle === undefined
      ? AutoMovieArchetypePart.use(shaftLeaf)
      : asHandleUse(params.handle),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
    shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
  };
  if (params.lean === undefined) {
    joins.bristles = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "leanMount"),
      AutoMovieArchetypePart.ref("bristles", "base"),
    );
  } else {
    const lean: M = params.lean;
    joins.lean = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "leanMount"),
      AutoMovieArchetypePart.ref("bristles", "base"),
      [AutoMovieArchetypeMeasure.product([-1, lean]), lean],
    );
  }
  const gripOwner: string = params.handle === undefined ? "root" : "shaft";
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("bristles", "face"),
      grip: AutoMovieArchetypePart.ref(gripOwner, "grip"),
      upperGrip: AutoMovieArchetypePart.ref(gripOwner, "upperGrip"),
      lowerGrip: AutoMovieArchetypePart.ref(gripOwner, "lowerGrip"),
    },
    ...(params.lean === undefined ? {} : { controls: { lean: { joint: "lean" } } }),
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "broom", units },
  });
}
