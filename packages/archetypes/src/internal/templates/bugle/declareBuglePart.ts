import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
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
import type { AutoMovieArchetypeBugle } from "../../../templates/music/AutoMovieArchetypeBugle";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const BRASS = { ...AutoMovieArchetypeMatter.weighed("brass"), color: "#d4af37" };
const DEFAULT_BELL = [
  { along: 0.3, open: 0.06 },
  { along: 0.6, open: 0.2 },
  { along: 0.82, open: 0.45 },
  { along: 0.94, open: 0.72 },
] as const;
const DEFAULT_MOUTHPIECE = {
  length: 4, shank: 1.15, narrows: 0.65, throat: 0.9, bore: 0.35, opens: 0.8, back: 1.71, wide: 1.9, cup: 1.2,
} as const;

/** A bugle lying on its side, coiled in one plane from mouthpiece (`-X`, `+Z`) to bell (`+X`, `-Z`). */
export function declareBuglePart(params: AutoMovieArchetypeBugle.IPartParams = {}): IAutoMoviePartAssembly {
  const bell: Measure = params.bell ?? 0.126;
  const flare: Measure = params.flare ?? 0.06;
  const length: Measure = params.length ?? 0.381;
  const tube: Measure = params.tube ?? 0.013;
  const bore: number = params.build?.bore ?? 0.86;
  const fold: number = params.build?.fold ?? 0.4;
  const bellRows = params.build?.bell ?? DEFAULT_BELL;
  const mp = params.build?.mouthpiece ?? DEFAULT_MOUTHPIECE;
  const kg: number | undefined = params.kg ?? (params.bell === undefined && params.flare === undefined && params.length === undefined && params.tube === undefined && params.build === undefined ? 0.68 : undefined);

  const outer: Measure = AutoMovieArchetypeMeasure.product([0.5, tube]);
  const inner: Measure = AutoMovieArchetypeMeasure.product([bore, outer]);
  const rim: Measure = AutoMovieArchetypeMeasure.product([0.5, bell]);
  const front: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const back: Measure = AutoMovieArchetypeMeasure.product([-0.5, length]);
  const throat: Measure = AutoMovieArchetypeMeasure.difference(front, flare);
  const bellZ: Measure = AutoMovieArchetypeMeasure.product([-1, rim]);
  const foldZ: Measure = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(fold, 0.5), bell]);
  const backBend: Measure = AutoMovieArchetypeMeasure.product([0.5, fold, bell]);
  const frontBend: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(1, fold), bell]);
  const backX: Measure = AutoMovieArchetypeMeasure.sum([back, backBend, outer]);
  const frontX: Measure = AutoMovieArchetypeMeasure.difference(throat, AutoMovieArchetypeMeasure.sum([frontBend, outer]));
  const cup: Measure = AutoMovieArchetypeMeasure.product([mp.length, tube]);
  const lipX: Measure = AutoMovieArchetypeMeasure.sum([back, cup]);
  const throatBore: Measure = AutoMovieArchetypeMeasure.product([mp.bore, outer]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const weight = kg === undefined ? { type: "density" as const, kgPerM3: 14200 } : { type: "allocated" as const, density: 14200 };
  const addPiece = (key: string, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...BRASS, shape, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    bodyPorts[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };

  const addRun = (key: string, z: Measure, from: Measure, to: Measure): void => {
    const len = AutoMovieArchetypeMeasure.difference(to, from);
    addPiece(
      key,
      { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, len]), outer, inner }, { y: AutoMovieArchetypeMeasure.product([0.5, len]), outer, inner }] },
      AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([from, to])]), rim, z], [1, 0, 0], [0, 1, 0]),
    );
  };
  const addBend = (key: string, radius: Measure, x: Measure, z: Measure, ahead: 1 | -1): void => {
    addPiece(
      key,
      { type: "torus", radius, tube: outer, arc: { from: 0, to: 180 } },
      AutoMovieArchetypeLocalFrame.facing([x, rim, z], [0, ahead, 0], [0, 0, -1]),
    );
  };

  addRun("runUpper", rim, lipX, frontX);
  addBend("bendFront", frontBend, frontX, rim, 1);
  addRun("runMiddle", foldZ, backX, frontX);
  addBend("bendBack", backBend, backX, foldZ, -1);
  addRun("runLower", bellZ, backX, throat);

  const wall = AutoMovieArchetypeMeasure.difference(outer, inner);
  const bellStations = [
    { y: 0, outer, inner },
    ...bellRows.map((row) => {
      const r = AutoMovieArchetypeMeasure.sum([outer, AutoMovieArchetypeMeasure.product([row.open, AutoMovieArchetypeMeasure.difference(rim, outer)])]);
      return { y: AutoMovieArchetypeMeasure.product([row.along, flare]), outer: r, inner: AutoMovieArchetypeMeasure.difference(r, wall) };
    }),
    { y: flare, outer: rim, inner: AutoMovieArchetypeMeasure.difference(rim, wall) },
  ];
  addPiece("bell", { type: "tube", stations: bellStations }, AutoMovieArchetypeLocalFrame.facing([throat, rim, bellZ], [1, 0, 0], [0, 1, 0]));

  addPiece(
    "mouthpiece",
    {
      type: "tube",
      stations: [
        { y: 0, outer: AutoMovieArchetypeMeasure.product([mp.shank, outer]), inner },
        { y: AutoMovieArchetypeMeasure.product([mp.narrows, cup]), outer: AutoMovieArchetypeMeasure.product([mp.throat, outer]), inner: throatBore },
        { y: AutoMovieArchetypeMeasure.product([mp.opens, cup]), outer: AutoMovieArchetypeMeasure.product([mp.back, outer]), inner: throatBore },
        { y: cup, outer: AutoMovieArchetypeMeasure.product([mp.wide, outer]), inner: AutoMovieArchetypeMeasure.product([mp.cup, outer]) },
      ],
    },
    AutoMovieArchetypeLocalFrame.facing([lipX, rim, rim], [-1, 0, 0], [0, 1, 0]),
  );

  for (const [key, site] of [
    ["grip", AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([lipX, frontX])]), rim, rim], [0, 1, 0], [1, 0, 0]),
      length: AutoMovieArchetypeMeasure.difference(frontX, lipX),
      radius: outer,
      material: "steel",
    })],
    ["mouthpiece", AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.facing([back, rim, rim], [-1, 0, 0], [0, 0, 1]),
      radius: AutoMovieArchetypeMeasure.product([mp.wide, outer]),
      material: "steel",
    })],
    ["bell", AutoMovieArchetypeContact.round({
      frame: AutoMovieArchetypeLocalFrame.facing([front, rim, bellZ], [1, 0, 0], [0, 0, 1]),
      radius: rim,
    })],
  ] as const) {
    bodyPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    bodySites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref("body", key);
    sites[key] = AutoMovieArchetypePart.ref("body", key);
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
