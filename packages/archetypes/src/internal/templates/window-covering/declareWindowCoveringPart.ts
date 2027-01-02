import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import type { AutoMovieArchetypeWindowCovering } from "../../../templates/architecture/AutoMovieArchetypeWindowCovering";
import { WINDOW_COVERING_CONSTANTS } from "./WINDOW_COVERING_CONSTANTS";

const {
  WINDOW_COVERING_REFERENCE,
  WINDOW_COVERING_COLORS,
  CURTAIN_BUILD,
  BLINDS_BUILD,
  MOST_COPIES,
} = WINDOW_COVERING_CONSTANTS;

type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const ratio = AutoMovieArchetypeMeasure.ratio;

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function tubeShape(outer: M, inner: M, length: M): Shape {
  return {
    type: "tube",
    stations: [
      { y: 0, outer, inner },
      { y: length, outer, inner },
    ],
  };
}

function boxBetween(low: P, high: P): { readonly shape: Shape; readonly at: P } {
  return {
    shape: {
      type: "box",
      width: diff(high[0], low[0]),
      height: diff(high[1], low[1]),
      depth: diff(high[2], low[2]),
    },
    at: [
      mul([0.5, sum([low[0], high[0]])]),
      mul([0.5, sum([low[1], high[1]])]),
      mul([0.5, sum([low[2], high[2]])]),
    ],
  };
}

function leaf(
  shape: Shape,
  material: string,
  color: string,
  roughness: number,
  share: number,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: { shape, material, color, roughness, weight: { type: "allocated", share } },
    ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
    ...(drawing === undefined ? {} : { drawing }),
  });
}

function childDrawingsOf(
  drawings: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>> | undefined,
  uses: Record<string, IAutoMoviePartUse>,
): Readonly<Record<string, NonNullable<IAutoMoviePartLeaf["drawing"]>>> | undefined {
  if (drawings === undefined) return undefined;
  return Object.fromEntries(
    Object.entries(drawings).flatMap(([k, d]) => (d === undefined || Object.hasOwn(uses, k) ? [] : [[k, d] as const])),
  );
}

const spaced = (value: number) => ({
  name: "spacings",
  value,
  least: 1,
  most: MOST_COPIES - 1,
  reason: "A cloth hangs from a ring at either side.",
});

/** Pure two-layer declaration of a curtain rod, a cloth panel or a venetian blind, each toward `+Z`. */
export function declareWindowCoveringPart(
  params: AutoMovieArchetypeWindowCovering.IPartParams,
): IAutoMoviePartAssembly {
  switch (params.kind) {
    case "curtain":
      return curtain(params);
    case "curtainPanel":
      return curtainPanel(params);
    case "blinds":
      return blinds(params);
  }
}

function curtain(params: AutoMovieArchetypeWindowCovering.ICurtainPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = WINDOW_COVERING_REFERENCE.curtain.mass,
    spacings: asked = CURTAIN_BUILD.spacings,
    fittings,
    colors: ownColors,
    drawings,
    ...stated
  } = params;
  const { ring, tube, finial, bracket } = { ...CURTAIN_BUILD.fittings, ...fittings };
  const colors = { ...WINDOW_COVERING_COLORS.curtain, ...ownColors };
  const ref = WINDOW_COVERING_REFERENCE.curtain;
  const size = {
    width: stated.width ?? ref.width,
    drop: stated.drop ?? ref.drop,
    mountHeight: stated.mountHeight ?? ref.mountHeight,
    wallGap: stated.wallGap ?? ref.wallGap,
    panelWidth: stated.panelWidth ?? ref.panelWidth,
    hemWidth: stated.hemWidth ?? ref.hemWidth,
    hemThickness: stated.hemThickness ?? ref.hemThickness,
    rodDiameter: stated.rodDiameter ?? ref.rodDiameter,
    drawTravel: stated.drawTravel ?? ref.drawTravel,
    wandLength: stated.wandLength ?? ref.wandLength,
    wandDiameter: stated.wandDiameter ?? ref.wandDiameter,
  };
  const { drop, mountHeight, wallGap, hemWidth, hemThickness, rodDiameter, drawTravel, wandLength } = size;
  const half: M = mul([0.5, size.width]);
  const ringY: M = diff(mountHeight, mul([diff(ring, sum([tube, 0.5])), rodDiameter]));
  const hook: M = diff(mountHeight, mul([diff(mul([2, ring]), 0.5), rodDiameter]));
  const foot: M = diff(hook, drop);
  const wand: M = mul([0.5, size.wandDiameter]);
  const wandAt = (y: M): P => [mul([0.5, hemWidth]), y, sum([mul([0.5, hemThickness]), wand])];

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
  };
  const exportedPorts: Record<string, IAutoMoviePartAssembly.IRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
  };
  const exportedSites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const addBodySolid = (name: string, shape: Shape, frame: IAutoMoviePartPort["frame"], share: number) => {
    const id = `body-${name}`;
    bodyPorts[`solid-${name}`] = { frame, accepts: "support" };
    uses[id] = AutoMovieArchetypePart.use(leaf(shape, "aluminium", colors.rod, 0.4, share, drawings?.[id]));
    joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `solid-${name}`), AutoMovieArchetypePart.ref(id, "origin"));
  };
  addBodySolid("rod", tubeShape(mul([0.5, rodDiameter]), 0, size.width), place([mul([-1, half]), mountHeight, 0], [1, 0, 0], [0, 0, 1]), 1.2);

  for (const [side, way] of SIDES) {
    const out: P = way === 1 ? [1, 0, 0] : [-1, 0, 0];
    const member = way === 1 ? "track" : "trackRight";
    addBodySolid(`${side}Finial`, { type: "sphere", radius: mul([finial, rodDiameter]) }, place([mul([way, half]), mountHeight, 0]), 0.1);
    addBodySolid(`${side}Bracket`, tubeShape(mul([bracket, rodDiameter]), 0, wallGap), place([mul([way, half]), mountHeight, mul([-1, wallGap])], [0, 0, 1]), 0.1);

    const mountFrame = place([mul([way, hemWidth]), ringY, 0], out, [0, 0, 1]);
    bodyPorts[`${member}Mount`] = { frame: mountFrame, accepts: "support" };

    const drawEdgeSite = AutoMovieArchetypeContact.edge({
      length: drop,
      frame: place([0, sum([foot, mul([0.5, drop])]), 0], way === 1 ? [-1, 0, 0] : [1, 0, 0], [0, 1, 0]),
    });
    const hemFootSite = AutoMovieArchetypeContact.point({ frame: place([mul([way, hemWidth]), foot, 0], [0, -1, 0]) });
    const memberPorts: Record<string, IAutoMoviePartPort> = {
      root: { frame: mountFrame, accepts: "base" },
      "solid-hem": { frame: place([mul([0.5 * way, hemWidth]), sum([foot, mul([0.5, drop])]), 0]), accepts: "support" },
      [`${side}DrawEdge`]: { frame: drawEdgeSite.frame, accepts: "support" },
      [`${side}HemFoot`]: { frame: hemFootSite.frame, accepts: "support" },
    };
    const memberSites: Record<string, AutoMovieArchetypeContact.Site> = {
      [`${side}DrawEdge`]: drawEdgeSite,
      [`${side}HemFoot`]: hemFootSite,
    };
    if (way === 1) {
      const wandSite = AutoMovieArchetypeContact.grip({
        length: wandLength,
        radius: wand,
        frame: place(wandAt(diff(hook, mul([0.5, wandLength]))), [0, 0, 1], [0, 1, 0]),
      });
      memberPorts["solid-wand"] = { frame: place(wandAt(diff(hook, wandLength))), accepts: "support" };
      memberPorts.wand = { frame: wandSite.frame, accepts: "support" };
      memberSites.wand = wandSite;
    }
    uses[member] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(memberPorts, memberSites));
    uses[`${member}-hem`] = AutoMovieArchetypePart.use(
      leaf({ type: "box", width: hemWidth, height: drop, depth: hemThickness }, "polyester", colors.hems, 0.9, 0.15, drawings?.[`${member}-hem`]),
    );
    joins[member] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("body", `${member}Mount`),
      AutoMovieArchetypePart.ref(member, "root"),
      [0, drawTravel],
      way === 1 ? undefined : { drive: "follower" },
    );
    joins[`${member}-hem`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(member, "solid-hem"), AutoMovieArchetypePart.ref(`${member}-hem`, "origin"));
    if (way === 1) {
      uses["track-wand"] = AutoMovieArchetypePart.use(leaf(tubeShape(wand, 0, wandLength), "abs", colors.wand, 0.5, 0.08, drawings?.["track-wand"]));
      joins["track-wand"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("track", "solid-wand"), AutoMovieArchetypePart.ref("track-wand", "origin"));
      controls.track = { joint: "track" };
      exportedPorts.wand = AutoMovieArchetypePart.ref("track", "wand");
      exportedSites.wand = AutoMovieArchetypePart.ref("track", "wand");
    } else {
      controls.trackRight = { joint: "trackRight" };
    }
    exportedPorts[`${side}DrawEdge`] = AutoMovieArchetypePart.ref(member, `${side}DrawEdge`);
    exportedSites[`${side}DrawEdge`] = AutoMovieArchetypePart.ref(member, `${side}DrawEdge`);
    exportedPorts[`${side}HemFoot`] = AutoMovieArchetypePart.ref(member, `${side}HemFoot`);
    exportedSites[`${side}HemFoot`] = AutoMovieArchetypePart.ref(member, `${side}HemFoot`);
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts));

  const ringShape = (radius: M, wire: M): Shape => ({
    type: "ring",
    profile: [{ center: { x: radius, y: 0 }, radii: { x: wire, y: wire }, from: 0, to: 360, segments: 8 }],
  });

  const makeRings = (fixed: boolean): IAutoMoviePartAssembly.IGroupBody => {
    const fraction: M = ratio({ dimension: "{ring}" }, asked);
    const share: M = diff(1, fraction);
    const gUses: Record<string, IAutoMoviePartUse> = {};
    const gJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
    const gPorts: Record<string, IAutoMoviePartAssembly.IRef> = {};
    const gSites: Record<string, IAutoMoviePartAssembly.IRef> = {};
    const childBodyPorts: Record<string, IAutoMoviePartPort> = {};
    const ties: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
    for (const [side, way] of SIDES) {
      const name = `${side}Ring{ring}`;
      const at: P = [mul([way, sum([hemWidth, mul([fraction, diff(size.panelWidth, hemWidth)])])]), ringY, 0];
      const hookSite = AutoMovieArchetypeContact.point({ frame: place([at[0], hook, 0], [0, -1, 0]) });
      const mountFrame = place(at, [way === 1 ? 1 : -1, 0, 0], [0, 0, 1]);
      childBodyPorts[`${name}Mount`] = { frame: mountFrame, accepts: "support" };
      gUses[name] = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: { frame: mountFrame, accepts: "base" },
            "solid-ring": { frame: place(at, [1, 0, 0], [0, 0, 1]), accepts: "support" },
            [`${side}Hook{ring}`]: { frame: hookSite.frame, accepts: "support" },
          },
          { [`${side}Hook{ring}`]: hookSite },
        ),
      );
      gUses[`${name}-ring`] = AutoMovieArchetypePart.use(
        leaf(ringShape(mul([ring, rodDiameter]), mul([tube, rodDiameter])), "aluminium", colors.rings, 0.4, 0.01),
      );
      gJoins[name] = fixed
        ? AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `${name}Mount`), AutoMovieArchetypePart.ref(name, "root"))
        : AutoMovieArchetypePart.slide(
            AutoMovieArchetypePart.ref("body", `${name}Mount`),
            AutoMovieArchetypePart.ref(name, "root"),
            [0, mul([share, drawTravel])],
            { drive: "follower" },
          );
      gJoins[`${name}-ring`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, "solid-ring"), AutoMovieArchetypePart.ref(`${name}-ring`, "origin"));
      gPorts[`${side}Hook{ring}`] = AutoMovieArchetypePart.ref(name, `${side}Hook{ring}`);
      gSites[`${side}Hook{ring}`] = AutoMovieArchetypePart.ref(name, `${side}Hook{ring}`);
      if (!fixed) {
        ties.push(AutoMovieArchetypeCoupling.follow({ id: `${name}Follows`, leader: "track", follower: name }, share));
      }
    }
    return {
      uses: gUses,
      joins: gJoins,
      ports: gPorts,
      sites: gSites,
      childPorts: { body: childBodyPorts },
      ...(ties.length === 0 ? {} : { rig: { couplings: ties } }),
      symmetries: {
        sides: {
          parts: [
            ...(!fixed ? [{ from: "leftRing{ring}", to: "rightRing{ring}" }] : []),
            { from: "leftHook{ring}", to: "rightHook{ring}" },
          ],
        },
      },
    };
  };

  const childDrawings = childDrawingsOf(drawings, uses);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: exportedPorts,
    sites: exportedSites,
    controls,
    rig: {
      couplings: [AutoMovieArchetypeCoupling.follow({ id: "trackRightFollows", leader: "track", follower: "trackRight" })],
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "sides",
          across: "x",
          pairs: [
            ["track", "trackRight"],
            ["leftDrawEdge", "rightDrawEdge"],
            ["leftHemFoot", "rightHemFoot"],
          ],
        }),
      ],
    },
    groups: [
      {
        count: spaced(asked),
        index: "ring",
        extra: 1,
        beforeLast: makeRings(false),
        atLast: makeRings(true),
      },
    ],
    ...(childDrawings === undefined ? {} : { childDrawings }),
    totalKg: mass,
  });
}

function curtainPanel(params: AutoMovieArchetypeWindowCovering.ICurtainPanelPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    spacings: asked = CURTAIN_BUILD.spacings,
    cloth,
    colors: ownColors,
    drawings,
    ...stated
  } = params;
  const colors = { ...WINDOW_COVERING_COLORS.curtainPanel, ...ownColors };
  const ref = WINDOW_COVERING_REFERENCE.curtainPanel;
  const width: M = stated.width ?? ref.width;
  const length: M = stated.length ?? ref.length;
  const thickness: M = stated.thickness ?? ref.thickness;
  const arealMass: M = stated.arealMass ?? ref.arealMass;
  const halfLength: M = mul([0.5, length]);

  const panelSites = {
    heading: AutoMovieArchetypeContact.edge({ length: width, frame: place([0, halfLength, 0], [0, 1, 0]) }),
    lowerHem: AutoMovieArchetypeContact.edge({ length: width, frame: place([0, mul([-1, halfLength]), 0], [0, -1, 0]) }),
    leftCorner: AutoMovieArchetypeContact.point({ frame: place([mul([0.5, width]), mul([-1, halfLength]), 0], [0, -1, 0]) }),
    rightCorner: AutoMovieArchetypeContact.point({ frame: place([mul([-0.5, width]), mul([-1, halfLength]), 0], [0, -1, 0]) }),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.frame({
        base: { frame: place([0, 0, 0]), accepts: "base" },
        "solid-panel": { frame: place([0, 0, 0]), accepts: "support" },
      }),
    ),
    "body-panel": AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width, height: length, depth: thickness },
          material: "polyester",
          color: colors.cloth,
          roughness: 0.9,
          weight: { type: "density", kgPerM3: ratio(arealMass, thickness) },
        },
        ...(cloth === undefined
          ? {}
          : {
              yields: {
                type: "sheet",
                along: "y",
                fabric: cloth.fabric,
                source: cloth.source,
              },
            }),
        ports: {
          origin: { frame: place([0, halfLength, 0]), accepts: "base" },
          heading: { frame: panelSites.heading.frame, accepts: "support" },
          lowerHem: { frame: panelSites.lowerHem.frame, accepts: "support" },
          leftCorner: { frame: panelSites.leftCorner.frame, accepts: "support" },
          rightCorner: { frame: panelSites.rightCorner.frame, accepts: "support" },
        },
        sites: panelSites,
        ...(drawings?.["body-panel"] === undefined ? {} : { drawing: drawings["body-panel"] }),
      }),
    ),
  };

  const eyeletFrame = place([mul([diff(0.5, ratio({ dimension: "{eye}" }, asked)), width]), halfLength, 0], [0, 1, 0]);
  const eyeletRef = AutoMovieArchetypePart.ref("body-panel", "eyelet{eye}");

  const childDrawings = childDrawingsOf(drawings, uses);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins: {
      "body-panel": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-panel"), AutoMovieArchetypePart.ref("body-panel", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      heading: AutoMovieArchetypePart.ref("body-panel", "heading"),
      lowerHem: AutoMovieArchetypePart.ref("body-panel", "lowerHem"),
      leftCorner: AutoMovieArchetypePart.ref("body-panel", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("body-panel", "rightCorner"),
    },
    sites: {
      heading: AutoMovieArchetypePart.ref("body-panel", "heading"),
      lowerHem: AutoMovieArchetypePart.ref("body-panel", "lowerHem"),
      leftCorner: AutoMovieArchetypePart.ref("body-panel", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("body-panel", "rightCorner"),
    },
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({ id: "sides", across: "x", pairs: [["leftCorner", "rightCorner"]] })],
    },
    groups: [
      {
        count: spaced(asked),
        index: "eye",
        extra: 1,
        each: {
          childPorts: { "body-panel": { "eyelet{eye}": { frame: eyeletFrame, accepts: "support" } } },
          childSites: { "body-panel": { "eyelet{eye}": { frame: eyeletFrame, surface: { type: "point" } } } },
          ports: { "eyelet{eye}": eyeletRef },
          sites: { "eyelet{eye}": eyeletRef },
        },
      },
    ],
    ...(childDrawings === undefined ? {} : { childDrawings }),
  });
}

function blinds(params: AutoMovieArchetypeWindowCovering.IBlindsPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = WINDOW_COVERING_REFERENCE.blinds.mass,
    slatCount: asked = WINDOW_COVERING_REFERENCE.blinds.slatCount,
    stackPitch = WINDOW_COVERING_REFERENCE.blinds.stackPitch,
    build,
    colors: ownColors,
    drawings,
    ...stated
  } = params;
  const { ladder, ladderCord, fitting, inset, tassel } = { ...BLINDS_BUILD, ...build };
  const colors = { ...WINDOW_COVERING_COLORS.blinds, ...ownColors };
  const ref = WINDOW_COVERING_REFERENCE.blinds;
  const slatCount: M = { dimension: "{slat.count}" };
  const width: M = stated.width ?? ref.width;
  const drop: M = stated.drop ?? ref.drop;
  const mountHeight: M = stated.mountHeight ?? ref.mountHeight;
  const headHeight: M = stated.headHeight ?? ref.headHeight;
  const headDepth: M = stated.headDepth ?? ref.headDepth;
  const slatDepth: M = stated.slatDepth ?? ref.slatDepth;
  const slatThickness: M = stated.slatThickness ?? ref.slatThickness;
  const bottomHeight: M = stated.bottomHeight ?? ref.bottomHeight;
  const tiltTravel: M = stated.tiltTravel ?? ref.tiltTravel;
  const wandLength: M = stated.wandLength ?? ref.wandLength;
  const wandDiameter: M = stated.wandDiameter ?? ref.wandDiameter;
  const cordLength: M = stated.cordLength ?? ref.cordLength;
  const cordDiameter: M = stated.cordDiameter ?? ref.cordDiameter;
  const tasselLength: M = stated.tasselLength ?? ref.tasselLength;
  const tasselDiameter: M = stated.tasselDiameter ?? ref.tasselDiameter;

  const half: M = mul([0.5, width]);
  const deep: M = mul([0.5, headDepth]);
  const barTop: M = sum([diff(mountHeight, drop), bottomHeight]);
  const railFoot: M = diff(mountHeight, headHeight);
  const run: M = diff(drop, sum([headHeight, bottomHeight]));
  const step: M = ratio(run, sum([slatCount, 1]));
  const rise: M = diff(step, stackPitch);
  const travel: M = mul([sum([slatCount, 1]), rise]);
  const cord: M = mul([0.5, cordDiameter]);
  const box: M = mul([fitting, headHeight]);
  const aside: M = diff(half, mul([inset, headHeight]));
  const front: M = sum([deep, mul([0.5, box])]);
  const wand: M = mul([0.5, wandDiameter]);
  const tasselTop: M = diff(railFoot, cordLength);
  const tasselFoot: M = diff(tasselTop, tasselLength);
  const bead: M = mul([0.5, tasselDiameter]);
  const cordX: M = mul([-1, aside]);

  const headBox = boxBetween([mul([-1, half]), railFoot, mul([-1, deep])], [half, mountHeight, deep]);
  const fitBox = (x: M): { readonly shape: Shape; readonly at: P } => ({
    shape: { type: "box", width: box, height: box, depth: box },
    at: [x, sum([railFoot, mul([0.5, box])]), front],
  });
  const tilterBox = fitBox(aside);
  const lockBox = fitBox(cordX);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "base" },
    "solid-headRail": { frame: place(headBox.at), accepts: "support" },
    "solid-tilter": { frame: place(tilterBox.at), accepts: "support" },
    "solid-cordLock": { frame: place(lockBox.at), accepts: "support" },
    liftMount: { frame: place([0, barTop, 0], [0, 1, 0]), accepts: "support" },
    slatTiltMount: { frame: place([aside, railFoot, front], [0, 1, 0]), accepts: "support" },
    cordPullMount: { frame: place([cordX, tasselTop, front], [0, -1, 0]), accepts: "support" },
    "line-liftCord-from": { frame: place([cordX, railFoot, front]), accepts: "support" },
  };
  uses["body-headRail"] = AutoMovieArchetypePart.use(leaf(headBox.shape, "aluminium", colors.slats, 0.4, 0.7, drawings?.["body-headRail"]));
  uses["body-tilter"] = AutoMovieArchetypePart.use(leaf(tilterBox.shape, "abs", colors.fittings, 0.5, 0.03, drawings?.["body-tilter"]));
  uses["body-cordLock"] = AutoMovieArchetypePart.use(leaf(lockBox.shape, "abs", colors.fittings, 0.5, 0.03, drawings?.["body-cordLock"]));
  joins["body-headRail"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-headRail"), AutoMovieArchetypePart.ref("body-headRail", "origin"));
  joins["body-tilter"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-tilter"), AutoMovieArchetypePart.ref("body-tilter", "origin"));
  joins["body-cordLock"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-cordLock"), AutoMovieArchetypePart.ref("body-cordLock", "origin"));

  // Lift bottom bar
  const barSite = AutoMovieArchetypeContact.pad({
    width,
    depth: bottomHeight,
    frame: place([0, diff(barTop, mul([0.5, bottomHeight])), mul([0.5, slatDepth])], [0, 0, 1]),
  });
  const liftPorts: Record<string, IAutoMoviePartPort> = {
    root: { frame: place([0, barTop, 0], [0, 1, 0]), accepts: "base" },
    "solid-bar": { frame: place([0, diff(barTop, mul([0.5, bottomHeight])), 0]), accepts: "support" },
    bottomBar: { frame: barSite.frame, accepts: "support" },
  };
  uses["lift-bar"] = AutoMovieArchetypePart.use(leaf({ type: "box", width, height: bottomHeight, depth: slatDepth }, "aluminium", colors.slats, 0.4, 0.5, drawings?.["lift-bar"]));
  joins["lift-bar"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("lift", "solid-bar"), AutoMovieArchetypePart.ref("lift-bar", "origin"));

  // Lines: liftCord + 4 ladder cords
  const lines: Record<string, NonNullable<IAutoMoviePartAssembly["lines"]>[string]> = {
    liftCord: {
      from: { at: AutoMovieArchetypePart.ref("body", "line-liftCord-from") },
      to: { at: AutoMovieArchetypePart.ref("cordPull", "line-liftCord-to") },
      radius: cord,
      material: "nylon",
      color: colors.cords,
      roughness: 0.6,
    },
  };
  for (const [label, side, edge] of [
    ["ladderLeftFront", 1, 1],
    ["ladderLeftBack", 1, -1],
    ["ladderRightFront", -1, 1],
    ["ladderRightBack", -1, -1],
  ] as const) {
    const lx: M = mul([side * ladder, width]);
    const lz: M = mul([0.5 * edge, slatDepth]);
    bodyPorts[`line-${label}-from`] = { frame: place([lx, railFoot, lz]), accepts: "support" };
    liftPorts[`line-${label}-to`] = { frame: place([lx, barTop, lz]), accepts: "support" };
    lines[label] = {
      from: { at: AutoMovieArchetypePart.ref("body", `line-${label}-from`) },
      to: { at: AutoMovieArchetypePart.ref("lift", `line-${label}-to`) },
      radius: mul([ladderCord, cord]),
      material: "nylon",
      color: colors.cords,
      roughness: 0.6,
    };
  }
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts));
  uses.lift = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(liftPorts, { bottomBar: barSite }));

  // Tilt wand
  const tiltWandSite = AutoMovieArchetypeContact.grip({
    length: wandLength,
    radius: wand,
    frame: place([aside, diff(railFoot, mul([0.5, wandLength])), front], [0, 0, 1], [0, 1, 0]),
  });
  uses.slatTilt = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      {
        root: { frame: place([aside, railFoot, front], [0, 1, 0]), accepts: "base" },
        "solid-wand": { frame: place([aside, diff(railFoot, wandLength), front]), accepts: "support" },
        tiltWand: { frame: tiltWandSite.frame, accepts: "support" },
      },
      { tiltWand: tiltWandSite },
    ),
  );
  uses["slatTilt-wand"] = AutoMovieArchetypePart.use(leaf(tubeShape(wand, 0, wandLength), "abs", colors.handles, 0.5, 0.05, drawings?.["slatTilt-wand"]));
  joins.slatTilt = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "slatTiltMount"), AutoMovieArchetypePart.ref("slatTilt", "root"), [mul([-1, tiltTravel]), tiltTravel]);
  joins["slatTilt-wand"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("slatTilt", "solid-wand"), AutoMovieArchetypePart.ref("slatTilt-wand", "origin"));

  // Cord pull + tassel
  const liftCordSite = AutoMovieArchetypeContact.grip({
    length: tasselLength,
    radius: bead,
    frame: place([cordX, sum([tasselFoot, mul([0.5, tasselLength])]), front], [0, 0, 1], [0, 1, 0]),
  });
  uses.cordPull = AutoMovieArchetypePart.use(
    AutoMovieArchetypePart.frame(
      {
        root: { frame: place([cordX, tasselTop, front], [0, -1, 0]), accepts: "base" },
        "solid-tassel": { frame: place([cordX, tasselFoot, front]), accepts: "support" },
        "line-liftCord-to": { frame: place([cordX, tasselTop, front]), accepts: "support" },
        liftCord: { frame: liftCordSite.frame, accepts: "support" },
      },
      { liftCord: liftCordSite },
    ),
  );
  uses["cordPull-tassel"] = AutoMovieArchetypePart.use(
    leaf(
      {
        type: "tube",
        stations: tassel.map(({ at, width: wide }) => ({
          y: mul([at, tasselLength]),
          outer: mul([wide, bead]),
          inner: 0,
        })),
      },
      "abs",
      colors.handles,
      0.5,
      0.005,
      drawings?.["cordPull-tassel"],
    ),
  );
  joins["cordPull-tassel"] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cordPull", "solid-tassel"), AutoMovieArchetypePart.ref("cordPull-tassel", "origin"));

  // Top-level slides placed in group empty/atFirst so {slat.count} resolves
  const slideJoins = {
    lift: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "liftMount"), AutoMovieArchetypePart.ref("lift", "root"), [0, travel]),
    cordPull: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("body", "cordPullMount"), AutoMovieArchetypePart.ref("cordPull", "root"), [0, travel], { drive: "follower" }),
  };

  const makeSlats = (below: string): IAutoMoviePartAssembly.IGroupBody => {
    const index: M = { dimension: "{slat}" };
    const y: M = sum([barTop, mul([sum([index, 1]), step])]);
    const lifted = "slatLift{slat}";
    const slat = "slat{slat}";
    return {
      uses: {
        [lifted]: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ root: { frame: place([0, y, 0], [0, 1, 0]), accepts: "both" } })),
        [slat]: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            root: { frame: place([0, y, 0], [1, 0, 0], [0, 0, 1]), accepts: "base" },
            "solid-slat": { frame: place([0, y, 0]), accepts: "support" },
          }),
        ),
        [`${slat}-slat`]: AutoMovieArchetypePart.use(leaf({ type: "box", width, height: slatThickness, depth: slatDepth }, "aluminium", colors.slats, 0.4, 0.06)),
      },
      childPorts: {
        body: { [`${lifted}Mount`]: { frame: place([0, y, 0], [0, 1, 0]), accepts: "support" } },
      },
      joins: {
        [lifted]: AutoMovieArchetypePart.slide(
          AutoMovieArchetypePart.ref("body", `${lifted}Mount`),
          AutoMovieArchetypePart.ref(lifted, "root"),
          [0, mul([diff(slatCount, index), rise])],
          { drive: "follower" },
        ),
        [slat]: AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref(lifted, "root"),
          AutoMovieArchetypePart.ref(slat, "root"),
          [mul([-1, tiltTravel]), tiltTravel],
          { drive: "follower" },
        ),
        [`${slat}-slat`]: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(slat, "solid-slat"), AutoMovieArchetypePart.ref(`${slat}-slat`, "origin")),
      },
      controls: {
        [lifted]: { joint: lifted },
        [slat]: { joint: slat },
      },
      rig: {
        couplings: [
          AutoMovieArchetypeCoupling.follow({ id: `${slat}Follows`, leader: "slatTilt", follower: slat }),
          {
            type: "pickup",
            id: `${lifted}Pickup`,
            leader: { of: below },
            follower: { of: lifted },
            point: { part: below, contact: "root" },
            against: { part: lifted, contact: "root" },
            gap: stackPitch,
          },
        ],
      },
    };
  };

  const first = makeSlats("lift");
  const childDrawings = childDrawingsOf(drawings, uses);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    lines,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      bottomBar: AutoMovieArchetypePart.ref("lift", "bottomBar"),
      tiltWand: AutoMovieArchetypePart.ref("slatTilt", "tiltWand"),
      liftCord: AutoMovieArchetypePart.ref("cordPull", "liftCord"),
    },
    sites: {
      bottomBar: AutoMovieArchetypePart.ref("lift", "bottomBar"),
      tiltWand: AutoMovieArchetypePart.ref("slatTilt", "tiltWand"),
      liftCord: AutoMovieArchetypePart.ref("cordPull", "liftCord"),
    },
    controls: {
      lift: { joint: "lift" },
      slatTilt: { joint: "slatTilt" },
      cordPull: { joint: "cordPull" },
    },
    rig: {
      couplings: [AutoMovieArchetypeCoupling.follow({ id: "cordPullFollows", leader: "lift", follower: "cordPull" })],
    },
    groups: [
      {
        count: {
          name: "slatCount",
          value: asked,
          least: 1,
          most: MOST_COPIES,
          reason: "Slats hang between the head rail and the bar.",
        },
        index: "slat",
        atFirst: { ...first, joins: { ...first.joins, ...slideJoins } },
        afterFirst: makeSlats("slatLift{slat.previous}"),
        empty: { joins: slideJoins },
      },
    ],
    ...(childDrawings === undefined ? {} : { childDrawings }),
    totalKg: mass,
  });
}
