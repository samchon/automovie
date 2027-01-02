import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeHarp } from "../../../templates/music/AutoMovieArchetypeHarp";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const MAPLE = AutoMovieArchetypeMatter.weighed("maple");
const SPRUCE = AutoMovieArchetypeMatter.weighed("spruce");
const NYLON = AutoMovieArchetypeMatter.weighed("nylon");
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const DEFAULT_PITCHES = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84] as const;
const DEFAULT_NECK = [
  { at: 0.15, rise: -0.022 }, { at: 0.3, rise: -0.043 }, { at: 0.45, rise: -0.055 },
  { at: 0.6, rise: -0.053 }, { at: 0.75, rise: -0.038 }, { at: 0.9, rise: -0.016 },
] as const;

/** A floor harp: foot, leaning hollow sound box, pillar, curved neck and row of strings with turning pins. */
export function declareHarpPart(params: AutoMovieArchetypeHarp.IPartParams = {}): IAutoMoviePartAssembly {
  const height: Measure = params.height ?? 1.25;
  const depth: Measure = params.depth ?? 0.62;
  const shoulderHeight: Measure = params.shoulderHeight ?? 0.85;
  const neckRise: Measure = params.neckRise ?? 0.2;
  const footHeight: Measure = params.footHeight ?? 0.08;
  const boxWidth: Measure = params.boxWidth ?? 0.26;
  const boxThickness: Measure = params.boxThickness ?? 0.1;
  const pillarDiameter: Measure = params.pillarDiameter ?? 0.045;
  const neckWidth: Measure = params.neckWidth ?? 0.05;
  const stringDiameter: Measure = params.stringDiameter ?? 0.0012;
  const pitches = params.build?.pitches ?? DEFAULT_PITCHES;
  const row = params.build?.row ?? { from: 0.1, to: 0.9 };
  const neckPts = params.build?.neck ?? DEFAULT_NECK;
  const neckHeight: number = params.build?.neckHeight ?? 1;
  const boardShare: number = params.build?.board ?? 0.06;
  const highest: number = params.build?.highest ?? 0.5;
  const pins = params.build?.pins ?? { aside: 0.08, past: 0.08, thick: 0.1, out: 0.4 };
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 9 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const neckEnd = AutoMovieArchetypeMeasure.sum([shoulderHeight, neckRise]);
  const climb = AutoMovieArchetypeMeasure.difference(shoulderHeight, footHeight);
  const faceOffset = AutoMovieArchetypeMeasure.product([0.5, boxThickness]);
  const boardLength: Measure = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.power(depth, 2),
      AutoMovieArchetypeMeasure.power(climb, 2),
    ]),
  );
  const boardLean: Measure = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(depth, climb));
  const faceRise: Measure = AutoMovieArchetypeMeasure.ratio(faceOffset, AutoMovieArchetypeMeasure.sin(boardLean));
  const board = AutoMovieArchetypeMeasure.product([boardShare, boxThickness]);
  const face = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(boxThickness, board)]);
  const flank = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(boxWidth, board)]);
  const cavity = AutoMovieArchetypeMeasure.difference(boxThickness, AutoMovieArchetypeMeasure.product([2, board]));
  const neckX = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(-0.5, pins.aside), neckWidth]);
  const pillar = AutoMovieArchetypeMeasure.difference(height, footHeight);

  const bends = [{ at: 0, rise: 0 }, ...neckPts, { at: 1, rise: 0 }];
  const riseAt = (at: number): number => {
    const exact = bends.find((p) => p.at === at);
    return exact?.rise ?? 0;
  };
  const course = (at: number): Measure =>
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, at), height]),
      AutoMovieArchetypeMeasure.product([at, neckEnd]),
      AutoMovieArchetypeMeasure.product([riseAt(at), depth]),
    ]);
  const courseLinear = (at: number, atExpr: Measure): Measure => {
    let lo = bends[0]!;
    let hi = bends[bends.length - 1]!;
    for (let i = 0; i < bends.length - 1; i++) {
      if (at >= bends[i]!.at && at <= bends[i + 1]!.at) {
        lo = bends[i]!;
        hi = bends[i + 1]!;
        break;
      }
    }
    const span: Measure = AutoMovieArchetypeMeasure.difference(hi.at, lo.at);
    const t: Measure =
      hi.at === lo.at
        ? 0
        : AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(atExpr, lo.at), span);
    const rise: Measure = AutoMovieArchetypeMeasure.sum([
      lo.rise,
      AutoMovieArchetypeMeasure.product([t, AutoMovieArchetypeMeasure.difference(hi.rise, lo.rise)]),
    ]);
    return AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, atExpr), height]),
      AutoMovieArchetypeMeasure.product([atExpr, neckEnd]),
      AutoMovieArchetypeMeasure.product([rise, depth]),
    ]);
  };
  const edge = (side: 0.5 | -0.5) =>
    bends.map(({ at }) => ({
      x: AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, at), depth]),
      y: AutoMovieArchetypeMeasure.sum([course(at), AutoMovieArchetypeMeasure.product([side, neckHeight, neckWidth])]),
    }));

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const add = (key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing> | ReturnType<typeof AutoMovieArchetypeLocalFrame.turns>, weight: IAutoMoviePartLeaf["element"]["weight"], origin: readonly [Measure, Measure, Measure] = [0, 0, 0]): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion(origin, [0, 0, 0, 1]), "base") },
    }));
    bodyPorts[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };

  const leanFrame = (side: Measure) => AutoMovieArchetypeLocalFrame.turns([side, footHeight, depth], [{ axis: "x", degrees: AutoMovieArchetypeMeasure.product([-1, boardLean]) }]);
  const plank = (key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, wx: Measure, thick: Measure, out: Measure, side: Measure, density: number): void => {
    add(
      key,
      matter,
      { type: "box", width: wx, height: boardLength, depth: thick },
      leanFrame(side),
      w(density),
      [0, AutoMovieArchetypeMeasure.product([-0.5, boardLength]), AutoMovieArchetypeMeasure.product([-1, out])],
    );
  };
  const endCap = (key: string, up: Measure): void => {
    add(
      key,
      MAPLE,
      { type: "box", width: AutoMovieArchetypeMeasure.difference(boxWidth, AutoMovieArchetypeMeasure.product([2, board])), height: board, depth: cavity },
      leanFrame(0),
      w(700),
      [0, AutoMovieArchetypeMeasure.product([-1, up]), 0],
    );
  };

  add("foot", MAPLE, { type: "box", width: boxWidth, height: footHeight, depth }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, footHeight]), AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, depth]), boxThickness])], [0, 0, 0, 1]), w(264));
  plank("soundBoard", SPRUCE, boxWidth, board, face, 0, 450);
  plank("boxBack", MAPLE, boxWidth, board, AutoMovieArchetypeMeasure.product([-1, face]), 0, 700);
  plank("boxRight", MAPLE, board, cavity, 0, flank, 700);
  plank("boxLeft", MAPLE, board, cavity, 0, AutoMovieArchetypeMeasure.product([-1, flank]), 700);
  endCap("boxFoot", AutoMovieArchetypeMeasure.product([0.5, board]));
  endCap("boxTop", AutoMovieArchetypeMeasure.difference(boardLength, AutoMovieArchetypeMeasure.product([0.5, board])));
  add("pillar", MAPLE, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, pillar]), outer: AutoMovieArchetypeMeasure.product([0.5, pillarDiameter]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, pillar]), outer: AutoMovieArchetypeMeasure.product([0.5, pillarDiameter]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([footHeight, AutoMovieArchetypeMeasure.product([0.5, pillar])]), depth], [0, 0, 0, 1]), w(700));
  add("neck", MAPLE, { type: "extrusion", outer: [...edge(0.5), ...edge(-0.5).reverse()], depth: neckWidth }, AutoMovieArchetypeLocalFrame.facing([neckX, 0, 0], [0, 1, 0], [0, 0, 1]), w(700));
  add("neckBlock", MAPLE, { type: "box", width: neckWidth, height: neckRise, depth: neckWidth }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([shoulderHeight, AutoMovieArchetypeMeasure.product([0.5, neckRise])]), 0], [0, 0, 0, 1]), w(700));

  const shoulderSite: Site = AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, shoulderHeight, 0], [0, 0, -1], [1, 0, 0]), width: boxWidth, depth: boxThickness, material: "wood" });
  bodyPorts.shoulder = AutoMovieArchetypeLocalFrame.port(shoulderSite.frame, "support");
  bodySites.shoulder = shoulderSite;
  ports.shoulder = AutoMovieArchetypePart.ref("body", "shoulder");
  sites.shoulder = AutoMovieArchetypePart.ref("body", "shoulder");

  const pinLen = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.sum([1, pins.out, pins.aside, pins.past]),
    neckWidth,
  ]);
  const pinR = AutoMovieArchetypeMeasure.product([0.5, pins.thick, neckWidth]);
  const pinOffX = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([pins.aside, pins.past]), pins.out),
    neckWidth,
  ]);
  for (const [index, pitch] of pitches.entries()) {
    const rankNum = pitches.length <= 1 ? 0 : index / (pitches.length - 1);
    const rank: Measure = pitches.length <= 1 ? 0 : AutoMovieArchetypeMeasure.ratio(index, pitches.length - 1);
    const atNum = row.from + (row.to - row.from) * rankNum;
    const atExpr: Measure = AutoMovieArchetypeMeasure.sum([
      row.from,
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(row.to, row.from), rank]),
    ]);
    const pz = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, atExpr), depth]);
    const topY = courseLinear(atNum, atExpr);
    const bottomY = AutoMovieArchetypeMeasure.sum([footHeight, AutoMovieArchetypeMeasure.product([atExpr, climb]), faceRise]);
    const r = AutoMovieArchetypeMeasure.product([
      0.5,
      AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, highest), rank])),
      stringDiameter,
    ]);
    const len = AutoMovieArchetypeMeasure.difference(topY, bottomY);
    const midY = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bottomY, topY])]);
    add(`string${pitch}`, NYLON, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, len]), outer: r, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, len]), outer: r, inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, midY, pz], [0, 0, 0, 1]), w(1140));
    const pinName = `pin${pitch}`;
    const pinFrame = AutoMovieArchetypeLocalFrame.facing([neckX, topY, pz], [1, 0, 0], [0, 1, 0]);
    bodyPorts[`joint:${pinName}`] = AutoMovieArchetypeLocalFrame.port(pinFrame, "support");
    uses[`string${pitch}Pin`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...STEEL, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, pinLen]), outer: pinR, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, pinLen]), outer: pinR, inner: 0 }] }, weight: w(7850) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    uses[pinName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      root: AutoMovieArchetypeLocalFrame.port(pinFrame, "base"),
      [`piece:string${pitch}Pin`]: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.sum([neckX, pinOffX]), topY, pz], [1, 0, 0], [0, 1, 0]), "support"),
    }, {}));
    joins[pinName] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `joint:${pinName}`), AutoMovieArchetypePart.ref(pinName, "root"), "endless");
    joins[`string${pitch}Pin`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(pinName, `piece:string${pitch}Pin`), AutoMovieArchetypePart.ref(`string${pitch}Pin`, "origin"));
    controls[pinName] = { joint: pinName };
    const sSite = AutoMovieArchetypeContact.grip({ frame: AutoMovieArchetypeLocalFrame.facing([0, midY, pz], [1, 0, 0], [0, 1, 0]), length: len, radius: r, material: "plastic" });
    bodyPorts[`string${pitch}`] = AutoMovieArchetypeLocalFrame.port(sSite.frame, "support");
    bodySites[`string${pitch}`] = sSite;
    ports[`string${pitch}`] = AutoMovieArchetypePart.ref("body", `string${pitch}`);
    sites[`string${pitch}`] = AutoMovieArchetypePart.ref("body", `string${pitch}`);
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
