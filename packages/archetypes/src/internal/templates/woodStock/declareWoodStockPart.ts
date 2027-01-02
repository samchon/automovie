import { WOOD_STOCK_REFERENCE } from "./WOOD_STOCK_REFERENCE";
import { WOOD_STOCK_COLORS } from "./WOOD_STOCK_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import type { AutoMovieArchetypeWoodStock } from "../../../templates/props/tool/AutoMovieArchetypeWoodStock";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type BoardLimitDim = "length" | "cut" | "hold";

/** Lesser sizes of a sawhorse, as estimated shares of its greater ones. */
const LESSER = { legSpan: 0.8, rungRise: 0.3, rungDiameter: 0.7 } as const;

/** Depth of the line along which a board is cut, metres; an estimate of a saw's kerf. */
const KERF: number = 0.002;

/** Declare a board standing along `X` (with optional parting cut and hold) or a sawhorse. */
export function declareWoodStockPart(
  params: AutoMovieArchetypeWoodStock.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeWoodStock.REFERENCE = WOOD_STOCK_REFERENCE;
  const colors: typeof AutoMovieArchetypeWoodStock.COLORS = WOOD_STOCK_COLORS;
  return params.kind === "sawhorse"
    ? declareSawhorse(params, reference.sawhorse, params.color ?? params.colors?.sawhorse ?? colors.sawhorse)
    : declareBoard(params, reference.board, params.color ?? params.colors?.board ?? colors.board);
}

/** A board measured from its `+X` end; a cut line parts it into `board` and `offcut` across a loose hinge. */
function declareBoard(
  params: AutoMovieArchetypeWoodStock.IBoardPartParams,
  reference: Readonly<Record<AutoMovieArchetypeWoodStock.BoardDimension, number>>,
  color: string,
): IAutoMoviePartAssembly {
  const same: boolean = (["length", "width", "thickness"] as const).every(
    (key) => params[key] === undefined || params[key] === reference[key],
  );
  const length: M = params.length ?? reference.length;
  const width: M = params.width ?? reference.width;
  const thickness: M = params.thickness ?? reference.thickness;
  const { cut, hold } = params;
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const matter = {
    ...(kg === undefined ? AutoMovieArchetypeMatter.weighed("wood") : AutoMovieArchetypeMatter.shared("wood")),
    color,
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const end: M = AutoMovieArchetypeMeasure.product([0.5, length]);
  const line: M = cut === undefined ? end : AutoMovieArchetypeMeasure.difference(end, cut);
  const kept: M = cut === undefined ? length : AutoMovieArchetypeMeasure.difference(length, cut);
  const middle: M = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.sum([line, AutoMovieArchetypeMeasure.product([-1, end])]),
  ]);
  const half: M = AutoMovieArchetypeMeasure.product([0.5, thickness]);

  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    boardMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([middle, half, 0], []), "support"),
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    top: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.turns([middle, thickness, 0], []),
      width: kept,
      depth: width,
    }),
    farEnd: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, end]), half, 0], [-1, 0, 0], [0, 0, 1]),
      width,
      depth: thickness,
    }),
    edge: AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing([middle, half, AutoMovieArchetypeMeasure.product([0.5, width])], [0, 0, 1], [1, 0, 0]),
      length: kept,
    }),
  };

  const boardLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter, shape: { type: "box", width: kept, height: thickness, depth: width } },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    board: AutoMovieArchetypePart.use(boardLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    board: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "boardMount"), AutoMovieArchetypePart.ref("board", "base")),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    top: AutoMovieArchetypePart.ref("root", "top"),
    farEnd: AutoMovieArchetypePart.ref("root", "farEnd"),
    edge: AutoMovieArchetypePart.ref("root", "edge"),
  };
  const groups: IAutoMoviePartAssembly.IGroup[] = [];

  if (cut === undefined) {
    rootSites.measureEnd = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([end, half, 0], [1, 0, 0], [0, 0, 1]),
      width,
      depth: thickness,
    });
    sites.measureEnd = AutoMovieArchetypePart.ref("root", "measureEnd");
    if (hold !== undefined) {
      rootSites.grip = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(end, hold), thickness, 0], [0, 1, 0], [0, 0, 1]),
      });
      sites.grip = AutoMovieArchetypePart.ref("root", "grip");
    }
  } else {
    rootPorts.cutJoint = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([line, half, 0], []), "both");
    rootSites.cutLine = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([line, thickness, 0], [0, 1, 0], [0, 0, 1]),
      width,
      depth: KERF,
    });
    sites.cutLine = AutoMovieArchetypePart.ref("root", "cutLine");
    const offcutFrame = AutoMovieArchetypePart.frame(
      {
        base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
        offcutMount: AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([0.5, cut]), 0, 0], []),
          "support",
        ),
      },
      {
        measureEnd: AutoMovieArchetypeContact.face({
          frame: AutoMovieArchetypeLocalFrame.facing([cut, 0, 0], [1, 0, 0], [0, 0, 1]),
          width,
          depth: thickness,
        }),
      },
    );
    const offcutLeaf = AutoMovieArchetypePart.leaf({
      element: { ...matter, shape: { type: "box", width: cut, height: thickness, depth: width } },
      ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
    });
    uses.cutFrame = AutoMovieArchetypePart.use(offcutFrame);
    uses.offcut = AutoMovieArchetypePart.use(offcutLeaf);
    joins.cut = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", "cutJoint"),
      AutoMovieArchetypePart.ref("cutFrame", "base"),
      [0, 0],
    );
    joins.offcut = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("cutFrame", "offcutMount"),
      AutoMovieArchetypePart.ref("offcut", "base"),
    );
    sites.measureEnd = AutoMovieArchetypePart.ref("cutFrame", "measureEnd");
    if (hold !== undefined) {
      const onOffcut = AutoMovieArchetypeMeasure.gt<never>(cut, hold);
      const count = { name: "grip", value: 1, least: 1, most: 1, reason: "One piece carries the grip." };
      groups.push(
        {
          index: "held",
          count,
          enabled: onOffcut,
          each: {
            childSites: {
              cutFrame: {
                grip: AutoMovieArchetypeContact.point({
                  frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(cut, hold), half, 0], [0, 1, 0], [0, 0, 1]),
                }),
              },
            },
            sites: { grip: AutoMovieArchetypePart.ref("cutFrame", "grip") },
          },
        },
        {
          index: "held",
          count,
          enabled: AutoMovieArchetypeMeasure.difference<never>(1, onOffcut),
          each: {
            childSites: {
              root: {
                grip: AutoMovieArchetypeContact.point({
                  frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(end, hold), thickness, 0], [0, 1, 0], [0, 0, 1]),
                }),
              },
            },
            sites: { grip: AutoMovieArchetypePart.ref("root", "grip") },
          },
        },
      );
    }
  }

  const root = AutoMovieArchetypePart.frame(rootPorts, rootSites);
  const drawOptions = cut === undefined && hold === undefined
    ? undefined
    : {
        bindings: { length },
        draw: AutoMovieArchetypeDraw.draw<BoardLimitDim>({
          family: "woodStock",
          units: { length: "m", cut: "m", hold: "m" },
          fixed: {
            ...(cut === undefined ? {} : { cut }),
            ...(hold === undefined ? {} : { hold }),
          },
          limits: {
            length: AutoMovieArchetypeDraw.limitRange<BoardLimitDim>(
              "m",
              0,
              null,
              "The tape runs along the board.",
              { open: "minimum", required: true },
            ),
            cut: AutoMovieArchetypeDraw.limitRange<BoardLimitDim>(
              "m",
              0,
              "length",
              "The cut leaves wood on both sides.",
              { open: "both" },
            ),
            hold: AutoMovieArchetypeDraw.limitRange<BoardLimitDim>(
              "m",
              0,
              "length",
              "The hand holds the board in from the measured end.",
              { open: "minimum" },
            ),
          },
        }),
      };

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root, drawOptions), ...uses },
    joins,
    ...(groups.length === 0 ? {} : { groups }),
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites,
    ...(cut === undefined ? {} : { rig: { loose: [{ type: "joints", id: "wood", joints: ["cut"] }] } }),
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}

/** A beam along `X` on two pairs of leaning legs, each pair braced by a horizontal rung. */
function declareSawhorse(
  params: AutoMovieArchetypeWoodStock.ISawhorsePartParams,
  reference: AutoMovieArchetypeWoodStock.ISawhorseMeasures,
  color: string,
): IAutoMoviePartAssembly {
  const keys = ["height", "length", "width", "beamDepth", "spread", "legDiameter"] as const;
  const same: boolean = keys.every(
    (key) => params[key] === undefined || params[key] === reference[key],
  ) && params.legSpan === undefined && params.rungRise === undefined && params.rungDiameter === undefined;
  const height: M = params.height ?? reference.height;
  const length: M = params.length ?? reference.length;
  const width: M = params.width ?? reference.width;
  const beamDepth: M = params.beamDepth ?? reference.beamDepth;
  const spread: M = params.spread ?? reference.spread;
  const legDiameter: M = params.legDiameter ?? reference.legDiameter;
  const apart: M = params.legSpan ?? AutoMovieArchetypeMeasure.product([LESSER.legSpan, length]);
  const rise: M = params.rungRise ?? AutoMovieArchetypeMeasure.product([LESSER.rungRise, height]);
  const rungRadius: M = AutoMovieArchetypeMeasure.product([
    0.5,
    params.rungDiameter ?? AutoMovieArchetypeMeasure.product([LESSER.rungDiameter, legDiameter]),
  ]);
  const legRadius: M = AutoMovieArchetypeMeasure.product([0.5, legDiameter]);
  const middle: M = AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, beamDepth]));
  const half: M = AutoMovieArchetypeMeasure.product([0.5, spread]);
  const kg: number | undefined = params.kg ?? (same ? reference.mass : undefined);
  const matter = {
    ...(kg === undefined ? AutoMovieArchetypeMatter.weighed("wood") : AutoMovieArchetypeMatter.shared("wood")),
    color,
  };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const rootPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    beamMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []), "support"),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    beam: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: { ...matter, shape: { type: "box", width: length, height: beamDepth, depth: width } },
        ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
      }),
    ),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {
    beam: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "beamMount"), AutoMovieArchetypePart.ref("beam", "base")),
  };
  for (const [end, sign] of [["Left", 1], ["Right", -1]] as const) {
    const x: M = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.product([0.5, sign]), apart]);
    const beamAnchor = { part: null, offset: { x, y: middle } } as const;
    const foot = (side: 1 | -1) => ({
      part: null,
      offset: { x, z: AutoMovieArchetypeMeasure.product([side, half]) },
      facing: {
        out: {
          x: 0,
          y: middle,
          z: AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.product([-1, side]), half]),
        },
      },
    } as const);
    const front = foot(1);
    const back = foot(-1);
    for (const [face, from] of [["Front", front], ["Back", back]] as const) {
      const name = `leg${end}${face}`;
      rootPorts[`${name}Mount`] = AutoMovieArchetypeLocalFrame.port(identity, "support");
      uses[name] = AutoMovieArchetypePart.use(
        AutoMovieArchetypeBar.between({ matter, radius: legRadius, from, to: beamAnchor, rim: "from" }),
      );
      joins[name] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", `${name}Mount`),
        AutoMovieArchetypePart.ref(name, "base"),
      );
    }
    const rungName = `rung${end}`;
    rootPorts[`${rungName}Mount`] = AutoMovieArchetypeLocalFrame.port(identity, "support");
    uses[rungName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypeBar.between({
        matter,
        radius: rungRadius,
        from: { ...back, reach: { y: rise } },
        to: { ...front, reach: { y: rise } },
      }),
    );
    joins[rungName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${rungName}Mount`),
      AutoMovieArchetypePart.ref(rungName, "base"),
    );
  }
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    top: AutoMovieArchetypeContact.top({
      frame: AutoMovieArchetypeLocalFrame.turns([0, height, 0], []),
      width: length,
      depth: width,
    }),
    beamGrip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, middle, 0], [0, 1, 0], [1, 0, 0]),
      length,
      radius: AutoMovieArchetypeMeasure.product([0.5, width]),
    }),
  };
  const root = AutoMovieArchetypePart.frame(rootPorts, rootSites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      top: AutoMovieArchetypePart.ref("root", "top"),
      beamGrip: AutoMovieArchetypePart.ref("root", "beamGrip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
