import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartYield,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Sheet = Extract<IAutoMoviePartYield, { readonly type: "sheet" }>;

/** Declare a lacrosse crosse with oval rim path, counted lace struts or yielding fabric mesh pocket and ribbed shaft. */
export function declareLacrosseCrossePart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly rim?: M;
  readonly string?: M;
  readonly pocketDepth?: M;
  readonly ballDiameter?: M;
  readonly meshFoot?: M;
  readonly laces?: number;
  readonly mesh?: {
    readonly fabric: Sheet["fabric"];
    readonly source: Sheet["source"];
  };
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"mesh" | "shaft" | "rim", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1;
  const head = input.head ?? 0.254;
  const width = input.width ?? 0.15;
  const depth = input.depth ?? 0.025;
  const rim = input.rim ?? 0.007;
  const string = input.string ?? 0.0015;
  const pocketDepth = input.pocketDepth ?? 0.045;
  const ballDiameter = input.ballDiameter ?? 0.0637;
  const meshFoot = input.meshFoot ?? AutoMovieArchetypeMeasure.product([4, string]);
  const stated = input.laces ?? 12;
  const { mesh } = input;
  const least = mesh === undefined ? 0 : 3;
  const laces: IAutoMovieModelDeclaration.IQuantity<string> = { dimension: "{lace.count}" };
  const massKg = input.massKg ?? 0.28;
  const colors = { mesh: "#aeb2b0", shaft: "#28323d", rim: "#d2d2cb", ...input.colors };

  const rimReach = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, width]), rim]);
  const stringRun = AutoMovieArchetypeMeasure.sqrt(AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.power(rimReach, 2), AutoMovieArchetypeMeasure.power(pocketDepth, 2)]));
  const ballSeat = AutoMovieArchetypeMeasure.ratio(
    AutoMovieArchetypeMeasure.product([
      AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, ballDiameter]), string]),
      stringRun,
    ]),
    rimReach,
  );
  const middle = AutoMovieArchetypeMeasure.product([0.5, head]);
  const up = AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5, rim]));
  const centre = AutoMovieArchetypeMeasure.sum([middle, AutoMovieArchetypeMeasure.product([0.5, rim])]);
  const throatY = AutoMovieArchetypeMeasure.sum([centre, up]);
  const shaftRadius = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const shaft = AutoMovieArchetypeTurned.solid({
    matter: { material: "composite", color: colors.shaft, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: shaftRadius },
      { y: AutoMovieArchetypeMeasure.difference(length, throatY), radius: shaftRadius },
    ],
    drawing: SPORT_DRAWINGS.lacrosseShaft,
  });
  const rimLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material: "composite",
      color: colors.rim,
      weight: { type: "allocated" },
      shape: {
        type: "path",
        radius: rim,
        closed: true,
        round: true,
        points: [{
          center: { x: 0, y: centre },
          radii: { x: rimReach, y: up },
          from: 90,
          to: -270,
        }],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const pocketSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns(
      [
        0,
        AutoMovieArchetypeMeasure.difference(middle, AutoMovieArchetypeMeasure.product([0.5, ballDiameter])),
        AutoMovieArchetypeMeasure.difference(ballSeat, pocketDepth),
      ],
      [],
    ),
  });
  const scoopSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, rim]), rim], SPORT_FRAMES.Y_TO_POS_Z),
    shape: { type: "pad", width, depth: AutoMovieArchetypeMeasure.product([2, rim]) },
  });
  const gripSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.sum([throatY, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(length, throatY)])]), 0],
      SPORT_FRAMES.OUT_POS_Z_ALONG_POS_Y,
    ),
    length: AutoMovieArchetypeMeasure.difference(length, head),
    radius: shaftRadius,
  });
  const bladeSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, middle, 0], SPORT_FRAMES.Y_TO_POS_Z),
    shape: { type: "pad", width, depth: head },
  });

  const sites = { pocket: pocketSite, scoop: scoopSite, grip: gripSite, blade: bladeSite };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    shaftMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, throatY, 0], []), "support"),
  };
  for (const [name, site] of Object.entries(sites)) ports[name] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
  const frame = AutoMovieArchetypePart.frame(ports, sites);

  const count = {
    name: "laces",
    value: stated,
    least,
    reason: "A measured pocket needs at least three ties around the rim.",
  };
  const angle = AutoMovieArchetypeMeasure.difference(
    90,
    AutoMovieArchetypeMeasure.product([360, AutoMovieArchetypeMeasure.ratio({ dimension: "{lace}" }, laces)]),
  );
  const lx = AutoMovieArchetypeMeasure.product([rimReach, AutoMovieArchetypeMeasure.cos(angle)]);
  const y = AutoMovieArchetypeMeasure.product([up, AutoMovieArchetypeMeasure.sin(angle)]);
  const ly = AutoMovieArchetypeMeasure.sum([centre, y]);
  const laceStrut = AutoMovieArchetypePart.leaf({
    element: {
      material: "composite",
      color: colors.mesh,
      weight: { type: "allocated" },
      shape: {
        type: "strut",
        radius: string,
        from: { part: null, offset: { x: lx, y: ly, z: 0 } },
        to: { part: null, offset: { x: 0, y: middle, z: AutoMovieArchetypeMeasure.product([-1, pocketDepth]) } },
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const tie = "lace{lace}";
  const laceSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([lx, ly, 0], []) });

  const groups: IAutoMoviePartAssembly.IGroup[] = [{
    index: "lace",
    count,
    each: {
      childSites: { frame: { [tie]: laceSite } },
      childPorts: { frame: { [tie]: AutoMovieArchetypeLocalFrame.port(laceSite.frame, "support") } },
      sites: { [tie]: AutoMovieArchetypePart.ref("frame", tie) },
      ports: { [tie]: AutoMovieArchetypePart.ref("frame", tie) },
      ...(mesh === undefined
        ? {
            uses: { "mesh{lace}": AutoMovieArchetypePart.use(laceStrut) },
            joins: {
              "mesh{lace}": AutoMovieArchetypePart.fixed(
                AutoMovieArchetypePart.ref("frame", "mount"),
                AutoMovieArchetypePart.ref("mesh{lace}", "base"),
              ),
            },
          }
        : {}),
    },
  }];

  if (mesh !== undefined) {
    const wall = AutoMovieArchetypeMeasure.product([2, string]);
    const bag = AutoMovieArchetypePart.leaf({
      element: {
        material: "fabric",
        color: colors.mesh,
        weight: { type: "allocated" },
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: { x: rimReach, z: up }, segments: laces },
            { y: pocketDepth, radius: meshFoot, segments: laces },
          ],
          inner: [
            {
              y: 0,
              radius: {
                x: AutoMovieArchetypeMeasure.difference(rimReach, wall),
                z: AutoMovieArchetypeMeasure.difference(up, wall),
              },
              segments: laces,
            },
            { y: pocketDepth, radius: AutoMovieArchetypeMeasure.difference(meshFoot, wall), segments: laces },
          ],
        },
      },
      ports: {},
      yields: { type: "sheet", along: "z", fabric: mesh.fabric, source: mesh.source },
    });
    groups.push({
      index: "lace",
      count,
      atFirst: { uses: { bag: AutoMovieArchetypePart.use(bag) } },
      each: {
        childPorts: {
          bag: {
            [tie]: AutoMovieArchetypeLocalFrame.port(
              AutoMovieArchetypeLocalFrame.quaternion([lx, 0, y], SPORT_FRAMES.Y_TO_POS_Z),
              "support",
            ),
          },
        },
        joins: {
          [tie]: AutoMovieArchetypePart.fixed(
            AutoMovieArchetypePart.ref("frame", tie),
            AutoMovieArchetypePart.ref("bag", tie),
          ),
        },
      },
    });
  }

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      shaft: AutoMovieArchetypePart.use(shaft),
      rim: AutoMovieArchetypePart.use(rimLeaf),
    },
    joins: {
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      rim: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("rim", "base")),
    },
    groups,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      pocket: AutoMovieArchetypePart.ref("frame", "pocket"),
      scoop: AutoMovieArchetypePart.ref("frame", "scoop"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
    },
    sites: {
      pocket: AutoMovieArchetypePart.ref("frame", "pocket"),
      scoop: AutoMovieArchetypePart.ref("frame", "scoop"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
    },
    totalKg: massKg,
  });
}
