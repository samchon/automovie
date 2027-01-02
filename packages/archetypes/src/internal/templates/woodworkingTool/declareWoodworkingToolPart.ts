import { WOODWORKING_TOOL_REFERENCE } from "./WOODWORKING_TOOL_REFERENCE";
import { WOODWORKING_TOOL_COLORS } from "./WOODWORKING_TOOL_COLORS";
import { WOODWORKING_TOOL_UNITS } from "./WOODWORKING_TOOL_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeWoodworkingTool } from "../../../templates/props/tool/AutoMovieArchetypeWoodworkingTool";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type MeasureKey = Exclude<AutoMovieArchetypeWoodworkingTool.Dimension, "mass" | "leaves">;

/** Sanding block, counted sliding-leaf measuring tape with lock button, and chisel with ferrule and neck. */
export function declareWoodworkingToolPart(
  params: AutoMovieArchetypeWoodworkingTool.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeWoodworkingTool.REFERENCE = WOODWORKING_TOOL_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeWoodworkingTool.COLORS = WOODWORKING_TOOL_COLORS;
  const units: typeof AutoMovieArchetypeWoodworkingTool.UNITS = WOODWORKING_TOOL_UNITS;
  const kind: AutoMovieArchetypeWoodworkingTool.Kind = params.kind ?? "sandingBlock";
  const row: Readonly<Record<string, number>> = reference[kind];
  const colors = { ...colorsInput, ...params.colors };
  const get = (key: MeasureKey): M => params[key] ?? row[key] ?? 0;
  const same =
    (Object.keys(row) as (keyof typeof row)[]).every((key) => {
      if (key === "mass" || key === "leaves") return true;
      return params[key as MeasureKey] === undefined;
    }) &&
    params.build === undefined &&
    params.colors === undefined &&
    params.handle === undefined;
  const kg: number | undefined = params.kg ?? (same ? row.mass : undefined);
  const allocated = kg !== undefined;
  const matter = (name: string, color: string, density: number) => ({
    material: name,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const alongZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const ports: Record<string, IAutoMoviePartPort> = { base: { frame: identity, accepts: "both" } };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {};
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [];

  const attach = (
    name: string,
    leaf: ReturnType<typeof AutoMovieArchetypePart.leaf>,
    at: ReturnType<typeof AutoMovieArchetypeLocalFrame.turns>,
  ): void => {
    ports[`${name}Mount`] = { frame: at, accepts: "support" };
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };

  const fixed: Partial<Record<AutoMovieArchetypeWoodworkingTool.Dimension, number>> = {};
  const putFixed = (key: MeasureKey, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  const tapeBuild = {
    back: params.build?.back ?? [],
    button: {
      slot: params.build?.button?.slot ?? 1,
      width: params.build?.button?.width ?? 0.4,
      topWidth: params.build?.button?.topWidth ?? 0.5,
      topLength: params.build?.button?.topLength ?? 0.8,
      edge: params.build?.button?.edge ?? 0.1,
    },
  };
  const chiselBuild = {
    butt: params.build?.butt ?? 0.1,
    waist: params.build?.waist ?? 0.4,
  };

  if (kind === "sandingBlock") {
    const blockLength = get("blockLength");
    const blockWidth = get("blockWidth");
    const blockHeight = get("blockHeight");
    const sheetThickness = get("sheetThickness");
    const topInset: M | undefined = params.topInset;
    const cornerCut: M | undefined = params.cornerCut;
    const sheetRise: M | undefined = params.sheetRise;
    putFixed("topInset", topInset);
    putFixed("cornerCut", cornerCut);
    putFixed("sheetRise", sheetRise);
    const blockY = AutoMovieArchetypeMeasure.sum([sheetThickness, AutoMovieArchetypeMeasure.product([0.5, blockHeight])]);
    const halfLen = AutoMovieArchetypeMeasure.product([0.5, blockLength]);
    const halfWid = AutoMovieArchetypeMeasure.product([0.5, blockWidth]);
    const topHalfLen = topInset === undefined ? halfLen : AutoMovieArchetypeMeasure.difference(halfLen, topInset);
    const topHalfWid = topInset === undefined ? halfWid : AutoMovieArchetypeMeasure.difference(halfWid, topInset);
    const rectOutline = (hx: M, hz: M): AutoMovieArchetypeSketch.ISection["outline"] => [
      { point: [AutoMovieArchetypeMeasure.product([-1, hx]), AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
      { point: [hx, AutoMovieArchetypeMeasure.product([-1, hz])], corner: true },
      { point: [hx, hz], corner: true },
      { point: [AutoMovieArchetypeMeasure.product([-1, hx]), hz], corner: true },
    ];
    const blockDrawing =
      topInset !== undefined
        ? AutoMovieArchetypeSketch.loft<string>([
            AutoMovieArchetypeSketch.section<string>(AutoMovieArchetypeMeasure.product([-0.5, blockHeight]), rectOutline(halfLen, halfWid)),
            AutoMovieArchetypeSketch.section<string>(AutoMovieArchetypeMeasure.product([0.5, blockHeight]), rectOutline(topHalfLen, topHalfWid)),
          ])
        : cornerCut !== undefined
          ? AutoMovieArchetypeFinish.eased({ edge: cornerCut })
          : undefined;
    attach(
      "block",
      AutoMovieArchetypePart.leaf({
        element: { ...matter("wood", colors.block, 800), shape: { type: "box", width: blockLength, height: blockHeight, depth: blockWidth } },
        ports: { base: { frame: identity, accepts: "both" } },
        ...(blockDrawing === undefined ? {} : { drawing: blockDrawing }),
      }),
      AutoMovieArchetypeLocalFrame.turns([0, blockY, 0], []),
    );
    attach(
      "sheet",
      AutoMovieArchetypePart.leaf({
        element: { ...matter("composite", colors.sheet, 1200), shape: { type: "box", width: blockLength, height: sheetThickness, depth: blockWidth } },
        ports: { base: { frame: identity, accepts: "both" } },
        ...(sheetRise === undefined ? {} : { drawing: AutoMovieArchetypeFinish.eased({ edge: sheetRise }) }),
      }),
      AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, sheetThickness]), 0], []),
    );
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([sheetThickness, blockHeight]), 0], [0, 1, 0], [1, 0, 0]),
      length: blockLength,
      radius: AutoMovieArchetypeMeasure.product([0.5, blockWidth]),
    });
    sites.gritFace = AutoMovieArchetypeContact.rest({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
      width: blockLength,
      depth: blockWidth,
    });
  } else if (kind === "measuringTape") {
    const caseLength = get("caseLength");
    const caseWidth = get("caseWidth");
    const caseHeight = get("caseHeight");
    const leafLength = get("leafLength");
    const bladeWidth = get("bladeWidth");
    const bladeThickness = get("bladeThickness");
    const travel = get("travel");
    const lockTravel = get("lockTravel");
    const caseWall = params.caseWall;
    const cornerLength = params.cornerLength;
    const cornerHeight = params.cornerHeight;
    const bladeCurve = params.bladeCurve;
    const hookDrop = params.hookDrop;
    const hookThickness = params.hookThickness;
    const lockPlace = params.lockPlace;
    const lockLength: M = params.lockLength ?? 0.02;
    const buttonRise: M = params.buttonRise ?? 0.005;
    putFixed("caseWall", caseWall);
    putFixed("cornerLength", cornerLength);
    putFixed("cornerHeight", cornerHeight);
    putFixed("bladeCurve", bladeCurve);
    putFixed("hookDrop", hookDrop);
    putFixed("hookThickness", hookThickness);
    putFixed("lockPlace", lockPlace);
    putFixed("lockLength", params.lockLength);
    putFixed("buttonRise", params.buttonRise);
    const rawLeaves: number = params.leaves ?? reference.measuringTape.leaves;
    fixed.leaves = rawLeaves;
    // Compiler builds no blade leaves when leaves count violates draw.limits.leaves.
    const leafCount =
      typeof rawLeaves === "number" && rawLeaves >= 1 && rawLeaves <= 64 && rawLeaves % 1 === 0
        ? rawLeaves
        : 0;
    const caseY = AutoMovieArchetypeMeasure.product([0.5, caseHeight]);
    const caseEdge = cornerLength ?? cornerHeight;
    attach(
      "case",
      AutoMovieArchetypePart.leaf({
        element: { ...matter("plastic", colors.case, 1050), shape: { type: "box", width: caseWidth, height: caseHeight, depth: caseLength } },
        ports: { base: { frame: identity, accepts: "both" } },
        ...(caseEdge === undefined && tapeBuild.back.length === 0
          ? {}
          : { drawing: AutoMovieArchetypeFinish.eased({ edge: caseEdge ?? 0.002 }) }),
      }),
      AutoMovieArchetypeLocalFrame.turns([0, caseY, 0], []),
    );
    const bladeLeaf = AutoMovieArchetypePart.leaf({
      element: { ...matter("steel", colors.tape, 7850), shape: { type: "box", width: bladeWidth, height: bladeThickness, depth: leafLength } },
      ports: { base: { frame: alongZ, accepts: "both" } },
      ...(bladeCurve === undefined ? {} : { drawing: AutoMovieArchetypeFinish.eased({ edge: bladeCurve }) }),
    });
    const bladeStart = AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([0.5, caseLength]),
      AutoMovieArchetypeMeasure.product([0.5, leafLength]),
    ]);
    for (let i = 0; i < leafCount; ++i) {
      const id = `leaf${i}`;
      ports[`${id}Mount`] = {
        frame: AutoMovieArchetypeLocalFrame.turns([0, caseY, bladeStart], [{ axis: "x", degrees: 90 }]),
        accepts: "support",
      };
      uses[id] = AutoMovieArchetypePart.use(bladeLeaf);
      const share = (i + 1) / leafCount;
      if (i === 0) {
        joins.bladeExtension = AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("root", `${id}Mount`),
          AutoMovieArchetypePart.ref(id, "base"),
          [0, travel],
        );
        controls.bladeExtension = { joint: "bladeExtension" };
      } else {
        joins[id] = AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("root", `${id}Mount`),
          AutoMovieArchetypePart.ref(id, "base"),
          [0, AutoMovieArchetypeMeasure.product([share, travel])],
          { drive: "follower" },
        );
        couplings.push(
          AutoMovieArchetypeCoupling.follow(
            { id: `${id}Follows`, leader: "bladeExtension", follower: id },
            share,
          ),
        );
      }
    }
    const buttonWidth: M = AutoMovieArchetypeMeasure.product([tapeBuild.button.width, caseWidth]);
    const buttonDepth: M = AutoMovieArchetypeMeasure.product([tapeBuild.button.slot, lockLength]);
    const buttonPadWidth: M = AutoMovieArchetypeMeasure.product([tapeBuild.button.topWidth, buttonWidth]);
    const buttonPadDepth: M = AutoMovieArchetypeMeasure.product([tapeBuild.button.topLength, buttonDepth]);
    const buttonZ: M =
      lockPlace === undefined
        ? AutoMovieArchetypeMeasure.product([0.5, caseLength])
        : AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, caseLength]), lockPlace);
    const buttonLeaf = AutoMovieArchetypePart.leaf({
      element: { ...matter("plastic", colors.button, 1050), shape: { type: "box", width: buttonWidth, height: buttonRise, depth: buttonDepth } },
      ports: { base: { frame: alongZ, accepts: "both" } },
      drawing: AutoMovieArchetypeFinish.eased({ edge: tapeBuild.button.edge }),
    });
    ports.buttonMount = {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.sum([caseHeight, AutoMovieArchetypeMeasure.product([0.5, buttonRise])]), buttonZ],
        [{ axis: "x", degrees: 90 }],
      ),
      accepts: "support",
    };
    uses.button = AutoMovieArchetypePart.use(buttonLeaf);
    joins.bladeLock = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("root", "buttonMount"),
      AutoMovieArchetypePart.ref("button", "base"),
      [0, lockTravel],
    );
    sites.caseGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, caseWidth]), caseY, 0], [1, 0, 0], [0, 0, 1]),
      length: caseHeight,
      radius: AutoMovieArchetypeMeasure.product([0.5, caseLength]),
    });
    sites.bladeLockPush = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([caseHeight, buttonRise]), buttonZ], []),
      width: buttonPadWidth,
      depth: buttonPadDepth,
    });
    sites.hookTip = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, hookDrop === undefined ? caseY : AutoMovieArchetypeMeasure.difference(caseY, AutoMovieArchetypeMeasure.product([0.5, hookDrop])), AutoMovieArchetypeMeasure.sum([caseLength, leafLength])],
        [0, 0, -1],
        [1, 0, 0],
      ),
      width: bladeWidth,
      depth: hookThickness ?? bladeThickness,
    });
    controls.bladeLock = { joint: "bladeLock" };
  } else {
    const handleLength = get("handleLength");
    const handleDiameter = get("handleDiameter");
    const buttDiameter: M = params.buttDiameter ?? handleDiameter;
    const waistDiameter: M = params.waistDiameter ?? handleDiameter;
    const ferruleLength = get("ferruleLength");
    const ferruleDiameter = get("ferruleDiameter");
    const neckDiameter = get("neckDiameter");
    const neckLength = get("neckLength");
    const shoulderLength = params.shoulderLength;
    const bladeLength = get("bladeLength");
    const bladeWidth = get("bladeWidth");
    const bladeThickness = get("bladeThickness");
    const bevelLength = params.bevelLength;
    putFixed("buttDiameter", params.buttDiameter);
    putFixed("waistDiameter", params.waistDiameter);
    putFixed("shoulderLength", shoulderLength);
    putFixed("bevelLength", bevelLength);
    attach(
      "handle",
      AutoMovieArchetypeTurned.solid({
        matter: matter("wood", colors.handle, 800),
        stations: [
          { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, buttDiameter]) },
          { y: AutoMovieArchetypeMeasure.product([chiselBuild.butt, handleLength]), radius: AutoMovieArchetypeMeasure.product([0.5, handleDiameter]) },
          { y: AutoMovieArchetypeMeasure.product([chiselBuild.waist, handleLength]), radius: AutoMovieArchetypeMeasure.product([0.5, waistDiameter]) },
          { y: handleLength, radius: AutoMovieArchetypeMeasure.product([0.5, handleDiameter]) },
        ],
      }),
      identity,
    );
    attach(
      "ferrule",
      AutoMovieArchetypeTurned.solid({
        matter: matter("steel", colors.ferrule, 7850),
        stations: [
          { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, ferruleDiameter]) },
          { y: ferruleLength, radius: AutoMovieArchetypeMeasure.product([0.5, ferruleDiameter]) },
        ],
      }),
      AutoMovieArchetypeLocalFrame.turns([0, handleLength, 0], []),
    );
    const neckY = AutoMovieArchetypeMeasure.sum([handleLength, ferruleLength]);
    attach(
      "neck",
      AutoMovieArchetypeTurned.solid({
        matter: matter("steel", colors.blade, 7850),
        stations: [
          { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, neckDiameter]) },
          { y: neckLength, radius: AutoMovieArchetypeMeasure.product([0.5, neckDiameter]) },
        ],
      }),
      AutoMovieArchetypeLocalFrame.turns([0, neckY, 0], []),
    );
    const bladeBase =
      shoulderLength === undefined
        ? AutoMovieArchetypeMeasure.sum([neckY, neckLength])
        : AutoMovieArchetypeMeasure.sum([neckY, neckLength, shoulderLength]);
    attach(
      "blade",
      AutoMovieArchetypePart.leaf({
        element: { ...matter("steel", colors.blade, 7850), shape: { type: "box", width: bladeWidth, height: bladeLength, depth: bladeThickness } },
        ports: { base: { frame: identity, accepts: "both" } },
        ...(bevelLength === undefined ? {} : { drawing: AutoMovieArchetypeFinish.eased({ edge: bevelLength }) }),
      }),
      AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([bladeBase, AutoMovieArchetypeMeasure.product([0.5, bladeLength])]), 0], []),
    );
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], [0, 0, -1], [0, 1, 0]),
      length: handleLength,
      radius: AutoMovieArchetypeMeasure.product([0.5, handleDiameter]),
    });
    sites.strikeButt = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
      radius: AutoMovieArchetypeMeasure.product([0.5, handleDiameter]),
    });
    sites.bladeEdge = AutoMovieArchetypeContact.edge({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([bladeBase, bladeLength]), 0], [0, 1, 0], [0, 0, 1]),
      length: bladeWidth,
    });
  }
  const root = AutoMovieArchetypePart.frame(ports, sites);
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    controls,
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: Object.fromEntries(Object.keys(sites).map((name) => [name, AutoMovieArchetypePart.ref("root", name)])),
    ...(couplings.length === 0 ? {} : { rig: { couplings } }),
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "woodworkingTool",
      units,
      fixed,
      choices: {
        kind: {
          value: kind,
          options: { sandingBlock: {}, measuringTape: {}, chisel: {} },
        },
      },
      limits: kind === "measuringTape" ? {
        leaves: AutoMovieArchetypeDraw.limitCount<"leaves">(1, "A measuring tape needs between 1 and 64 leaves.", 64),
      } : {},
    }),
  });
}
