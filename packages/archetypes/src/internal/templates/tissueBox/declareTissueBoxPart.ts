import { TISSUE_BOX_REFERENCE } from "./TISSUE_BOX_REFERENCE";
import { TISSUE_BOX_COLORS } from "./TISSUE_BOX_COLORS";
import { TISSUE_BOX_UNITS } from "./TISSUE_BOX_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTissueBox } from "../../../templates/props/household/AutoMovieArchetypeTissueBox";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Site = AutoMovieArchetypeContact.Site;
type SolidMatter = Omit<IAutoMoviePartLeaf["element"], "shape">;

const PACKED = { carton: 215, tissue: 160 } as const;

/** A carton with a stack of tissues and the top one standing through its slot. */
export function declareTissueBoxPart(
  params: AutoMovieArchetypeTissueBox.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeTissueBox.REFERENCE = TISSUE_BOX_REFERENCE;
  const colors: typeof AutoMovieArchetypeTissueBox.COLORS = TISSUE_BOX_COLORS;
  const units: typeof AutoMovieArchetypeTissueBox.UNITS = TISSUE_BOX_UNITS;
  const kind = params.kind ?? "rectangular";
  const row = kind === "cube" ? reference.cube : reference.rectangular;
  const sizeOf = (key: string): M | undefined =>
    (params as Readonly<Record<string, M | undefined>>)[key];
  const same: boolean = [
    "length", "width", "side", "height", "wallThickness", "slotLength", "slotWidth",
    "tipHeight", "tipThickness", "stackHeight", "stackGap", "gatherWidth", "fanWidth",
    "fanHeight", "tipWidth", "fanSway", "tipSway",
  ].every((key) => sizeOf(key) === undefined) && params.sheet === undefined;
  const kg = params.kg ?? (same ? row.mass : undefined);
  const length: M = sizeOf("length") ?? sizeOf("side") ?? (kind === "cube" ? reference.cube.side : reference.rectangular.length);
  const width: M = sizeOf("width") ?? sizeOf("side") ?? (kind === "cube" ? reference.cube.side : reference.rectangular.width);
  const height: M = sizeOf("height") ?? row.height;
  const wall: M = sizeOf("wallThickness") ?? row.wallThickness;
  const slotLength: M = sizeOf("slotLength") ?? row.slotLength;
  const slotWidth: M = sizeOf("slotWidth") ?? row.slotWidth;
  const tipHeight: M = sizeOf("tipHeight") ?? row.tipHeight;
  const thin: M = sizeOf("tipThickness") ?? row.tipThickness;
  const stackGap: M = sizeOf("stackGap") ?? wall;
  const lid: M = AutoMovieArchetypeMeasure.difference(height, wall);
  const stack: M = sizeOf("stackHeight")
    ?? AutoMovieArchetypeMeasure.product([0.7, AutoMovieArchetypeMeasure.difference(lid, wall)]);
  const stackTop: M = AutoMovieArchetypeMeasure.sum([wall, stack]);
  const gap: M = AutoMovieArchetypeMeasure.product([
    2,
    AutoMovieArchetypeMeasure.sum([wall, stackGap]),
  ]);
  const heapLength: M = AutoMovieArchetypeMeasure.difference(length, gap);
  const heapWidth: M = AutoMovieArchetypeMeasure.difference(width, gap);
  const gathered: M = sizeOf("gatherWidth")
    ?? AutoMovieArchetypeMeasure.product([0.6, slotLength]);
  const fanned: M = sizeOf("fanWidth")
    ?? AutoMovieArchetypeMeasure.product([0.76, slotLength]);
  const tipWidth: M = sizeOf("tipWidth")
    ?? AutoMovieArchetypeMeasure.product([0.4, slotLength]);
  const tipSway: M = sizeOf("tipSway")
    ?? AutoMovieArchetypeMeasure.product([0.1, slotWidth]);
  const tip: M = AutoMovieArchetypeMeasure.sum([height, tipHeight]);
  const colorsMerged = { ...colors, ...params.colors };
  const matter = (density: number, color: string, allocated: boolean): SolidMatter => ({
    material: "paper",
    color,
    weight: allocated
      ? { type: "allocated" as const }
      : { type: "density" as const, kgPerM3: density },
  });
  const cartonMatter = matter(PACKED.carton, colorsMerged.carton, kg !== undefined);
  const tissueMatter = matter(PACKED.tissue, colorsMerged.tissue, kg !== undefined);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const halfLength = AutoMovieArchetypeMeasure.product([0.5, length]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfWall = AutoMovieArchetypeMeasure.product([0.5, wall]);
  const wallHeight: M = AutoMovieArchetypeMeasure.product([0.5, lid]);
  const sideDepth: M = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, wall]));
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.slide>> = {};
  const box = (name: string, w: M, h: M, d: M, at: readonly [M, M, M], m: SolidMatter): void => {
    ports[`${name}Mount`] = {
      frame: AutoMovieArchetypeLocalFrame.turns(at, []),
      accepts: "support",
    };
    const leaf = AutoMovieArchetypePart.leaf({
      element: { ...m, shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: { frame: identity, accepts: "both" } },
    });
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  box("floor", length, wall, width, [0, halfWall, 0], cartonMatter);
  box("frontWall", length, lid, wall, [0, AutoMovieArchetypeMeasure.sum([wall, wallHeight]), AutoMovieArchetypeMeasure.difference(halfWidth, halfWall)], cartonMatter);
  box("backWall", length, lid, wall, [0, AutoMovieArchetypeMeasure.sum([wall, wallHeight]), AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.difference(halfWidth, halfWall))], cartonMatter);
  box("leftWall", wall, lid, sideDepth, [AutoMovieArchetypeMeasure.difference(halfLength, halfWall), AutoMovieArchetypeMeasure.sum([wall, wallHeight]), 0], cartonMatter);
  box("rightWall", wall, lid, sideDepth, [AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.difference(halfLength, halfWall)), AutoMovieArchetypeMeasure.sum([wall, wallHeight]), 0], cartonMatter);
  const topY = AutoMovieArchetypeMeasure.difference(height, halfWall);
  const stripDepth: M = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(width, slotWidth),
  ]);
  const stripWidth: M = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(length, slotLength),
  ]);
  box("topFront", length, wall, stripDepth, [0, topY, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, slotWidth]), AutoMovieArchetypeMeasure.product([0.5, stripDepth])])], cartonMatter);
  box("topBack", length, wall, stripDepth, [0, topY, AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, slotWidth]), AutoMovieArchetypeMeasure.product([0.5, stripDepth])]))], cartonMatter);
  box("topLeft", stripWidth, wall, slotWidth, [AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, slotLength]), AutoMovieArchetypeMeasure.product([0.5, stripWidth])]), topY, 0], cartonMatter);
  box("topRight", stripWidth, wall, slotWidth, [AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, slotLength]), AutoMovieArchetypeMeasure.product([0.5, stripWidth])])), topY, 0], cartonMatter);
  box("tissueStack", heapLength, stack, heapWidth, [0, AutoMovieArchetypeMeasure.sum([wall, AutoMovieArchetypeMeasure.product([0.5, stack])]), 0], tissueMatter);
  const nextTissueMatter: SolidMatter = {
    material: "paper",
    color: colorsMerged.tissue,
    weight: { type: "drawing" },
  };
  box("nextTissue", fanned, thin, heapWidth, [0, AutoMovieArchetypeMeasure.sum([stackTop, AutoMovieArchetypeMeasure.product([0.5, thin])]), 0], nextTissueMatter);
  const hasSheet = params.sheet !== undefined;
  const fold = (y: M, across: M, sway: M) => {
    const back: M = AutoMovieArchetypeMeasure.difference(sway, AutoMovieArchetypeMeasure.product([0.5, thin]));
    const front: M = AutoMovieArchetypeMeasure.sum([back, thin]);
    const left: M = AutoMovieArchetypeMeasure.product([0.5, across]);
    const right: M = AutoMovieArchetypeMeasure.product([-0.5, across]);
    return [
      { x: right, y, z: back },
      { x: left, y, z: back },
      { x: left, y, z: front },
      { x: right, y, z: front },
    ];
  };
  const tipY: M = hasSheet
    ? AutoMovieArchetypeMeasure.difference(tip, height)
    : AutoMovieArchetypeMeasure.difference(tip, stackTop);
  const tipBase: M = hasSheet ? height : stackTop;
  const tissueTip = params.sheet === undefined
    ? AutoMovieArchetypePart.leaf({
        element: {
          ...tissueMatter,
          shape: {
            type: "loft",
            outer: [
              fold(0, fanned, 0),
              fold(AutoMovieArchetypeMeasure.difference(lid, stackTop), gathered, 0),
              fold(AutoMovieArchetypeMeasure.difference(height, stackTop), gathered, 0),
              fold(
                AutoMovieArchetypeMeasure.difference(
                  AutoMovieArchetypeMeasure.sum([height, AutoMovieArchetypeMeasure.product([0.5, tipHeight])]),
                  stackTop,
                ),
                fanned,
                AutoMovieArchetypeMeasure.product([0.25, slotWidth]),
              ),
              fold(tipY, tipWidth, tipSway),
            ],
          },
        },
        ports: { base: { frame: identity, accepts: "both" } },
        sites: {
          pullTip: AutoMovieArchetypeContact.pad({
            frame: AutoMovieArchetypeLocalFrame.turns([0, tipY, tipSway], []),
            width: tipWidth,
            depth: thin,
          }),
        },
      })
    : AutoMovieArchetypePart.leaf({
        element: {
          ...tissueMatter,
          shape: { type: "box", width: fanned, height: tipHeight, depth: thin },
        },
        ports: { base: { frame: identity, accepts: "both" } },
        sites: {
          pullTip: AutoMovieArchetypeContact.pad({
            frame: AutoMovieArchetypeLocalFrame.turns([0, tipHeight, 0], []),
            width: fanned,
            depth: thin,
          }),
          tissueRoot: AutoMovieArchetypeContact.pad({
            frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
            width: fanned,
            depth: thin,
          }),
        },
        yields: {
          type: "sheet",
          fabric: params.sheet.fabric,
          along: "y",
          source: params.sheet.source,
        },
      });
  const stroke: M = AutoMovieArchetypeMeasure.difference(height, stackTop);
  ports.tipMount = {
    frame: AutoMovieArchetypeLocalFrame.turns([0, tipBase, 0], []),
    accepts: "support",
  };
  const leftGrip = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([halfLength, AutoMovieArchetypeMeasure.product([0.5, height]), 0], [1, 0, 0], [0, 0, 1]),
    width,
    depth: height,
  });
  const rightGrip = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-0.5, length]), AutoMovieArchetypeMeasure.product([0.5, height]), 0], [-1, 0, 0], [0, 0, 1]),
    width,
    depth: height,
  });
  const sites: Record<string, Site> = {
    rest: AutoMovieArchetypeContact.rest({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
      width: length,
      depth: width,
    }),
    leftGrip,
    rightGrip,
    mouth: AutoMovieArchetypeContact.opening({
      frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []),
      width: slotLength,
      height: wall,
      depth: slotWidth,
    }),
  };
  const root = AutoMovieArchetypePart.frame(ports, sites);
  uses.root = AutoMovieArchetypePart.use(root);
  uses.tissueTip = AutoMovieArchetypePart.use(tissueTip);
  joins.tissuePull = AutoMovieArchetypePart.slide(
    AutoMovieArchetypePart.ref("root", "tipMount"),
    AutoMovieArchetypePart.ref("tissueTip", "base"),
    [0, stroke],
  );
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      rest: AutoMovieArchetypePart.ref("root", "rest"),
      leftGrip: AutoMovieArchetypePart.ref("root", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("root", "rightGrip"),
      mouth: AutoMovieArchetypePart.ref("root", "mouth"),
      pullTip: AutoMovieArchetypePart.ref("tissueTip", "pullTip"),
      ...(hasSheet ? { tissueRoot: AutoMovieArchetypePart.ref("tissueTip", "tissueRoot") } : {}),
    },
    controls: { tissuePull: { joint: "tissuePull" } },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: {
      family: "tissueBox",
      units,
      choices: { kind: { value: kind, options: { rectangular: {}, cube: {} } } },
    },
  });
}
