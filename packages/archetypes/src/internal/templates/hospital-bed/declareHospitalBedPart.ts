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
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeHospitalBed } from "../../../templates/furniture/AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeWheelModule } from "../../../templates/vehicles/AutoMovieArchetypeWheelModule";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Matter = ReturnType<typeof AutoMovieArchetypeMatter.weighed>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const CASTERS = [[1, 1, 1], [2, -1, 1], [3, 1, -1], [4, -1, -1]] as const;

/** Declare a hospital bed whose litter lifts, whose backrest turns up and whose rails drop. */
export function declareHospitalBedPart(params: AutoMovieArchetypeHospitalBed.IPartParams = {}): IAutoMoviePartAssembly {
  const { build: own, mass = 200, squeeze, drawings, ...stated } = params;
  const b = {
    lowest: own?.lowest ?? 0.368,
    highest: own?.highest ?? 0.737,
    caster: own?.caster ?? 0.152,
    casterWidth: own?.casterWidth ?? 0.03,
    casterRoom: own?.casterRoom ?? 0.02,
    casterMount: own?.casterMount ?? 0.5,
    casterTrail: own?.casterTrail ?? 0.03,
    casterArm: own?.casterArm ?? 0.008,
    casterSpread: own?.casterSpread ?? 1 / 3,
    chassis: own?.chassis ?? 0.06,
    column: own?.column ?? 0.06,
    columnPlace: own?.columnPlace ?? 0.25,
    columnFloor: own?.columnFloor ?? 0.05,
    columnWall: own?.columnWall ?? 0.009,
    columnPlay: own?.columnPlay ?? 0.001,
    deck: own?.deck ?? 0.04,
    panel: own?.panel ?? 0.02,
    backrest: own?.backrest ?? 0.4,
    backrestTurn: own?.backrestTurn ?? 60,
  };
  const width: Measure = stated.width ?? 0.91;
  const length: Measure = stated.length ?? 2.13;
  const overallLength: Measure = stated.overallLength ?? 2.394;
  const overallWidth: Measure = stated.overallWidth ?? 1.016;
  const litter: Measure = stated.litter ?? 0.5525;
  const thickness: Measure = stated.thickness ?? 0.15;
  const railRise: Measure = stated.rail ?? 0.22;

  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const negX: Measure = AutoMovieArchetypeMeasure.product([-1, x]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const negZ: Measure = AutoMovieArchetypeMeasure.product([-1, z]);
  const end: Measure = AutoMovieArchetypeMeasure.product([0.5, overallLength]);
  const crease: Measure = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(b.backrest, 0.5), length]);
  const frameY: Measure = AutoMovieArchetypeMeasure.difference(litter, b.panel);
  const top: Measure = AutoMovieArchetypeMeasure.sum([litter, thickness]);
  const railPanel: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(overallWidth, width)]);
  const track: Measure = AutoMovieArchetypeMeasure.product([b.casterSpread, width]);
  const under: Measure = AutoMovieArchetypeMeasure.sum([b.panel, b.deck]);
  const halfCasterWidth: Measure = AutoMovieArchetypeMeasure.product([0.5, b.casterWidth]);
  const halfChassis: Measure = AutoMovieArchetypeMeasure.product([0.5, b.chassis]);

  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, b.caster]);
  const underside: Measure = AutoMovieArchetypeMeasure.sum([b.caster, b.casterRoom]);
  const mountHeight: Measure = AutoMovieArchetypeMeasure.product([b.casterMount, b.casterRoom]);
  const mountY: Measure = AutoMovieArchetypeMeasure.difference(underside, mountHeight);
  const arm: Measure = AutoMovieArchetypeMeasure.sum([halfCasterWidth, b.casterArm]);
  const plate: Measure = AutoMovieArchetypeMeasure.sum([arm, b.casterArm]);
  const axle: Measure = AutoMovieArchetypeMeasure.difference(end, radius);
  const pivot: Measure = AutoMovieArchetypeMeasure.difference(axle, b.casterTrail);
  const place: Measure = AutoMovieArchetypeMeasure.product([b.columnPlace, overallLength]);
  const side: Measure = AutoMovieArchetypeMeasure.sum([track, halfCasterWidth]);
  const beamEnd: Measure = AutoMovieArchetypeMeasure.sum([pivot, plate]);
  const inner: Measure = AutoMovieArchetypeMeasure.difference(side, b.chassis);
  const midChassis: Measure = AutoMovieArchetypeMeasure.sum([underside, halfChassis]);
  const stage: Measure = AutoMovieArchetypeMeasure.difference(
    AutoMovieArchetypeMeasure.difference(b.lowest, under),
    b.columnFloor,
  );
  const raised: Measure = AutoMovieArchetypeMeasure.difference(litter, b.lowest);
  const down: Measure = AutoMovieArchetypeMeasure.product([-1, raised]);
  const up: Measure = AutoMovieArchetypeMeasure.difference(b.highest, litter);
  const steel = AutoMovieArchetypeMatter.weighed("steel");
  const foam = AutoMovieArchetypeMatter.weighed("polyurethaneFoam");
  const poly = AutoMovieArchetypeMatter.weighed("polypropylene");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const liftPorts: Record<string, IAutoMoviePartPort> = {};
  const stagePorts: Record<string, IAutoMoviePartPort> = {};
  const backPorts: Record<string, IAutoMoviePartPort> = {};
  const liftSites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    lift: { joint: "lift" },
    liftStage: { joint: "liftStage" },
    backrestTurn: { joint: "backrestTurn" },
    brake: { channel: "brake" },
  };
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};

  const addBlock = (member: string, mp: Record<string, IAutoMoviePartPort>, key: string, matter: Matter, low: Point, high: Point, share: number | Measure, yields?: IAutoMoviePartLeaf["yields"]): void => {
    const id = `${member}-${key}`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: {
          type: "box",
          width: AutoMovieArchetypeMeasure.difference(high[0], low[0]),
          height: AutoMovieArchetypeMeasure.difference(high[1], low[1]),
          depth: AutoMovieArchetypeMeasure.difference(high[2], low[2]),
        },
        weight: { type: "allocated", share: share as number },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(drawing === undefined ? {} : { drawing }),
      ...(yields === undefined ? {} : { yields }),
    }));
    mp[`solid-${key}`] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[0], high[0]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[1], high[1]])]),
        AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([low[2], high[2]])]),
      ], [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, `solid-${key}`), AutoMovieArchetypePart.ref(id, "origin"));
  };

  const addColumnCopies = (member: string, mp: Record<string, IAutoMoviePartPort>, index: 0 | 1 | 2): void => {
    const id = `${member}-column`;
    const outer: Measure = index === 0
      ? b.column
      : AutoMovieArchetypeMeasure.difference(
          b.column,
          AutoMovieArchetypeMeasure.product([index, AutoMovieArchetypeMeasure.sum([b.columnWall, b.columnPlay])]),
        );
    const innerR: Measure = index === 2 ? 0 : AutoMovieArchetypeMeasure.difference(outer, b.columnWall);
    const foot = AutoMovieArchetypeMeasure.sum([b.columnFloor, AutoMovieArchetypeMeasure.product([0.5, index, raised])]);
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.repeat(
      AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          ...steel,
          shape: { type: "tube", stations: [{ y: 0, outer, inner: innerR }, { y: stage, outer, inner: innerR }] },
          weight: { type: "allocated", share: 4 },
        },
        ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
        ...(drawing === undefined ? {} : { drawing }),
      })),
      [{ key: "head" }, { key: "foot" }],
    );
    for (const [copy, pz] of [["head", AutoMovieArchetypeMeasure.product([-1, place])], ["foot", place]] as const) {
      mp[`solid-column-${copy}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, foot, pz], [0, 0, 0, 1]), "support");
      joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, `solid-column-${copy}`), AutoMovieArchetypePart.ref(id, "origin", copy));
    }
  };

  addColumnCopies("body", bodyPorts, 0);
  addColumnCopies("liftStage", stagePorts, 1);
  addColumnCopies("lift", liftPorts, 2);

  uses["body-beam"] = AutoMovieArchetypePart.repeat(
    AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...steel, shape: { type: "box", width: b.chassis, height: b.chassis, depth: AutoMovieArchetypeMeasure.product([2, beamEnd]) }, weight: { type: "allocated", share: 8 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    [{ key: "left" }, { key: "right" }],
  );
  for (const [copy, bx] of [
    ["left", AutoMovieArchetypeMeasure.difference(side, halfChassis)],
    ["right", AutoMovieArchetypeMeasure.difference(halfChassis, side)],
  ] as const) {
    bodyPorts[`solid-beam-${copy}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([bx, midChassis, 0], [0, 0, 0, 1]), "support");
    joins[`body-beam-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-beam-${copy}`), AutoMovieArchetypePart.ref("body-beam", "origin", copy));
  }
  const topChassis: Measure = AutoMovieArchetypeMeasure.sum([underside, b.chassis]);
  for (const at of ["Head", "Foot"] as const) {
    for (const hand of ["Left", "Right"] as const) {
      const pz = AutoMovieArchetypeMeasure.product([at === "Foot" ? 1 : -1, place]);
      const lowX: Measure = hand === "Left" ? b.column : AutoMovieArchetypeMeasure.product([-1, inner]);
      const highX: Measure = hand === "Left" ? inner : AutoMovieArchetypeMeasure.product([-1, b.column]);
      addBlock("body", bodyPorts, `arm${at}${hand}`, steel, [lowX, underside, AutoMovieArchetypeMeasure.difference(pz, halfChassis)], [highX, topChassis, AutoMovieArchetypeMeasure.sum([pz, halfChassis])], 1.5);
    }
  }

  const liftFrame = AutoMovieArchetypeLocalFrame.facing([0, underside, 0], [0, 1, 0], [1, 0, 0]);
  bodyPorts.liftMount = AutoMovieArchetypeLocalFrame.port(liftFrame, "support");
  bodyPorts.liftStageMount = AutoMovieArchetypeLocalFrame.port(liftFrame, "support");
  liftPorts.root = AutoMovieArchetypeLocalFrame.port(liftFrame, "base");
  stagePorts.root = AutoMovieArchetypeLocalFrame.port(liftFrame, "base");
  joins.lift = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "liftMount"), AutoMovieArchetypePart.ref("lift", "root"), [down, up]);
  joins.liftStage = AutoMovieArchetypePart.slide(
    AutoMovieArchetypePart.ref("body", "liftStageMount"),
    AutoMovieArchetypePart.ref("liftStage", "root"),
    [AutoMovieArchetypeMeasure.product([0.5, down]), AutoMovieArchetypeMeasure.product([0.5, up])],
    { drive: "follower" },
  );

  addBlock("lift", liftPorts, "frame", steel, [negX, AutoMovieArchetypeMeasure.difference(frameY, b.deck), AutoMovieArchetypeMeasure.product([-1, end])], [x, frameY, end], 50);
  addBlock("lift", liftPorts, "panel", steel, [negX, frameY, crease], [x, litter, z], 18);
  addBlock("lift", liftPorts, "mattress", foam, [negX, litter, crease], [x, top, z], 9, squeeze);
  for (const [key, site] of [
    ["top", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, top, 0], [0, 1, 0], [1, 0, 0]), width, depth: length })],
    ["leftSide", AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.facing([x, top, 0], [0, 1, 0], [0, 0, -1]), width: length, depth: x })],
    ["rightSide", AutoMovieArchetypeContact.seat({ frame: AutoMovieArchetypeLocalFrame.facing([negX, top, 0], [0, 1, 0], [0, 0, 1]), width: length, depth: x })],
  ] as const) {
    liftPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    liftSites[key] = site;
    ports[key] = AutoMovieArchetypePart.ref("lift", key);
    sites[key] = AutoMovieArchetypePart.ref("lift", key);
  }

  const backFrame = AutoMovieArchetypeLocalFrame.facing([0, top, crease], [1, 0, 0], [0, 0, -1]);
  liftPorts.backrestTurnMount = AutoMovieArchetypeLocalFrame.port(backFrame, "support");
  backPorts.root = AutoMovieArchetypeLocalFrame.port(backFrame, "base");
  addBlock("backrestTurn", backPorts, "panel", steel, [negX, frameY, negZ], [x, litter, crease], 12);
  addBlock("backrestTurn", backPorts, "mattress", foam, [negX, litter, negZ], [x, top, crease], 6, squeeze);
  const backSite: Site = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.facing([0, top, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(crease, z)])], [0, 1, 0], [1, 0, 0]),
    width,
    depth: AutoMovieArchetypeMeasure.product([b.backrest, length]),
  });
  backPorts.backrest = AutoMovieArchetypeLocalFrame.port(backSite.frame, "support");
  ports.backrest = AutoMovieArchetypePart.ref("backrestTurn", "backrest");
  sites.backrest = AutoMovieArchetypePart.ref("backrestTurn", "backrest");
  joins.backrestTurn = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("lift", "backrestTurnMount"), AutoMovieArchetypePart.ref("backrestTurn", "root"), [0, b.backrestTurn]);

  const couplings: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>[number][] = [
    AutoMovieArchetypeCoupling.follow({ id: "liftStageFollows", leader: "lift", follower: "liftStage" }, 0.5),
  ];
  const channels: NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["channels"]>[number][] = [
    { id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    { id: "leftRailRelease", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    { id: "rightRailRelease", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
  ];

  for (const [key, sx, sz] of CASTERS) {
    const swivel = `caster${key}Swivel`;
    const roll = `caster${key}Roll`;
    const cx = AutoMovieArchetypeMeasure.product([sx, track]);
    const pz = AutoMovieArchetypeMeasure.product([sz, pivot]);
    const az = AutoMovieArchetypeMeasure.product([sz, axle]);
    const inward = AutoMovieArchetypeMeasure.product([sx, AutoMovieArchetypeMeasure.difference(track, arm)]);
    const swFrame = AutoMovieArchetypeLocalFrame.facing([cx, underside, pz], [0, 1, 0], [0, 0, sz]);
    bodyPorts[`${swivel}Mount`] = AutoMovieArchetypeLocalFrame.port(swFrame, "support");
    const sp: Record<string, IAutoMoviePartPort> = { root: AutoMovieArchetypeLocalFrame.port(swFrame, "base") };
    uses[`${swivel}-mount`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...steel, shape: { type: "tube", stations: [{ y: 0, outer: plate, inner: 0 }, { y: mountHeight, outer: plate, inner: 0 }] }, weight: { type: "allocated", share: 0.3 } },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    sp["solid-mount"] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([cx, mountY, pz], [0, 0, 0, 1]), "support");
    joins[`${swivel}-mount`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(swivel, "solid-mount"), AutoMovieArchetypePart.ref(`${swivel}-mount`, "origin"));
    uses[`${swivel}-fork`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...steel,
        shape: {
          type: "strut",
          from: { part: null, offset: { x: inward, y: radius, z: az } },
          to: { part: null, offset: { x: inward, y: mountY, z: pz } },
          wall: { from: { outer: b.casterArm, inner: 0 }, to: { outer: b.casterArm, inner: 0 } },
        },
        weight: { type: "allocated", share: 0.2 },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    sp["solid-fork"] = AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support");
    joins[`${swivel}-fork`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(swivel, "solid-fork"), AutoMovieArchetypePart.ref(`${swivel}-fork`, "origin"));
    const rollFrame = AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(cx, halfCasterWidth), radius, az], [1, 0, 0], [0, 0, 1]);
    sp[`${roll}Mount`] = AutoMovieArchetypeLocalFrame.port(rollFrame, "support");
    uses[swivel] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(sp, {}));
    joins[swivel] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", `${swivel}Mount`), AutoMovieArchetypePart.ref(swivel, "root"), "endless");
    controls[swivel] = { joint: swivel };

    const tyre = AutoMovieArchetypeWheelModule.tyre({ radius, width: b.casterWidth, material: "rubber", weight: { type: "measured", kg: 0.8 } });
    uses[roll] = AutoMovieArchetypePart.use(tyre);
    joins[roll] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(swivel, `${roll}Mount`), AutoMovieArchetypePart.ref(roll, "seat"), "endless");
    controls[roll] = { joint: roll };
    ports[`${roll}Mark`] = AutoMovieArchetypePart.ref(roll, "mark");
    bands[`${roll}Road`] = {
      at: AutoMovieArchetypePart.ref(roll, "tread"),
      axis: { joint: roll },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius,
      interval: [0, b.casterWidth],
      material: "rubber",
    };
    couplings.push(
      AutoMovieArchetypeCoupling.brake({ id: `${swivel}Lock`, leader: "brake", follower: swivel }, { least: 0, most: 0 }),
      AutoMovieArchetypeCoupling.brake({ id: `${roll}Lock`, leader: "brake", follower: roll }, { least: 0, most: 0 }),
    );
  }

  const outerRail = AutoMovieArchetypeMeasure.sum([x, railPanel]);
  const railTop = AutoMovieArchetypeMeasure.sum([litter, thickness, railRise]);
  for (const [sideName, sign] of [["left", 1], ["right", -1]] as const) {
    const member = `${sideName}RailDrop`;
    const rel = `${sideName}RailRelease`;
    const railFrame = AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([sign, x]), litter, 0], [0, -1, 0], [0, 0, 1]);
    liftPorts[`${member}Mount`] = AutoMovieArchetypeLocalFrame.port(railFrame, "support");
    const mp: Record<string, IAutoMoviePartPort> = { root: AutoMovieArchetypeLocalFrame.port(railFrame, "base") };
    addBlock(member, mp, "rail", poly, [sign === 1 ? x : AutoMovieArchetypeMeasure.product([-1, outerRail]), litter, negZ], [sign === 1 ? outerRail : negX, railTop, z], 6);
    const gripName = `${sideName}RailGrip`;
    const gripSite: Site = AutoMovieArchetypeContact.ledge({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, railPanel])])]), AutoMovieArchetypeMeasure.difference(railTop, AutoMovieArchetypeMeasure.product([0.5, railPanel])), 0],
        [sign, 0, 0],
        [0, 0, 1],
      ),
      length,
      thickness: railPanel,
    });
    mp[gripName] = AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support");
    uses[member] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mp, { [gripName]: gripSite }));
    joins[member] = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("lift", `${member}Mount`), AutoMovieArchetypePart.ref(member, "root"), [0, railRise]);
    controls[member] = { joint: member };
    controls[rel] = { channel: rel };
    ports[gripName] = AutoMovieArchetypePart.ref(member, gripName);
    sites[gripName] = AutoMovieArchetypePart.ref(member, gripName);
    couplings.push({
      type: "sum",
      id: `${member}Catch`,
      terms: [{ coordinate: { of: member }, factor: 1 }],
      range: { least: 0, most: 0 },
      while: [
        { coordinate: { of: member }, range: { least: 0, most: 0 } },
        { coordinate: { of: rel }, range: { least: 0, most: 0 } },
      ],
    });
  }

  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, {}));
  uses.lift = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(liftPorts, liftSites));
  uses.liftStage = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(stagePorts, {}));
  uses.backrestTurn = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(backPorts, { backrest: backSite }));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    bands,
    rig: {
      channels,
      couplings,
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror",
          across: "x",
          pairs: [
            ["caster1Swivel", "caster2Swivel"],
            ["caster3Swivel", "caster4Swivel"],
            ["caster1Roll", "caster2Roll"],
            ["caster3Roll", "caster4Roll"],
            ["leftSide", "rightSide"],
            ["leftRailGrip", "rightRailGrip"],
            ["leftRailDrop", "rightRailDrop"],
            ["leftRailRelease", "rightRailRelease"],
          ],
          opposed: CASTERS.map(([k]) => `caster${k}Swivel`),
        }),
      ],
    },
    totalKg: mass,
  });
}
