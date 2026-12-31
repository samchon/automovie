import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;
type Pt = readonly [M, M, M];

const welted = (axis: AutoMovieArchetypeFinish.Axis) =>
  AutoMovieArchetypeFinish.edged({
    along: axis,
    unit: axis,
    corner: 0.6,
    stations: [[0, 0.5], [0.12, 0.2], [0.35, 0.03], [0.5, 0], [0.65, 0.03], [0.88, 0.2], [1, 0.5]],
  });

const WELT_Y = welted("y");
const WELT_X = welted("x");
const WELT_Z = welted("z");

function chamferedXZ(
  y: M,
  halfX: M,
  halfZ: M,
  cut: M,
): Bind<IAutoMovieVector3>[] {
  const c = AutoMovieArchetypeMeasure.least([cut, halfX, halfZ]);
  const xIn = AutoMovieArchetypeMeasure.difference(halfX, c);
  const zIn = AutoMovieArchetypeMeasure.difference(halfZ, c);
  const nx = AutoMovieArchetypeMeasure.product([-1, halfX]);
  const nxIn = AutoMovieArchetypeMeasure.product([-1, xIn]);
  const nz = AutoMovieArchetypeMeasure.product([-1, halfZ]);
  const nzIn = AutoMovieArchetypeMeasure.product([-1, zIn]);
  return [
    { x: nxIn, y, z: nz },
    { x: xIn, y, z: nz },
    { x: halfX, y, z: nzIn },
    { x: halfX, y, z: zIn },
    { x: xIn, y, z: halfZ },
    { x: nxIn, y, z: halfZ },
    { x: nx, y, z: zIn },
    { x: nx, y, z: nzIn },
  ];
}

const INCH = 0.0254;
const GLOVE_REF = {
  fielder: {
    length: 13 * INCH, width: 7.75 * INCH, middleLength: 11.75 * INCH,
    ringLength: 10.75 * INCH, littleLength: 9 * INCH, thumbLength: 7.75 * INCH,
    webTop: 4.5 * INCH, webBottom: 3.5 * INCH, webDepth: 0.115,
    webThickness: 0.003, webGap: 0.002, heelLength: 2.25 * INCH,
    thumbWidth: 0.05, fingerRoot: 0.16, tipLength: 0.02, tipShare: 0.6,
    corner: 0.01, leather: 0.004, strapWidth: 0.04, backOpening: 0.04,
    foldAngle: 180, thickness: 0.07, mass: 0.6,
  },
  catcher: {
    length: 15.5 * INCH, width: 0.18, middleLength: 15.5 * INCH,
    ringLength: 15.5 * INCH, littleLength: 15.5 * INCH, thumbLength: 0.27,
    webTop: 6 * INCH, webBottom: 4 * INCH, webDepth: 0.14,
    webThickness: 0.003, webGap: 0.002, heelLength: 0.085,
    thumbWidth: 0.075, fingerRoot: 0.2, tipLength: 0.04, tipShare: 0.6,
    corner: 0.012, leather: 0.008, strapWidth: 0.04, backOpening: 0.04,
    foldAngle: 180, thickness: 0.09, mass: 0.8,
  },
} as const;

interface IStall {
  readonly id: string;
  readonly length: "length" | "middleLength" | "ringLength" | "littleLength";
}

const DEFAULT_STALLS: Readonly<Record<"fielder" | "catcher", readonly IStall[]>> = {
  fielder: [
    { id: "index", length: "length" },
    { id: "middle", length: "middleLength" },
    { id: "ring", length: "ringLength" },
    { id: "little", length: "littleLength" },
  ],
  catcher: [{ id: "mitt", length: "length" }],
};

/** Declare a baseball fielder's glove or catcher's mitt with finger stalls, web straps and hinged thumb. */
export function declareGlovePart(input: {
  readonly kind?: "fielder" | "catcher";
  readonly hand?: "left" | "right";
  readonly stalls?: readonly IStall[];
  readonly webStraps?: number;
  readonly length?: M;
  readonly width?: M;
  readonly middleLength?: M;
  readonly ringLength?: M;
  readonly littleLength?: M;
  readonly thickness?: M;
  readonly leather?: M;
  readonly fingerRoot?: M;
  readonly heelLength?: M;
  readonly tipLength?: M;
  readonly tipShare?: M;
  readonly corner?: M;
  readonly thumbLength?: M;
  readonly thumbWidth?: M;
  readonly webTop?: M;
  readonly webBottom?: M;
  readonly webDepth?: M;
  readonly webThickness?: M;
  readonly webGap?: M;
  readonly strapWidth?: M;
  readonly backOpening?: M;
  readonly pocketWidth?: M;
  readonly pocketLength?: M;
  readonly foldAngle?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"leather" | "web", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "fielder";
  const ref = GLOVE_REF[kind];
  const stalls = input.stalls ?? DEFAULT_STALLS[kind];
  const side: 1 | -1 = input.hand === "right" ? -1 : 1;
  const colors = { leather: "#8b4513", web: "#c79a62", ...input.colors };

  const length = input.length ?? ref.length;
  const width = input.width ?? ref.width;
  const thickness = input.thickness ?? ref.thickness;
  const massKg = input.massKg ?? ref.mass;
  const wall = input.leather ?? ref.leather;
  const root = input.fingerRoot ?? ref.fingerRoot;
  const heel = input.heelLength ?? ref.heelLength;
  const tip = input.tipLength ?? ref.tipLength;
  const tipShare = input.tipShare ?? ref.tipShare;
  const corner = input.corner ?? ref.corner;
  const thumbLength = input.thumbLength ?? ref.thumbLength;
  const thumbWidth = input.thumbWidth ?? ref.thumbWidth;
  const webTop = input.webTop ?? ref.webTop;
  const webBottom = input.webBottom ?? ref.webBottom;
  const webDepth = input.webDepth ?? ref.webDepth;
  const webThickness = input.webThickness ?? ref.webThickness;
  const webGap = input.webGap ?? ref.webGap;
  const strap = input.strapWidth ?? ref.strapWidth;
  const backOpening = input.backOpening ?? ref.backOpening;
  const pocketWidth = input.pocketWidth ?? AutoMovieArchetypeMeasure.product([0.5, width]);
  const pocketLength = input.pocketLength ?? AutoMovieArchetypeMeasure.product([1 / 3, length]);
  const foldAngle = input.foldAngle ?? ref.foldAngle;

  const layer = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const edge = AutoMovieArchetypeMeasure.product([0.5, width]);
  const middle = AutoMovieArchetypeMeasure.product([0.5, layer]);
  const room = AutoMovieArchetypeMeasure.difference(layer, AutoMovieArchetypeMeasure.product([2, wall]));
  const upper = AutoMovieArchetypeMeasure.difference(layer, AutoMovieArchetypeMeasure.product([0.5, wall]));
  const lower = AutoMovieArchetypeMeasure.product([0.5, wall]);
  const back = AutoMovieArchetypeMeasure.sum([strap, backOpening]);
  const base = AutoMovieArchetypeMeasure.sum([webBottom, thumbWidth]);
  const ahead = (reach: M): M => AutoMovieArchetypeMeasure.difference(reach, AutoMovieArchetypeMeasure.product([0.5, length]));
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const toZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const leather = (shape: Bind<IAutoMoviePartLeaf.Shape>, drawing?: IAutoMoviePartLeaf["drawing"], baseFrame?: Bind<import("@automovie/interface").IAutoMoviePartDeclaredFrame>) =>
    AutoMovieArchetypePart.leaf({
      element: { shape, material: "leather", color: colors.leather, weight: { type: "allocated" } },
      ports: { base: { frame: baseFrame ?? identity, accepts: "both" } },
      ...(drawing === undefined ? {} : { drawing }),
    });

  const palmPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const palmUses: Record<string, IAutoMoviePartUse> = {};
  const palmJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const addPalm = (name: string, leaf: IAutoMoviePartLeaf, at: Pt, turns: readonly AutoMovieArchetypeLocalFrame.Turn[] = []) => {
    palmPorts[`${name}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns(at, turns), accepts: "base" };
    palmUses[name] = AutoMovieArchetypePart.use(leaf);
    palmJoins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("palmFrame", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  };

  addPalm("glove", leather({ type: "box", width, height: wall, depth: root }, WELT_Y), [0, upper, ahead(AutoMovieArchetypeMeasure.product([0.5, root]))]);
  addPalm("back", leather({ type: "box", width, height: wall, depth: AutoMovieArchetypeMeasure.difference(root, back) }, WELT_Y), [0, lower, ahead(AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([root, back])]))]);
  addPalm("strap", leather({ type: "box", width, height: wall, depth: strap }, WELT_Y), [0, lower, ahead(AutoMovieArchetypeMeasure.product([0.5, strap]))]);
  addPalm("outerEdge", leather({ type: "box", width: wall, height: room, depth: root }, WELT_X), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(lower, edge)]), middle, ahead(AutoMovieArchetypeMeasure.product([0.5, root]))]);
  addPalm("innerEdge", leather({ type: "box", width: wall, height: room, depth: AutoMovieArchetypeMeasure.difference(root, heel) }, WELT_X), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(edge, lower)]), middle, ahead(AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([root, heel])]))]);

  const stallLen = (key: IStall["length"]): M => (key === "length" ? length : input[key] ?? ref[key]);
  const makeStallLeaves = (across: M, run: M): readonly [IAutoMoviePartLeaf, IAutoMoviePartLeaf] => {
    const half = AutoMovieArchetypeMeasure.product([0.5, across]);
    const inH = AutoMovieArchetypeMeasure.difference(middle, wall);
    const inW = AutoMovieArchetypeMeasure.difference(half, wall);
    return [
      leather({
        type: "loft",
        closed: true,
        outer: [chamferedXZ(0, half, middle, corner), chamferedXZ(run, half, middle, corner)],
        inner: [chamferedXZ(0, inW, inH, corner), chamferedXZ(run, inW, inH, corner)],
      }),
      leather({
        type: "loft",
        outer: [
          chamferedXZ(run, half, middle, corner),
          chamferedXZ(
            AutoMovieArchetypeMeasure.sum([run, tip]),
            AutoMovieArchetypeMeasure.product([tipShare, half]),
            AutoMovieArchetypeMeasure.product([tipShare, middle]),
            AutoMovieArchetypeMeasure.product([tipShare, corner]),
          ),
        ],
      }),
    ];
  };

  stalls.forEach((stall, index) => {
    const across = AutoMovieArchetypeMeasure.product([1 / stalls.length, width]);
    const run = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(stallLen(stall.length), root), tip);
    const at: Pt = [AutoMovieArchetypeMeasure.product([side * (0.5 - (index + 0.5) / stalls.length), width]), middle, ahead(root)];
    const [shaft, stallTip] = makeStallLeaves(across, run);
    addPalm(stall.id, shaft, at, toZ.turns);
    addPalm(`${stall.id}Tip`, stallTip, at, toZ.turns);
  });

  const handSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, middle, ahead(0)], [0, 0, -1], [1, 0, 0]),
  });
  const pocketSite = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([
      AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(edge, AutoMovieArchetypeMeasure.product([0.5, pocketWidth]))]),
      layer,
      ahead(AutoMovieArchetypeMeasure.difference(root, AutoMovieArchetypeMeasure.product([0.5, pocketLength]))),
    ], []),
    width: pocketWidth,
    depth: pocketLength,
  });
  const foldFrame = AutoMovieArchetypeLocalFrame.facing(
    [AutoMovieArchetypeMeasure.product([side, edge]), layer, ahead(AutoMovieArchetypeMeasure.product([0.5, root]))],
    [0, 0, side],
    [1, 0, 0],
  );
  palmPorts.fold = { frame: foldFrame, accepts: "support" };
  palmUses.palmFrame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(palmPorts, { hand: handSite, pocket: pocketSite }));

  const palmAssembly = AutoMovieArchetypePart.assemble({
    base: "palmFrame",
    uses: palmUses,
    joins: palmJoins,
    ports: { base: AutoMovieArchetypePart.ref("palmFrame", "base"), fold: AutoMovieArchetypePart.ref("palmFrame", "fold") },
    sites: { hand: AutoMovieArchetypePart.ref("palmFrame", "hand"), pocket: AutoMovieArchetypePart.ref("palmFrame", "pocket") },
  });

  const thumbPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: foldFrame, accepts: "base" },
  };
  const thumbUses: Record<string, IAutoMoviePartUse> = {};
  const thumbJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const addThumb = (name: string, leaf: IAutoMoviePartLeaf, at: Pt, turns: AutoMovieArchetypeLocalFrame.Turn[] = []) => {
    thumbPorts[`${name}Mount`] = { frame: AutoMovieArchetypeLocalFrame.turns(at, turns), accepts: "base" };
    thumbUses[name] = AutoMovieArchetypePart.use(leaf);
    thumbJoins[name] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("thumbFrame", `${name}Mount`), AutoMovieArchetypePart.ref(name, "base"));
  };

  addThumb("thumbPalm", leather({ type: "box", width: base, height: wall, depth: heel }, WELT_Y), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([edge, AutoMovieArchetypeMeasure.product([0.5, base])])]), upper, ahead(AutoMovieArchetypeMeasure.product([0.5, heel]))]);
  addThumb("thumbBack", leather({ type: "box", width: base, height: wall, depth: heel }, WELT_Y), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([edge, AutoMovieArchetypeMeasure.product([0.5, base])])]), lower, ahead(AutoMovieArchetypeMeasure.product([0.5, heel]))]);
  addThumb("thumbHeel", leather({ type: "box", width: AutoMovieArchetypeMeasure.difference(base, wall), height: room, depth: wall }, WELT_Z), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([edge, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(base, wall)])])]), middle, ahead(lower)]);
  addThumb("thumbEdge", leather({ type: "box", width: wall, height: room, depth: heel }, WELT_X), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([edge, base]), lower)]), middle, ahead(AutoMovieArchetypeMeasure.product([0.5, heel]))]);
  addThumb("crotch", leather({ type: "box", width: webBottom, height: room, depth: wall }, WELT_Z), [AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([edge, AutoMovieArchetypeMeasure.product([0.5, webBottom])])]), middle, ahead(AutoMovieArchetypeMeasure.difference(heel, lower))]);

  const lean = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(webTop, webBottom), webDepth));
  const thumbRoot = AutoMovieArchetypeMeasure.sum([edge, webBottom]);
  const thumbOrigin = AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-0.5 * side, thumbWidth]), 0, 0], []);
  const thumbTurns: AutoMovieArchetypeLocalFrame.Turn[] = [
    { axis: "y", degrees: AutoMovieArchetypeMeasure.product([side, lean]) },
    { axis: "x", degrees: 90 },
  ];
  const [thumbShaft, thumbTip] = makeStallLeaves(thumbWidth, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(thumbLength, heel), tip));
  const thumbAt: Pt = [AutoMovieArchetypeMeasure.product([side, thumbRoot]), middle, ahead(heel)];
  addThumb("thumb", AutoMovieArchetypePart.leaf({ ...thumbShaft, ports: { base: { frame: thumbOrigin, accepts: "both" } } }), thumbAt, thumbTurns);
  addThumb("thumbTip", AutoMovieArchetypePart.leaf({ ...thumbTip, ports: { base: { frame: thumbOrigin, accepts: "both" } } }), thumbAt, thumbTurns);

  const cosL = AutoMovieArchetypeMeasure.cos(lean);
  const sinL = AutoMovieArchetypeMeasure.sin(lean);
  const gap = AutoMovieArchetypeMeasure.product([0.5, webGap]);
  const strapIdx = { dimension: "{strap}" };
  const strapCount = { dimension: "{strap.count}" };
  const near = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(strapIdx, strapCount), webDepth]), gap]);
  const far = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.sum([strapIdx, 1]), strapCount), webDepth]), gap);
  const mkBevel = (depth: M) => {
    const inset = AutoMovieArchetypeMeasure.greatest([0, AutoMovieArchetypeMeasure.difference(corner, depth)]);
    return {
      x: AutoMovieArchetypeMeasure.difference(inset, AutoMovieArchetypeMeasure.product([inset, cosL])),
      y: AutoMovieArchetypeMeasure.product([inset, sinL]),
    };
  };
  const palmPt = (reach: M, y: M) => ({ x: AutoMovieArchetypeMeasure.product([side, edge]), y, z: ahead(AutoMovieArchetypeMeasure.sum([heel, reach])) });
  const thumbPt = (reach: M, y: M, bevel: { x: M; y: M }) => ({
    x: AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.sum([thumbRoot, AutoMovieArchetypeMeasure.product([reach, sinL]), bevel.x])]),
    y,
    z: ahead(AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([heel, AutoMovieArchetypeMeasure.product([reach, cosL])]), bevel.y)),
  });
  const webLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "leather",
      color: colors.web,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [webThickness, 0].map((d) => {
          const y = AutoMovieArchetypeMeasure.difference(layer, d);
          const bevel = mkBevel(d);
          return [palmPt(near, y), thumbPt(near, y, bevel), thumbPt(far, y, bevel), palmPt(far, y)];
        }),
      },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  thumbPorts.webOrigin = { frame: identity, accepts: "base" };
  thumbUses.thumbFrame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(thumbPorts));

  const thumbAssembly = AutoMovieArchetypePart.assemble({
    base: "thumbFrame",
    uses: thumbUses,
    joins: thumbJoins,
    groups: [{
      index: "strap",
      count: { name: "webStraps", value: input.webStraps ?? 5, least: 0, reason: "Each strap spans the web." },
      each: {
        uses: { "web{strap}": AutoMovieArchetypePart.use(webLeaf) },
        joins: { "web{strap}": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("thumbFrame", "webOrigin"), AutoMovieArchetypePart.ref("web{strap}", "base")) },
      },
    }],
    ports: { base: AutoMovieArchetypePart.ref("thumbFrame", "base") },
  });

  return AutoMovieArchetypePart.assemble({
    base: "palm",
    uses: {
      palm: AutoMovieArchetypePart.use(palmAssembly),
      thumbSide: AutoMovieArchetypePart.use(thumbAssembly),
    },
    joins: {
      fold: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("palm", "fold"), AutoMovieArchetypePart.ref("thumbSide", "base"), [0, foldAngle]),
    },
    controls: { fold: { joint: "fold" } },
    ports: { base: AutoMovieArchetypePart.ref("palm", "base") },
    sites: { hand: AutoMovieArchetypePart.ref("palm", "hand"), pocket: AutoMovieArchetypePart.ref("palm", "pocket") },
    totalKg: massKg,
  });
}
