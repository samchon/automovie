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

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeToilet } from "../../../templates/architecture/AutoMovieArchetypeToilet";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);

/**
 * Declare a toilet with its back at `Z = 0`, whose seat ring and lid turn on one line behind the
 * ring.
 */
export function declareToiletPart(bands: typeof AutoMovieArchetypeToilet.BANDS, params: AutoMovieArchetypeToilet.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass = 38, source, open = 90, flush: own, drawings, ...stated } = params;
  const usePublished = (source ?? "published") === "published";
  const flush: AutoMovieArchetypeToilet.IFlush = {
    aside: own?.aside ?? 0.05,
    below: own?.below ?? 0.06,
    stand: own?.stand ?? 0.025,
    length: own?.length ?? 0.075,
    thick: own?.thick ?? 0.014,
    turn: own?.turn ?? 25,
  };
  const width: Measure = stated.width ?? 0.37;
  const length: Measure = stated.length ?? 0.756;
  const seatHeight: Measure = stated.seat ?? 0.4575;
  const seatDepth: Measure = stated.seatDepth ?? 0.422;
  const openingWidth: Measure = stated.openingWidth ?? 0.22;
  const openingDepth: Measure = stated.openingDepth ?? 0.29;
  const wallGap: Measure = stated.wallGap ?? 0.019;
  const tankWidth: Measure = stated.tankWidth ?? 0.46;
  const tankDepth: Measure = stated.tankDepth ?? 0.219;
  const tankTop: Measure = stated.tankTop ?? 0.794;
  const ringThick: Measure = stated.ring ?? 0.025;
  const lidThick: Measure = stated.lid ?? 0.02;
  const wellDepth: Measure = stated.wellDepth ?? 0.2;
  const floorWidth: Measure = stated.floorWidth ?? 0.12;
  const floorDepth: Measure = stated.floorDepth ?? 0.16;
  const footWidth: Measure = stated.footWidth ?? 0.24;
  const footDepth: Measure = stated.footDepth ?? 0.34;

  const outer: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const negOuter: Measure = AutoMovieArchetypeMeasure.product([-1, outer]);
  const inner: Measure = AutoMovieArchetypeMeasure.product([0.5, openingWidth]);
  const negInner: Measure = AutoMovieArchetypeMeasure.product([-1, inner]);
  const foot: Measure = AutoMovieArchetypeMeasure.product([0.5, footWidth]);
  const negFoot: Measure = AutoMovieArchetypeMeasure.product([-1, foot]);
  const rim: Measure = AutoMovieArchetypeMeasure.difference(seatHeight, ringThick);
  const under: Measure = AutoMovieArchetypeMeasure.difference(rim, wellDepth);
  const back: Measure = AutoMovieArchetypeMeasure.difference(length, seatDepth);
  const centre: Measure = AutoMovieArchetypeMeasure.difference(length, outer);
  const rear: Measure = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([centre, inner]), openingDepth);
  const front: Measure = AutoMovieArchetypeMeasure.sum([wallGap, tankDepth]);
  const half = { from: 0, to: 180 } as const;

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const ringPorts: Record<string, IAutoMoviePartPort> = {};
  const lidPorts: Record<string, IAutoMoviePartPort> = {};
  const flushPorts: Record<string, IAutoMoviePartPort> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {};

  const addSolid = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    key: string,
    material: AutoMovieArchetypeMatter.Kind,
    shape: IAutoMoviePartLeaf["element"]["shape"],
    at: Point,
    share: number,
    out?: readonly [number, number, number],
  ): void => {
    const id = `${member}-${key}`;
    const matter = AutoMovieArchetypeMatter.weighed(material);
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight: { type: "allocated", share } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const mount = `solid-${key}`;
    const frame = out === undefined
      ? AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1])
      : AutoMovieArchetypeLocalFrame.facing(at, out, out[0] !== 0 ? [0, 0, 1] : [1, 0, 0]);
    memberPorts[mount] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, mount), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const addBlock = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    key: string,
    material: AutoMovieArchetypeMatter.Kind,
    low: Point,
    high: Point,
    share: number,
  ): void => {
    addSolid(
      member,
      memberPorts,
      key,
      material,
      {
        type: "box",
        width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
        height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
        depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
      },
      [
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ],
      share,
    );
  };

  const addHorseshoe = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    prefix: string,
    material: AutoMovieArchetypeMatter.Kind,
    low: Measure,
    high: Measure,
    kg: number,
  ): void => {
    addSolid(
      member,
      memberPorts,
      `${prefix}Bow`,
      material,
      {
        type: "tube",
        arc: half,
        stations: [
          { y: 0, outer, inner },
          { y: AutoMovieArchetypeMeasure.difference(high, low), outer, inner },
        ],
      },
      [0, low, centre],
      2 * kg,
    );
    addBlock(member, memberPorts, `${prefix}Right`, material, [negOuter, low, rear], [negInner, high, centre], kg);
    addBlock(member, memberPorts, `${prefix}Left`, material, [inner, low, rear], [outer, high, centre], kg);
    addBlock(member, memberPorts, `${prefix}Back`, material, [negOuter, low, back], [outer, high, rear], kg);
  };

  addHorseshoe("body", bodyPorts, "bowl", "porcelain", under, rim, 3);
  addSolid(
    "body",
    bodyPorts,
    "foot",
    "porcelain",
    { type: "tube", stations: [{ y: 0, outer: foot, inner: 0 }, { y: under, outer, inner: 0 }] },
    [0, 0, centre],
    6,
  );
  addBlock("body", bodyPorts, "pedestal", "porcelain", [negFoot, 0, rear], [foot, under, centre], 3);
  addBlock("body", bodyPorts, "rear", "porcelain", [negFoot, 0, wallGap], [foot, rim, back], 5);
  addBlock("body", bodyPorts, "throat", "porcelain", [negFoot, 0, back], [foot, under, rear], 1);
  addBlock(
    "body",
    bodyPorts,
    "tank",
    "porcelain",
    [AutoMovieArchetypeMeasure.product([-0.5, tankWidth]), rim, wallGap],
    [AutoMovieArchetypeMeasure.product([0.5, tankWidth]), tankTop, front],
    12,
  );

  const liftFrame = AutoMovieArchetypeLocalFrame.facing([0, seatHeight, back], [-1, 0, 0], [0, 0, 1]);
  bodyPorts.ringMount = AutoMovieArchetypeLocalFrame.port(liftFrame, "support");
  bodyPorts.lidMount = AutoMovieArchetypeLocalFrame.port(liftFrame, "support");
  ringPorts.root = AutoMovieArchetypeLocalFrame.port(liftFrame, "base");
  lidPorts.root = AutoMovieArchetypeLocalFrame.port(liftFrame, "base");

  addHorseshoe("ring", ringPorts, "ring", "polypropylene", rim, seatHeight, 0.25);
  const seatSite: Site = AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, seatHeight, length], [0, 0, 0, 1]),
    width,
    depth: seatDepth,
  });
  ringPorts.seat = AutoMovieArchetypeLocalFrame.port(seatSite.frame, "support");
  ports.seat = AutoMovieArchetypePart.ref("ring", "seat");
  sites.seat = AutoMovieArchetypePart.ref("ring", "seat");

  addSolid(
    "lid",
    lidPorts,
    "bow",
    "polypropylene",
    {
      type: "tube",
      arc: half,
      stations: [{ y: 0, outer, inner: 0 }, { y: lidThick, outer, inner: 0 }],
    },
    [0, seatHeight, centre],
    0.7,
  );
  addBlock("lid", lidPorts, "plate", "polypropylene", [negOuter, seatHeight, back], [outer, AutoMovieArchetypeMeasure.sum([seatHeight, lidThick]), centre], 0.8);

  const pivotX: Measure = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([-0.5, tankWidth]), flush.aside]);
  const pivotY: Measure = AutoMovieArchetypeMeasure.difference(tankTop, flush.below);
  const pivotZ: Measure = AutoMovieArchetypeMeasure.sum([front, flush.stand]);
  const thick: Measure = 0.5 * flush.thick;
  const end: Measure = AutoMovieArchetypeMeasure.sum([pivotX, flush.length]);
  const flushFrame = AutoMovieArchetypeLocalFrame.facing([pivotX, pivotY, pivotZ], [0, 0, -1], [1, 0, 0]);
  bodyPorts.flushMount = AutoMovieArchetypeLocalFrame.port(flushFrame, "support");
  flushPorts.root = AutoMovieArchetypeLocalFrame.port(flushFrame, "base");

  addSolid(
    "flush",
    flushPorts,
    "stem",
    "steel",
    { type: "tube", stations: [{ y: 0, outer: thick, inner: 0 }, { y: flush.stand, outer: thick, inner: 0 }] },
    [pivotX, pivotY, front],
    0.03,
    [0, 0, 1],
  );
  addSolid(
    "flush",
    flushPorts,
    "lever",
    "steel",
    {
      type: "strut",
      from: { part: null, offset: { x: pivotX, y: pivotY, z: pivotZ } },
      to: { part: null, offset: { x: end, y: pivotY, z: pivotZ } },
      wall: { from: { outer: thick, inner: 0 }, to: { outer: thick, inner: 0 } },
    },
    [0, 0, 0],
    0.07,
  );
  const flushGripSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [AutoMovieArchetypeMeasure.sum([pivotX, 0.5 * flush.length]), pivotY, pivotZ],
      [0, 1, 0],
      [1, 0, 0],
    ),
    length: flush.length,
    radius: thick,
  });
  flushPorts.flushGrip = AutoMovieArchetypeLocalFrame.port(flushGripSite.frame, "support");
  ports.flushGrip = AutoMovieArchetypePart.ref("flush", "flushGrip");
  sites.flushGrip = AutoMovieArchetypePart.ref("flush", "flushGrip");

  joins.ring = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "ringMount"), AutoMovieArchetypePart.ref("ring", "root"), [0, open]);
  joins.lid = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "lidMount"), AutoMovieArchetypePart.ref("lid", "root"), [0, open], { home: open });
  joins.flush = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "flushMount"), AutoMovieArchetypePart.ref("flush", "root"), [0, flush.turn]);

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, {}));
  uses.ring = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ringPorts, { seat: seatSite }));
  uses.lid = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(lidPorts, {}));
  uses.flush = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(flushPorts, { flushGrip: flushGripSite }));

  const numeric: Record<string, number> = {};
  const bindings: Record<string, Measure> = {};
  for (const [k, v] of Object.entries({
    length: usePublished || stated.length !== undefined ? length : undefined,
    seat: usePublished || stated.seat !== undefined ? seatHeight : undefined,
    seatDepth: usePublished || stated.seatDepth !== undefined ? seatDepth : undefined,
    tankDepth: usePublished || stated.tankDepth !== undefined ? tankDepth : undefined,
    tankTop: usePublished || stated.tankTop !== undefined ? tankTop : undefined,
    tankWidth: usePublished || stated.tankWidth !== undefined ? tankWidth : undefined,
    wallGap: usePublished || stated.wallGap !== undefined ? wallGap : undefined,
    width, openingWidth, openingDepth, ring: ringThick, lid: lidThick,
    wellDepth, floorWidth, floorDepth, footWidth, footDepth, mass,
  })) {
    if (typeof v === "number") numeric[k] = v;
    else if (v !== undefined) bindings[k] = v;
  }
  const reqToilet = (key: string) =>
    AutoMovieArchetypeDraw.limitRange<AutoMovieArchetypeToilet.Dimension>("m", 0, null, `The specimen has a ${key}.`, { open: "minimum", required: true as const });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    bindings,
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeToilet.Dimension>({
      family: "toilet",
      units: {
        length: "m", seat: "m", seatDepth: "m", tankDepth: "m", tankTop: "m",
        tankWidth: "m", wallGap: "m", floorDepth: "m", floorWidth: "m",
        footDepth: "m", footWidth: "m", lid: "m", mass: "kg",
        openingDepth: "m", openingWidth: "m", ring: "m", wellDepth: "m", width: "m",
      },
      fixed: numeric,
      ...(usePublished ? { bands } : {}),
      choices: {
        source: {
          value: usePublished ? "published" : "specimen",
          options: {
            published: {},
            specimen: {
              limits: {
                length: reqToilet("length"),
                seat: reqToilet("seat"),
                seatDepth: reqToilet("seatDepth"),
                tankDepth: reqToilet("tankDepth"),
                tankTop: reqToilet("tankTop"),
                tankWidth: reqToilet("tankWidth"),
                wallGap: reqToilet("wallGap"),
              },
            },
          },
        },
      },
      limits: {
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "The toilet has a mass."),
      },
      constraints: [
        { terms: { width: 1, openingWidth: -1 }, minimum: 0, open: "minimum", reason: "The opening lies inside the seat ring." },
        { terms: { seatDepth: 1, floorDepth: -1 }, minimum: 0, open: "minimum", reason: "The bowl's hollow lies inside its wall." },
        { terms: { width: 1, floorWidth: -1 }, minimum: 0, open: "minimum", reason: "The bowl's hollow lies inside its wall." },
        { terms: { seat: 1, ring: -1, wellDepth: -1 }, minimum: 0, open: "minimum", reason: "The bowl's floor lies above the room's." },
      ],
    }),
    uses,
    joins,
    ports,
    sites,
    controls: {
      ring: { joint: "ring" },
      lid: { joint: "lid" },
      flush: { joint: "flush" },
    },
    rig: {
      couplings: [
        {
          type: "sum",
          id: "lidOverRing",
          terms: [
            { coordinate: { of: "lid" }, factor: 1 },
            { coordinate: { of: "ring" }, factor: -1 },
          ],
          range: { least: 0, most: open },
        },
      ],
    },
    totalKg: mass,
  });
}
