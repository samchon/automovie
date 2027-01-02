import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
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
type Section = Bind<IAutoMovieVector3>[];

const STATIONS: readonly number[] = [-1, -0.5, 0, 0.5, 1];

const HOLDER_DRAWING = AutoMovieArchetypeFinish.edged({
  along: "y",
  unit: "x",
  corner: 0.2,
  stations: [
    [0, 0.16],
    [0.12, 0.14],
    [0.3, 0.24],
    [0.6, 0.24],
    [0.82, 0.1],
    [0.94, 0],
    [1, 0],
  ],
});

const BOOT_DRAWING = AutoMovieArchetypeFinish.cut({
  unit: "z",
  stations: [
    [0, 0],
    [0.08, 0],
    [0.12, 0.04],
    [0.72, 0.04],
    [0.75, 0.016],
    [0.82, 0.016],
    [0.86, 0.06],
    [0.97, 0.06],
    [1, 0.09],
  ],
});

/** Declare a hockey skate on its rockered hollow-ground runner with hinged ankle shell. */
export function declareIceSkatePart(input: {
  readonly foot?: M;
  readonly blade?: M;
  readonly wall?: M;
  readonly quarter?: M;
  readonly cuffLength?: M;
  readonly cuffWidth?: M;
  readonly toe?: M;
  readonly flex?: M;
  readonly holderLength?: M;
  readonly holderWidth?: M;
  readonly holderSpacing?: M;
  readonly hollow?: M;
  readonly rocker?: M;
  readonly width?: M;
  readonly sole?: M;
  readonly collar?: M;
  readonly holder?: M;
  readonly steel?: M;
  readonly thickness?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"boot" | "toeCap" | "ankleShell" | "runner" | "edges" | "holders", string>>>;
} = {}): IAutoMoviePartAssembly {
  const foot = input.foot ?? 0.252;
  const blade = input.blade ?? 0.263;
  const wall = input.wall ?? 0.006;
  const quarter = input.quarter ?? 0.055;
  const cuffLength = input.cuffLength ?? 0.13;
  const cuffWidth = input.cuffWidth ?? 0.085;
  const toe = input.toe ?? 0.08;
  const flex = input.flex ?? 15;
  const holderLength = input.holderLength ?? 0.053;
  const holderWidth = input.holderWidth ?? 0.033;
  const holderSpacing = input.holderSpacing ?? 0.088;
  const hollow = input.hollow ?? 0.0127;
  const rocker = input.rocker ?? 2.75;
  const width = input.width ?? 0.1;
  const sole = input.sole ?? 0.045;
  const collar = input.collar ?? 0.115;
  const holder = input.holder ?? 0.029;
  const steel = input.steel ?? 0.015;
  const thickness = input.thickness ?? 0.003;
  const massKg = input.massKg ?? 0.7;
  const colors = {
    boot: "#182432",
    toeCap: "#10161d",
    ankleShell: "#273645",
    runner: "#adb8c0",
    edges: "#c9d2d9",
    holders: "#ecf0ee",
    ...input.colors,
  };

  const grind = AutoMovieArchetypeMeasure.product([
    thickness,
    AutoMovieArchetypeMeasure.ratio(thickness, AutoMovieArchetypeMeasure.product([8, hollow])),
  ]);
  const rise = AutoMovieArchetypeMeasure.product([
    blade,
    AutoMovieArchetypeMeasure.ratio(blade, AutoMovieArchetypeMeasure.product([8, rocker])),
  ]);
  const edgeY = (st: number): M => AutoMovieArchetypeMeasure.product([st * st, rise]);
  const alongZ = (st: number): M => AutoMovieArchetypeMeasure.product([0.5 * st, blade]);
  const halfT = (sign: 1 | -1): M => AutoMovieArchetypeMeasure.product([0.5 * sign, thickness]);

  const ankle = AutoMovieArchetypeMeasure.product([0.5, cuffWidth]);
  const back = AutoMovieArchetypeMeasure.product([-0.5, foot]);
  const heelArc = {
    center: { x: 0, y: AutoMovieArchetypeMeasure.sum([back, ankle]) },
    radii: { x: ankle, y: ankle },
    from: 180,
    to: 360,
  };
  const toeArc = {
    center: { x: 0, y: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, foot]), toe) },
    radii: { x: AutoMovieArchetypeMeasure.product([0.5, width]), y: toe },
    from: 0,
    to: 180,
  };
  const shinArc = {
    center: { x: 0, y: AutoMovieArchetypeMeasure.sum([back, AutoMovieArchetypeMeasure.difference(cuffLength, ankle)]) },
    radii: { x: ankle, y: ankle },
    from: 0,
    to: 180,
  };

  const bootBottom = AutoMovieArchetypeMeasure.sum([steel, holder]);
  const bootTop = AutoMovieArchetypeMeasure.sum([bootBottom, sole]);
  const quarterTop = AutoMovieArchetypeMeasure.sum([bootTop, quarter]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const toZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const hingeFrame = AutoMovieArchetypeLocalFrame.turns(
    [0, quarterTop, AutoMovieArchetypeMeasure.sum([back, cuffLength])],
    [{ axis: "z", degrees: -90 }],
  );

  const mkLeaf = (
    shape: Bind<IAutoMoviePartLeaf.Shape>,
    material: string,
    color: string,
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf => AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated" } },
    ports: { base: { frame: identity, accepts: "both" } },
    ...(drawing === undefined ? {} : { drawing }),
  });

  const bootSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.turns([0, bootTop, AutoMovieArchetypeMeasure.product([-0.25, foot])], []),
  });
  const bladeSite = AutoMovieArchetypeContact.point({ frame: identity });
  const leftEdgeSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([halfT(1), 0, 0], []) });
  const rightEdgeSite = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([halfT(-1), 0, 0], []) });

  const frame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      runnerMount: { frame: identity, accepts: "support" },
      holderFrontMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([steel, AutoMovieArchetypeMeasure.product([0.5, holder])]), AutoMovieArchetypeMeasure.product([0.5, holderSpacing])], []), accepts: "support" },
      holderRearMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([steel, AutoMovieArchetypeMeasure.product([0.5, holder])]), AutoMovieArchetypeMeasure.product([-0.5, holderSpacing])], []), accepts: "support" },
      bootMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([bootBottom, AutoMovieArchetypeMeasure.product([0.5, sole])]), 0], toZ.turns), accepts: "support" },
      quarterMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([bootTop, AutoMovieArchetypeMeasure.product([0.5, quarter])]), 0], toZ.turns), accepts: "support" },
      toeCapMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([quarterTop, AutoMovieArchetypeMeasure.product([0.5, wall])]), 0], toZ.turns), accepts: "support" },
      ankleHinge: { frame: hingeFrame, accepts: "support" },
    },
    { boot: bootSite, blade: bladeSite, leftEdge: leftEdgeSite, rightEdge: rightEdgeSite },
  );

  const ankleFrame = AutoMovieArchetypePart.frame({
    base: { frame: hingeFrame, accepts: "base" },
    shellMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([quarterTop, AutoMovieArchetypeMeasure.product([0.5, collar])]), 0], toZ.turns), accepts: "support" },
  });
  const ankleAssembly = AutoMovieArchetypePart.assemble({
    base: "ankleFrame",
    uses: {
      ankleFrame: AutoMovieArchetypePart.use(ankleFrame),
      ankleShell: AutoMovieArchetypePart.use(mkLeaf(
        { type: "extrusion", outer: [heelArc, shinArc], wall: { thickness: wall }, depth: collar },
        "composite",
        colors.ankleShell,
      )),
    },
    joins: {
      ankleShell: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("ankleFrame", "shellMount"), AutoMovieArchetypePart.ref("ankleShell", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("ankleFrame", "base") },
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    frame: AutoMovieArchetypePart.use(frame),
    runner: AutoMovieArchetypePart.use(mkLeaf({
      type: "loft",
      outer: STATIONS.map((st): Section => {
        const z = alongZ(st);
        const y = AutoMovieArchetypeMeasure.sum([edgeY(st), grind]);
        return [
          { x: halfT(-1), y, z },
          { x: halfT(1), y, z },
          { x: halfT(1), y: steel, z },
          { x: halfT(-1), y: steel, z },
        ];
      }),
    }, "steel", colors.runner)),
    edgeLeft: AutoMovieArchetypePart.use(mkLeaf({
      type: "loft",
      outer: STATIONS.map((st): Section => {
        const z = alongZ(st);
        const y = AutoMovieArchetypeMeasure.sum([edgeY(st), grind]);
        return [{ x: halfT(1), y: edgeY(st), z }, { x: halfT(1), y, z }, { x: 0, y, z }];
      }),
    }, "steel", colors.edges)),
    edgeRight: AutoMovieArchetypePart.use(mkLeaf({
      type: "loft",
      outer: STATIONS.map((st): Section => {
        const z = alongZ(st);
        const y = AutoMovieArchetypeMeasure.sum([edgeY(st), grind]);
        return [{ x: halfT(-1), y: edgeY(st), z }, { x: halfT(-1), y, z }, { x: 0, y, z }];
      }),
    }, "steel", colors.edges)),
    holderFront: AutoMovieArchetypePart.use(mkLeaf(
      { type: "box", width: holderWidth, height: holder, depth: holderLength },
      "plastic", colors.holders, HOLDER_DRAWING,
    )),
    holderRear: AutoMovieArchetypePart.use(mkLeaf(
      { type: "box", width: holderWidth, height: holder, depth: holderLength },
      "plastic", colors.holders, HOLDER_DRAWING,
    )),
    boot: AutoMovieArchetypePart.use(mkLeaf(
      { type: "extrusion", outer: [heelArc, toeArc], depth: sole },
      "composite", colors.boot, BOOT_DRAWING,
    )),
    quarter: AutoMovieArchetypePart.use(mkLeaf(
      { type: "extrusion", outer: [heelArc, toeArc], wall: { thickness: wall }, depth: quarter },
      "composite", colors.boot,
    )),
    toeCap: AutoMovieArchetypePart.use(mkLeaf(
      { type: "extrusion", outer: [toeArc], depth: wall },
      "plastic", colors.toeCap,
    )),
    ankleShell: AutoMovieArchetypePart.use(ankleAssembly),
  };

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins: {
      runner: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "runnerMount"), AutoMovieArchetypePart.ref("runner", "base")),
      edgeLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "runnerMount"), AutoMovieArchetypePart.ref("edgeLeft", "base")),
      edgeRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "runnerMount"), AutoMovieArchetypePart.ref("edgeRight", "base")),
      holderFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "holderFrontMount"), AutoMovieArchetypePart.ref("holderFront", "base")),
      holderRear: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "holderRearMount"), AutoMovieArchetypePart.ref("holderRear", "base")),
      boot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bootMount"), AutoMovieArchetypePart.ref("boot", "base")),
      quarter: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "quarterMount"), AutoMovieArchetypePart.ref("quarter", "base")),
      toeCap: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "toeCapMount"), AutoMovieArchetypePart.ref("toeCap", "base")),
      ankle: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "ankleHinge"), AutoMovieArchetypePart.ref("ankleShell", "base"), [0, flex]),
    },
    controls: { ankle: { joint: "ankle" } },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites: {
      boot: AutoMovieArchetypePart.ref("frame", "boot"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
      leftEdge: AutoMovieArchetypePart.ref("frame", "leftEdge"),
      rightEdge: AutoMovieArchetypePart.ref("frame", "rightEdge"),
    },
    totalKg: massKg,
  });
}
