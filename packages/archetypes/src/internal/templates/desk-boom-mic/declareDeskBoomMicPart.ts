import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeDeskBoomMic } from "../../../templates/music/AutoMovieArchetypeDeskBoomMic";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const PLASTIC = AutoMovieArchetypeMatter.weighed("plastic");
const RUBBER = AutoMovieArchetypeMatter.weighed("rubber");
const FABRIC = AutoMovieArchetypeMatter.weighed("fabric");
const CORDS = [["cordLeft", 1, 0], ["cordRight", -1, 0], ["cordTop", 0, 1], ["cordBottom", 0, -1]] as const;

/** A spring arm clamped to a desk's back edge, its microphone in a shock ring toward `+Z`. */
export function declareDeskBoomMicPart(params: AutoMovieArchetypeDeskBoomMic.IPartParams = {}): IAutoMoviePartAssembly {
  const b = {
    post: params.build?.post ?? 1.4,
    lowerSpring: params.build?.springs?.lower ?? { from: 0.55, to: 0.9 },
    upperSpring: params.build?.springs?.upper ?? { from: 0.1, to: 0.5 },
    ring: params.build?.ring ?? { radius: 1, tube: 0.08, cord: 0.03 },
    popArm: params.build?.popArm ?? 0.4,
  };
  const clampWidth: Measure = params.clampWidth ?? 0.05;
  const clampDepth: Measure = params.clampDepth ?? 0.07;
  const jawThickness: Measure = params.jawThickness ?? 0.012;
  const tableThickness: Measure = params.tableThickness ?? 0.03;
  const postHeight: Measure = params.postHeight ?? 0.08;
  const armDiameter: Measure = params.armDiameter ?? 0.022;
  const lowerRise: Measure = params.lowerRise ?? 0.3;
  const lowerReach: Measure = params.lowerReach ?? 0.15;
  const upperDrop: Measure = params.upperDrop ?? 0.08;
  const upperReach: Measure = params.upperReach ?? 0.28;
  const springDiameter: Measure = params.springDiameter ?? 0.01;
  const micDiameter: Measure = params.micDiameter ?? 0.05;
  const micLength: Measure = params.micLength ?? 0.16;
  const popDiameter: Measure = params.popDiameter ?? 0.14;
  const popThickness: Measure = params.popThickness ?? 0.006;
  const popGap: Measure = params.popGap ?? 0.05;
  const popTravel: Measure = params.popTravel ?? 0.1;
  const yawTravel: Measure = params.yawTravel ?? 170;
  const lowerTravel: Measure = params.lowerTravel ?? 40;
  const upperTravel: Measure = params.upperTravel ?? 40;
  const headDown: Measure = params.headDown ?? 15;
  const headUp: Measure = params.headUp ?? 40;
  const kg: number | undefined = params.kg ?? (Object.keys(params).length === 0 ? 1.6 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const arm: Measure = AutoMovieArchetypeMeasure.product([0.5, armDiameter]);
  const spring: Measure = AutoMovieArchetypeMeasure.product([0.5, springDiameter]);
  const lowerLength: Measure = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.power(lowerRise, 2),
      AutoMovieArchetypeMeasure.power(lowerReach, 2),
    ]),
  );

  const shoulder: Point = [0, AutoMovieArchetypeMeasure.sum([jawThickness, postHeight]), AutoMovieArchetypeMeasure.product([0.5, clampDepth])];
  const elbow: Point = [0, AutoMovieArchetypeMeasure.sum([shoulder[1], lowerRise]), AutoMovieArchetypeMeasure.sum([shoulder[2], lowerReach])];
  const head: Point = [0, AutoMovieArchetypeMeasure.difference(elbow[1], upperDrop), AutoMovieArchetypeMeasure.sum([elbow[2], upperReach])];
  const ringRadius: Measure = AutoMovieArchetypeMeasure.product([b.ring.radius, micDiameter]);
  const mic: Point = [0, AutoMovieArchetypeMeasure.difference(head[1], ringRadius), head[2]];
  const popBack: Measure = AutoMovieArchetypeMeasure.sum([head[2], AutoMovieArchetypeMeasure.product([0.5, micLength]), popGap]);
  const popRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, popDiameter]);
  const popFront: Measure = AutoMovieArchetypeMeasure.sum([popBack, popThickness]);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const frames: Record<string, { ports: Record<string, IAutoMoviePartPort>; sites: Record<string, Site> }> = {
    body: { ports: { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") }, sites: {} },
  };
  const ensureFrame = (name: string) => (frames[name] ??= { ports: {}, sites: {} });
  const addPiece = (owner: string, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, shape: IAutoMoviePartLeaf["element"]["shape"], frame: ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> | ReturnType<typeof AutoMovieArchetypeLocalFrame.facing>, weight: IAutoMoviePartLeaf["element"]["weight"]): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter, shape, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    ensureFrame(owner).ports[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };
  const addStrut = (owner: string, key: string, r: Measure, from: Point, to: Point, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, weight: IAutoMoviePartLeaf["element"]["weight"]): void => {
    addPiece(
      owner,
      key,
      matter,
      {
        type: "strut",
        from: { part: null, offset: { x: from[0], y: from[1], z: from[2] } },
        to: { part: null, offset: { x: to[0], y: to[1], z: to[2] } },
        wall: { from: { outer: r, inner: 0 }, to: { outer: r, inner: 0 } },
      },
      IDENTITY_FRAME,
      weight,
    );
  };

  addPiece("body", "topJaw", STEEL, { type: "box", width: clampWidth, height: jawThickness, depth: clampDepth }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, jawThickness]), AutoMovieArchetypeMeasure.product([0.5, clampDepth])], [0, 0, 0, 1]), w(7850));
  addPiece("body", "bottomJaw", STEEL, { type: "box", width: clampWidth, height: jawThickness, depth: clampDepth }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([tableThickness, AutoMovieArchetypeMeasure.product([0.5, jawThickness])])]), AutoMovieArchetypeMeasure.product([0.5, clampDepth])], [0, 0, 0, 1]), w(7850));
  addPiece("body", "spine", STEEL, { type: "box", width: clampWidth, height: AutoMovieArchetypeMeasure.sum([tableThickness, AutoMovieArchetypeMeasure.product([2, jawThickness])]), depth: jawThickness }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([-0.5, tableThickness]), AutoMovieArchetypeMeasure.product([-0.5, jawThickness])], [0, 0, 0, 1]), w(7850));

  const addHinge = (name: string, owner: string, at: Point, out: readonly [number, number, number], range: readonly [Measure, Measure]): void => {
    const f = AutoMovieArchetypeLocalFrame.facing(at, out, out[0] !== 0 ? [0, 0, 1] : [1, 0, 0]);
    ensureFrame(owner).ports[`joint:${name}`] = AutoMovieArchetypeLocalFrame.port(f, "support");
    ensureFrame(name).ports.root = AutoMovieArchetypeLocalFrame.port(f, "base");
    joins[name] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref(owner, `joint:${name}`), AutoMovieArchetypePart.ref(name, "root"), range);
  };
  addHinge("baseYaw", "body", [0, jawThickness, shoulder[2]], [0, 1, 0], [AutoMovieArchetypeMeasure.product([-1, yawTravel]), yawTravel]);
  addHinge("lowerPitch", "baseYaw", shoulder, [1, 0, 0], [AutoMovieArchetypeMeasure.product([-1, lowerTravel]), lowerTravel]);
  addHinge("upperPitch", "lowerPitch", elbow, [1, 0, 0], [AutoMovieArchetypeMeasure.product([-1, upperTravel]), upperTravel]);
  addHinge("headTilt", "upperPitch", head, [1, 0, 0], [AutoMovieArchetypeMeasure.product([-1, headUp]), headDown]);

  const popFrame = AutoMovieArchetypeLocalFrame.facing([0, mic[1], popBack], [0, 0, 1], [1, 0, 0]);
  ensureFrame("headTilt").ports["joint:popRemoval"] = AutoMovieArchetypeLocalFrame.port(popFrame, "support");
  ensureFrame("popRemoval").ports.root = AutoMovieArchetypeLocalFrame.port(popFrame, "base");
  joins.popRemoval = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("headTilt", "joint:popRemoval"), AutoMovieArchetypePart.ref("popRemoval", "root"), [0, popTravel]);

  addPiece("baseYaw", "post", STEEL, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, postHeight]), outer: AutoMovieArchetypeMeasure.product([b.post, arm]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, postHeight]), outer: AutoMovieArchetypeMeasure.product([b.post, arm]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([jawThickness, AutoMovieArchetypeMeasure.product([0.5, postHeight])]), shoulder[2]], [0, 0, 0, 1]), w(800));
  addPiece("lowerPitch", "shoulder", STEEL, { type: "sphere", radius: arm }, AutoMovieArchetypeLocalFrame.quaternion(shoulder, [0, 0, 0, 1]), w(800));
  addStrut("lowerPitch", "lowerArm", arm, shoulder, elbow, STEEL, w(800));
  addPiece("upperPitch", "elbow", STEEL, { type: "sphere", radius: arm }, AutoMovieArchetypeLocalFrame.quaternion(elbow, [0, 0, 0, 1]), w(800));
  addStrut("upperPitch", "upperArm", arm, head, elbow, STEEL, w(800));
  addPiece("upperPitch", "wrist", STEEL, { type: "sphere", radius: arm }, AutoMovieArchetypeLocalFrame.quaternion(head, [0, 0, 0, 1]), w(800));

  for (const [name, from, to, sp, on] of [
    ["lower", shoulder, elbow, b.lowerSpring, "lowerPitch"],
    ["upper", elbow, head, b.upperSpring, "upperPitch"],
  ] as const) {
    for (const [sideName, sign] of [["Left", 1], ["Right", -1]] as const) {
      const p = (share: number): Point => [
        AutoMovieArchetypeMeasure.product([sign, arm]),
        AutoMovieArchetypeMeasure.sum([from[1], AutoMovieArchetypeMeasure.product([share, AutoMovieArchetypeMeasure.difference(to[1], from[1])])]),
        AutoMovieArchetypeMeasure.sum([from[2], AutoMovieArchetypeMeasure.product([share, AutoMovieArchetypeMeasure.difference(to[2], from[2])])]),
      ];
      addStrut(on, `${name}Spring${sideName}`, spring, p(sp.from), p(sp.to), STEEL, { type: "drawing" });
    }
  }

  addPiece("headTilt", "shockRing", PLASTIC, { type: "torus", radius: ringRadius, tube: AutoMovieArchetypeMeasure.product([b.ring.tube, micDiameter]) }, AutoMovieArchetypeLocalFrame.facing(mic, [0, 0, 1], [1, 0, 0]), w(1200));
  for (const [name, cx, cy] of CORDS) {
    const mid = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([b.ring.radius, 0.5]), micDiameter]);
    const cordLen = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(b.ring.radius, 0.5), micDiameter]);
    const cordR = AutoMovieArchetypeMeasure.product([b.ring.cord, micDiameter]);
    addPiece(
      "headTilt",
      name,
      RUBBER,
      { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, cordLen]), outer: cordR, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, cordLen]), outer: cordR, inner: 0 }] },
      cx === 0
        ? AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.sum([mic[1], AutoMovieArchetypeMeasure.product([cy, mid])]), mic[2]], [0, 0, 0, 1])
        : AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([cx, mid]), mic[1], mic[2]], [1, 0, 0], [0, 1, 0]),
      w(1200),
    );
  }
  addPiece("headTilt", "microphone", STEEL, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, micLength]), outer: AutoMovieArchetypeMeasure.product([0.5, micDiameter]), inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, micLength]), outer: AutoMovieArchetypeMeasure.product([0.5, micDiameter]), inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing(mic, [0, 0, 1], [1, 0, 0]), w(901));
  addPiece("popRemoval", "popFilter", FABRIC, { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, popThickness]), outer: popRadius, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, popThickness]), outer: popRadius, inner: 0 }] }, AutoMovieArchetypeLocalFrame.facing([0, mic[1], AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([popBack, popFront])])], [0, 0, 1], [1, 0, 0]), w(200));
  addStrut("popRemoval", "popArm", AutoMovieArchetypeMeasure.product([b.popArm, arm]), head, [0, AutoMovieArchetypeMeasure.sum([mic[1], popRadius]), popBack], STEEL, w(7850));

  const addSite = (owner: string, key: string, site: Site): void => {
    ensureFrame(owner).ports[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    ensureFrame(owner).sites[key] = site;
  };
  addSite("body", "deskClamp", AutoMovieArchetypeContact.pad({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.5, clampDepth])], [0, -1, 0], [1, 0, 0]), width: clampWidth, depth: clampDepth, material: "steel" }));
  addSite("lowerPitch", "armGrip", AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.sum([shoulder[1], AutoMovieArchetypeMeasure.product([0.5, b.lowerSpring.from, lowerRise])]), AutoMovieArchetypeMeasure.sum([shoulder[2], AutoMovieArchetypeMeasure.product([0.5, b.lowerSpring.from, lowerReach])])],
      [1, 0, 0],
      [0, lowerRise, lowerReach],
    ),
    length: AutoMovieArchetypeMeasure.product([b.lowerSpring.from, lowerLength]),
    radius: arm,
    material: "steel",
  }));
  addSite("headTilt", "micMount", AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing(mic, [0, 0, 1], [1, 0, 0]) }));
  addSite("popRemoval", "popFilterFace", AutoMovieArchetypeContact.round({ frame: AutoMovieArchetypeLocalFrame.facing([0, mic[1], popFront], [0, 0, 1], [1, 0, 0]), radius: popRadius, material: "fabric" }));

  for (const [name, f] of Object.entries(frames)) uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(f.ports, f.sites));

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      deskClamp: AutoMovieArchetypePart.ref("body", "deskClamp"),
      armGrip: AutoMovieArchetypePart.ref("lowerPitch", "armGrip"),
      micMount: AutoMovieArchetypePart.ref("headTilt", "micMount"),
      popFilterFace: AutoMovieArchetypePart.ref("popRemoval", "popFilterFace"),
    },
    sites: {
      deskClamp: AutoMovieArchetypePart.ref("body", "deskClamp"),
      armGrip: AutoMovieArchetypePart.ref("lowerPitch", "armGrip"),
      micMount: AutoMovieArchetypePart.ref("headTilt", "micMount"),
      popFilterFace: AutoMovieArchetypePart.ref("popRemoval", "popFilterFace"),
    },
    controls: {
      baseYaw: { joint: "baseYaw" },
      lowerPitch: { joint: "lowerPitch" },
      upperPitch: { joint: "upperPitch" },
      headTilt: { joint: "headTilt" },
      popRemoval: { joint: "popRemoval" },
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
