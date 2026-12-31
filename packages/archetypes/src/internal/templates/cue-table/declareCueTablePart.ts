import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeCueTable } from "../../../templates/sport/AutoMovieArchetypeCueTable";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Quat = readonly [number, number, number, number];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Surface = NonNullable<IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>["surface"]>;
interface ISite { readonly at: P; readonly turn?: Quat; readonly surface: Surface; }
interface ISolid {
  readonly shape: Shape;
  readonly at: P;
  readonly turn?: Quat;
  readonly material: string;
  readonly color: string;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}
function place(at: P, turn?: Quat): IAutoMoviePartPort["frame"] {
  return turn === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.quaternion(at, turn);
}
function standing(input: {
  readonly base: string; readonly family: string;
  readonly solids: Readonly<Record<string, ISolid>>;
  readonly sites: Readonly<Record<string, ISite>>;
  readonly totalKg: M;
  readonly rig: IAutoMoviePartAssembly.IRig;
}): IAutoMoviePartAssembly {
  const framePorts: Record<string, IAutoMoviePartPort> = { base: { frame: place([0, 0, 0]), accepts: "both" } };
  const frameSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref(input.base, "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  for (const [name, site] of Object.entries(input.sites)) {
    const frame = place(site.at, site.turn);
    framePorts[name] = { frame, accepts: "support" };
    frameSites[name] = { frame, surface: site.surface };
    ports[name] = AutoMovieArchetypePart.ref(input.base, name);
    sites[name] = AutoMovieArchetypePart.ref(input.base, name);
  }
  for (const [name, solid] of Object.entries(input.solids)) {
    const useName = `${input.base}/${name}`;
    framePorts[`solid/${name}`] = { frame: place(solid.at, solid.turn), accepts: "support" };
    uses[useName] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, color: solid.color, roughness: 0.8,
          weight: { type: "allocated" },
        },
        ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
        ...(solid.drawing === undefined ? {} : { drawing: solid.drawing }),
      }),
    );
    joins[useName] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(input.base, `solid/${name}`),
      AutoMovieArchetypePart.ref(useName, "origin"),
    );
  }
  uses[input.base] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, frameSites));
  return AutoMovieArchetypePart.assemble({
    base: input.base, draw: { family: input.family, units: {} },
    uses, joins, ports, sites, totalKg: input.totalKg, rig: input.rig,
  });
}

const INCH = 0.0254;
const COLORS = { cabinet: "#28352b", bags: "#1b1512", cloth: "#3b6e3b", rails: "#5a3a22" } as const;
const QUAT_HEAD = [Math.SQRT1_2, 0, 0, Math.SQRT1_2] as const;
const QUAT_180_Y = [0, 1, 0, 0] as const;
const QUAT_LEFT_RAIL = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const;
const QUAT_RIGHT_RAIL = [0, -Math.SQRT1_2, 0, Math.SQRT1_2] as const;

/** A 9 ft six-pocket pool table standing on the floor along Z. */
export function declareCueTablePart(
  input: AutoMovieArchetypeCueTable.IPartParams = {},
): IAutoMoviePartAssembly {
  const width: M = input.width ?? 50.0625 * INCH;
  const length: M = input.length ?? 100.0625 * INCH;
  const height: M = input.height ?? 30.125 * INCH;
  const nose: M = input.nose ?? 0.635;
  const ballDiameter: M = input.ballDiameter ?? 2.25125 * INCH;
  const rail: M = input.rail ?? 5.75 * INCH;
  const mouth: M = input.mouth ?? 4.5625 * INCH;
  const sideMouth: M = input.sideMouth ?? 5.0625 * INCH;
  const bedDepth: M = input.bedDepth ?? 0.09;
  const pocket: M = input.pocket ?? 0.075;
  const bagWall: M = input.bagWall ?? 0.004;
  const bagDepth: M = input.bagDepth ?? 0.16;
  const massKg: M = input.massKg ?? 300;
  const colors = { ...COLORS, ...input.colors };
  const woodDrawing = AutoMovieArchetypeFinish.eased({ edge: 0.04 });
  const bagDrawing = AutoMovieArchetypeFinish.turned({
    meridian: [[0.86, 0], [0.96, 0.03], [1, 0.08], [1, 0.92], [0.96, 0.97], [0.86, 1]],
  });

  const mul = (a: M, b: M): M => AutoMovieArchetypeMeasure.product([a, b]);
  const add = (...terms: M[]): M => AutoMovieArchetypeMeasure.sum(terms as [M, M, ...M[]]);
  const sub = (a: M, b: M): M => AutoMovieArchetypeMeasure.difference(a, b);
  const corner: M = mul(Math.SQRT1_2, mouth);
  const tray: M = sub(height, bedDepth);
  const upstand: M = add(mul(nose, ballDiameter), bedDepth);
  const noseY: M = add(tray, upstand);
  const run: M = sub(mul(0.5, length), add(corner, mul(0.5, sideMouth)));
  const across: M = sub(width, mul(2, corner));
  const outerW: M = add(width, mul(2, rail));
  const outerL: M = add(length, mul(2, rail));
  const halfOuterW: M = mul(0.5, outerW);
  const halfOuterL: M = mul(0.5, outerL);
  const halfW: M = mul(0.5, width);
  const halfL: M = mul(0.5, length);
  const halfRail: M = mul(0.5, rail);
  const halfRun: M = mul(0.5, run);
  const halfBall: M = mul(0.5, ballDiameter);
  const halfTray: M = mul(0.5, tray);
  const halfBed: M = mul(0.5, bedDepth);
  const halfUpstand: M = mul(0.5, upstand);
  const bagBottomY: M = sub(tray, bagDepth);
  const bagInner: M = sub(pocket, bagWall);
  const cornerX = (side: 1 | -1): M => mul(side * 0.5, sub(width, corner));
  const cornerZ = (end: 1 | -1): M => mul(end * 0.5, sub(length, corner));

  const pockets = [
    ["headLeftPocket", cornerX(1), cornerZ(-1)],
    ["headRightPocket", cornerX(-1), cornerZ(-1)],
    ["leftPocket", halfW, 0 as M],
    ["rightPocket", mul(-1, halfW), 0 as M],
    ["footLeftPocket", cornerX(1), cornerZ(1)],
    ["footRightPocket", cornerX(-1), cornerZ(1)],
  ] as const;

  const solids: Record<string, ISolid> = {
    cabinet: {
      material: "wood", color: colors.cabinet,
      shape: {
        type: "extrusion",
        outer: [
          { x: mul(-1, halfOuterW), y: mul(-1, halfOuterL) },
          { x: halfOuterW, y: mul(-1, halfOuterL) },
          { x: halfOuterW, y: halfOuterL },
          { x: mul(-1, halfOuterW), y: halfOuterL },
        ],
        holes: pockets.map(([, x, z]) => [{
          center: { x, y: z },
          radii: { x: pocket, y: pocket }, from: 0, to: 360,
        }]),
        depth: tray,
      },
      at: [0, halfTray, 0], turn: QUAT_HEAD,
    },
    bedCenter: {
      material: "fabric", color: colors.cloth,
      shape: { type: "box", width: across, height: bedDepth, depth: length },
      at: [0, add(tray, halfBed), 0],
    },
    railHead: {
      material: "wood", color: colors.rails,
      shape: { type: "box", width: across, height: upstand, depth: rail },
      at: [0, add(tray, halfUpstand), mul(-1, add(halfL, halfRail))], drawing: woodDrawing,
    },
    railFoot: {
      material: "wood", color: colors.rails,
      shape: { type: "box", width: across, height: upstand, depth: rail },
      at: [0, add(tray, halfUpstand), add(halfL, halfRail)], drawing: woodDrawing,
    },
  };
  const sites: Record<string, ISite> = {
    top: { at: [0, height, 0], surface: { type: "rectangle", width, depth: length } },
    headRail: { at: [0, noseY, mul(-1, halfL)], turn: QUAT_180_Y, surface: { type: "span", length: across, radius: halfBall } },
    footRail: { at: [0, noseY, halfL], surface: { type: "span", length: across, radius: halfBall } },
  };
  for (const [name, px, pz] of pockets) {
    solids[`${name}BagFloor`] = {
      material: "leather", color: colors.bags,
      shape: { type: "tube", stations: [{ y: 0, outer: pocket }, { y: bagWall, outer: pocket }] },
      at: [px, bagBottomY, pz], drawing: bagDrawing,
    };
    solids[`${name}Bag`] = {
      material: "leather", color: colors.bags,
      shape: { type: "tube", stations: [{ y: bagWall, inner: bagInner, outer: pocket }, { y: bagDepth, inner: bagInner, outer: pocket }] },
      at: [px, bagBottomY, pz],
    };
    sites[name] = { at: [px, height, pz], surface: { type: "round", radius: pocket } };
  }
  const sideCenterZ = (end: 1 | -1): M => mul(end, add(mul(0.5, sideMouth), halfRun));
  for (const [side, railName, bedName, xSign, zSign] of [
    ["left", "rail-left", "bedSideLeftHead", 1, -1],
    ["leftFoot", "rail-left-foot", "bedSideLeftFoot", 1, 1],
    ["right", "rail-right", "bedSideRightHead", -1, -1],
    ["rightFoot", "rail-right-foot", "bedSideRightFoot", -1, 1],
  ] as const) {
    const cz: M = sideCenterZ(zSign);
    solids[railName] = {
      material: "wood", color: colors.rails,
      shape: { type: "box", width: rail, height: upstand, depth: run },
      at: [mul(xSign, add(halfW, halfRail)), add(tray, halfUpstand), cz], drawing: woodDrawing,
    };
    solids[bedName] = {
      material: "fabric", color: colors.cloth,
      shape: { type: "box", width: corner, height: bedDepth, depth: run },
      at: [mul(xSign, sub(halfW, mul(0.5, corner))), add(tray, halfBed), cz],
    };
    if (side === "left") {
      sites.leftRail = { at: [halfW, noseY, cz], turn: QUAT_LEFT_RAIL, surface: { type: "span", length: run, radius: halfBall } };
    } else if (side === "right") {
      sites.rightRail = { at: [mul(-1, halfW), noseY, cz], turn: QUAT_RIGHT_RAIL, surface: { type: "span", length: run, radius: halfBall } };
    }
  }
  return standing({
    base: "table", family: "cueTable", totalKg: massKg, solids, sites,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror", across: "x",
          pairs: [
            ["leftRail", "rightRail"], ["headLeftPocket", "headRightPocket"],
            ["leftPocket", "rightPocket"], ["footLeftPocket", "footRightPocket"],
          ],
        }),
      ],
    },
  });
}
