import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeWindowCovering } from "../../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { MOST_COPIES } from "../../authored-measures/MOST_COPIES";
import { CURTAIN_BUILD } from "../../window-covering/CURTAIN_BUILD";
import { placedPort } from "../placedPort";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartLine } from "../mechanism/IPartLine";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { memberGroup } from "../mechanism/memberGroup";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { wireArc } from "../mechanism/wireArc";

/** Declare the rod of a curtain, one side's cloth or a venetian blind, each toward `+Z`. */
export function declareWindowCoveringPart(params: AutoMovieArchetypeWindowCovering.IPartParams): IAutoMoviePartAssembly {
  switch (params.kind) {
    case "curtain":
      return curtain(params);
    case "curtainPanel":
      return curtainPanel(params);
    case "blinds":
      return blinds(params);
  }
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** What the compiler checks of the way from ring to ring, which has a ring at both ends. */
const spaced = (value: number) => ({
  name: "spacings", value, least: 1, most: MOST_COPIES - 1,
  reason: "A cloth hangs from a ring at either side.",
});

/**
 * A rod with rings that share the way of the leading ones evenly, down to none for the last, and
 * a stiff hem on each leading ring.
 */
function curtain(params: AutoMovieArchetypeWindowCovering.ICurtainPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = AutoMovieArchetypeWindowCovering.REFERENCE.curtain.mass,
    spacings: asked = CURTAIN_BUILD.spacings,
    fittings,
    drawings,
    ...stated
  } = params;
  const { ring, tube, finial, bracket } = { ...CURTAIN_BUILD.fittings, ...fittings };
  const size = sized<AutoMovieArchetypeWindowCovering.CurtainDimension>(AutoMovieArchetypeWindowCovering.REFERENCE.curtain, stated);
  const { drop, mountHeight, wallGap, hemWidth, hemThickness } = size;
  const { rodDiameter, drawTravel, wandLength } = size;
  const half: PartMeasure = times(0.5, size.width);
  // The rings hang on the top of the rod, and the cloth on their lowest point.
  const ringY: PartMeasure = minus(mountHeight, times(minus(ring, tube, 0.5), rodDiameter));
  const hook: PartMeasure = minus(mountHeight, times(minus(times(2, ring), 0.5), rodDiameter));
  const foot: PartMeasure = minus(hook, drop);
  const wand: PartMeasure = times(0.5, size.wandDiameter);
  const wandAt = (y: PartMeasure): PartPoint => [
    times(0.5, hemWidth),
    y,
    plus(times(0.5, hemThickness), wand),
  ];
  const held: Record<string, IPartSolid> = {};
  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    AutoMovieArchetypeCoupling.follow({ id: "trackRightFollows", leader: "track", follower: "trackRight" }),
  ];
  const pairs: [string, string][] = [
    ["track", "trackRight"],
    ["leftDrawEdge", "rightDrawEdge"],
    ["leftHemFoot", "rightHemFoot"],
  ];
  for (const [side, way] of SIDES) {
    const out = way === 1 ? "+x" : "-x";
    held[`${side}Finial`] = ballSolid(
      "aluminium",
      times(finial, rodDiameter),
      [times(way, half), mountHeight, 0],
      heft(0.1),
    );
    held[`${side}Bracket`] = tubeSolid(
      "aluminium",
      [times(bracket, rodDiameter), 0],
      wallGap,
      [times(way, half), mountHeight, times(-1, wallGap)],
      { turn: facing("+z"), ...heft(0.1) },
    );
    const solids: Record<string, IPartSolid> = {
      hem: boxSolid(
        "polyester",
        [hemWidth, drop, hemThickness],
        [times(times(0.5, way), hemWidth), plus(foot, times(0.5, drop)), 0],
        heft(0.15),
      ),
    };
    const sites: Record<string, IPartContact> = {
      [`${side}DrawEdge`]: edgeContact(
        drop,
        [0, plus(foot, times(0.5, drop)), 0],
        facing(way === 1 ? "-x" : "+x", "+y"),
      ),
      [`${side}HemFoot`]: pointContact([times(way, hemWidth), foot, 0], facing("-y")),
    };
    if (way === 1) {
      solids.wand = tubeSolid(
        "abs",
        [wand, 0],
        wandLength,
        wandAt(minus(hook, wandLength)),
        heft(0.08),
      );
      sites.wand = gripContact(
        wandLength,
        wand,
        wandAt(minus(hook, times(0.5, wandLength))),
        facing("+z", "+y"),
      );
    }
    members[way === 1 ? "track" : "trackRight"] = {
      joint: {
        type: "slide",
        at: [times(way, hemWidth), ringY, 0],
        turn: facing(out),
        range: [0, drawTravel],
        drive: way === 1 ? undefined : "follower",
      },
      solids,
      sites,
    };
  }
  const rings = (fixed: boolean): IAutoMoviePartAssembly.IGroupBody => {
    const fraction: PartMeasure = { operator: "/", left: { dimension: "{ring}" }, right: asked };
    const share = minus(1, fraction);
    const row: Record<string, IPartMember> = {};
    const ties: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
    for (const [side, way] of SIDES) {
      const name = `${side}Ring{ring}`;
      const at: PartPoint = [
        times(way, plus(hemWidth, times(fraction, minus(size.panelWidth, hemWidth)))),
        ringY,
        0,
      ];
      row[name] = {
        joint: fixed ? undefined : {
          type: "slide", at, turn: facing(way === 1 ? "+x" : "-x"),
          range: [0, times(share, drawTravel)], drive: "follower",
        },
        solids: {
          ring: wireArc("aluminium", times(ring, rodDiameter), times(tube, rodDiameter),
            at, facing("+x"), undefined, heft(0.01)),
        },
        sites: { [`${side}Hook{ring}`]: pointContact([at[0], hook, 0], facing("-y")) },
      };
      if (!fixed)
        ties.push(AutoMovieArchetypeCoupling.follow({ id: `${name}Follows`, leader: "track", follower: name }, share));
    }
    return memberGroup({
      members: { body: {}, ...row },
      couplings: ties,
      pairs: [
        ...(!fixed ? [["leftRing{ring}", "rightRing{ring}"] as const] : []),
        ["leftHook{ring}", "rightHook{ring}"],
      ],
    });
  };
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          rod: tubeSolid(
            "aluminium",
            [times(0.5, rodDiameter), 0],
            size.width,
            [times(-1, half), mountHeight, 0],
            { turn: facing("+x"), ...heft(1.2) },
          ),
          ...held,
        },
      },
      ...members,
    },
    couplings,
    pairs,
    totalKg: mass,
    drawings,
    groups: [{
      count: spaced(asked), index: "ring", extra: 1,
      beforeLast: rings(false), atLast: rings(true),
    }],
  });
}

/** A cloth that hangs flat below the middle of its heading. */
function curtainPanel(params: AutoMovieArchetypeWindowCovering.ICurtainPanelPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    spacings: asked = CURTAIN_BUILD.spacings,
    cloth,
    drawings,
    ...stated
  } = params;
  const { width, length, thickness, arealMass } = sized<AutoMovieArchetypeWindowCovering.CurtainPanelDimension>(
    AutoMovieArchetypeWindowCovering.REFERENCE.curtainPanel,
    stated,
  );
  const halfLength: PartMeasure = times(0.5, length);
  const eyelet = placedPort({
    at: [times(minus(0.5, { operator: "/", left: { dimension: "{eye}" }, right: asked }), width), halfLength, 0],
    turn: facing("+y"),
  });
  const ref = { use: "body-panel", name: "eyelet{eye}" };
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          panel: {
            shape: { type: "box", width, height: length, depth: thickness },
            at: [0, 0, 0],
            material: "polyester",
            origin: [0, halfLength, 0],
            weight: {
              type: "density",
              kgPerM3: { operator: "/", left: arealMass, right: thickness },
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
            sites: {
              heading: edgeContact(width, [0, halfLength, 0], facing("+y")),
              lowerHem: edgeContact(width, [0, times(-1, halfLength), 0], facing("-y")),
              leftCorner: pointContact(
                [times(0.5, width), times(-1, halfLength), 0],
                facing("-y"),
              ),
              rightCorner: pointContact(
                [times(-0.5, width), times(-1, halfLength), 0],
                facing("-y"),
              ),
            },
          },
        },
      },
    },
    pairs: [["leftCorner", "rightCorner"]],
    drawings,
    groups: [{
      count: spaced(asked), index: "eye", extra: 1,
      each: {
        childPorts: { "body-panel": { "eyelet{eye}": eyelet } },
        childSites: {
          "body-panel": { "eyelet{eye}": { frame: eyelet.frame, surface: { type: "point" } } },
        },
        ports: { "eyelet{eye}": ref },
        sites: { "eyelet{eye}": ref },
      },
    }],
  });
}

/**
 * A blind whose bottom bar picks the slats up one after another, the lowest first, until they lie
 * stacked below the head rail.
 *
 * Four live ladder cords span the head rail and bottom bar, and one live lift cord runs from the
 * cord lock to the moving tassel.
 */
function blinds(params: AutoMovieArchetypeWindowCovering.IBlindsPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = AutoMovieArchetypeWindowCovering.REFERENCE.blinds.mass,
    slatCount: asked = AutoMovieArchetypeWindowCovering.REFERENCE.blinds.slatCount,
    stackPitch = AutoMovieArchetypeWindowCovering.REFERENCE.blinds.stackPitch,
    build,
    drawings,
    ...stated
  } = params;
  const slatCount: PartMeasure = { dimension: "{slat.count}" };
  const { ladder, ladderCord, fitting, inset, tassel } = { ...AutoMovieArchetypeWindowCovering.BLINDS_BUILD, ...build };
  const size = sized<Exclude<AutoMovieArchetypeWindowCovering.BlindsDimension, "slatCount" | "stackPitch">>(
    AutoMovieArchetypeWindowCovering.REFERENCE.blinds,
    stated,
  );
  const { width, mountHeight, headHeight, headDepth, slatDepth, bottomHeight } = size;
  const { tiltTravel, wandLength, cordLength, tasselLength } = size;
  const half: PartMeasure = times(0.5, width);
  const deep: PartMeasure = times(0.5, headDepth);
  const barTop: PartMeasure = plus(minus(mountHeight, size.drop), bottomHeight);
  const railFoot: PartMeasure = minus(mountHeight, headHeight);
  const run: PartMeasure = minus(size.drop, headHeight, bottomHeight);
  const step: PartMeasure = { operator: "/", left: run, right: plus(slatCount, 1) };
  // How far the stack rises from one slat until it takes the next one.
  const rise: PartMeasure = minus(step, stackPitch);
  const travel: PartMeasure = times(plus(slatCount, 1), rise);

  const cord: PartMeasure = times(0.5, size.cordDiameter);
  const board = (y: PartMeasure, height: PartMeasure, share: number): IPartSolid =>
    boxSolid("aluminium", [width, height, slatDepth], [0, y, 0], heft(share));

  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  const slats = (below: string): IAutoMoviePartAssembly.IGroupBody => {
    const index: PartMeasure = { dimension: "{slat}" };
    const y = plus(barTop, times(plus(index, 1), step));
    const lifted = "slatLift{slat}";
    const slat = "slat{slat}";
    return memberGroup({
      members: {
        body: {},
        [lifted]: {
          joint: {
            type: "slide", at: [0, y, 0], turn: facing("+y"),
            range: [0, times(minus(slatCount, index), rise)], drive: "follower",
          },
        },
        [slat]: {
          on: lifted,
          joint: {
            type: "hinge", at: [0, y, 0], turn: facing("+x"),
            range: [times(-1, tiltTravel), tiltTravel], drive: "follower",
          },
          solids: { slat: board(y, size.slatThickness, 0.06) },
        },
      },
      couplings: [AutoMovieArchetypeCoupling.follow({ id: `${slat}Follows`, leader: "slatTilt", follower: slat }), {
        type: "pickup", id: `${lifted}Pickup`,
        leader: { of: below }, follower: { of: lifted },
        point: { part: below, contact: "root" },
        against: { part: lifted, contact: "root" },
        gap: stackPitch,
      }],
    });
  };

  const box: PartMeasure = times(fitting, headHeight);
  const aside: PartMeasure = minus(half, times(inset, headHeight));
  const front: PartMeasure = plus(deep, times(0.5, box));
  const boxed = (x: PartMeasure): IPartSolid =>
    boxSolid("abs", [box, box, box], [x, plus(railFoot, times(0.5, box)), front], heft(0.03));
  const wand: PartMeasure = times(0.5, size.wandDiameter);
  const tasselTop: PartMeasure = minus(railFoot, cordLength);
  const tasselFoot: PartMeasure = minus(tasselTop, tasselLength);
  const bead: PartMeasure = times(0.5, size.tasselDiameter);
  const cordX: PartMeasure = times(-1, aside);
  members.cordPull = {
    joint: {
      type: "slide",
      at: [cordX, tasselTop, front],
      turn: facing("-y"),
      range: [0, travel],
      drive: "follower",
    },
    solids: {
      tassel: {
        material: "abs",
        at: [cordX, tasselFoot, front],
        shape: {
          type: "tube",
          stations: tassel.map(({ at, width: wide }) => ({
            y: times(at, tasselLength),
            outer: times(wide, bead),
            inner: 0,
          })),
        },
        ...heft(0.005),
      },
    },
    sites: {
      liftCord: gripContact(
        tasselLength,
        bead,
        [cordX, plus(tasselFoot, times(0.5, tasselLength)), front],
        facing("+z", "+y"),
      ),
    },
  };
  couplings.push(AutoMovieArchetypeCoupling.follow({ id: "cordPullFollows", leader: "lift", follower: "cordPull" }));

  const lines: Record<string, IPartLine> = {
    liftCord: {
      from: { at: [cordX, railFoot, front] },
      to: { on: "cordPull", at: [cordX, tasselTop, front] },
      radius: cord,
      material: "nylon",
    },
  };
  for (const [label, side, edge] of [
    ["ladderLeftFront", 1, 1],
    ["ladderLeftBack", 1, -1],
    ["ladderRightFront", -1, 1],
    ["ladderRightBack", -1, -1],
  ] as const) {
    const x: PartMeasure = times(side, times(ladder, width));
    const z: PartMeasure = times(times(0.5, edge), slatDepth);
    lines[label] = {
      from: { at: [x, railFoot, z] },
      to: { on: "lift", at: [x, barTop, z] },
      radius: times(ladderCord, cord),
      material: "nylon",
    };
  }
  const blind = declareMechanismPart({
    members: {
      body: {
        solids: {
          headRail: blockSolid(
            "aluminium",
            [times(-1, half), railFoot, times(-1, deep)],
            [half, mountHeight, deep],
            heft(0.7),
          ),
          tilter: boxed(aside),
          cordLock: boxed(cordX),
        },
      },
      lift: {
        joint: { type: "slide", at: [0, barTop, 0], turn: facing("+y"), range: [0, travel] },
        solids: {
          bar: board(minus(barTop, times(0.5, bottomHeight)), bottomHeight, 0.5),
        },
        sites: {
          bottomBar: padContact(
            [width, bottomHeight],
            [0, minus(barTop, times(0.5, bottomHeight)), times(0.5, slatDepth)],
            facing("+z"),
          ),
        },
      },
      slatTilt: {
        joint: {
          type: "hinge",
          at: [aside, railFoot, front],
          turn: facing("+y"),
          range: [times(-1, tiltTravel), tiltTravel],
        },
        solids: {
          wand: tubeSolid(
            "abs",
            [wand, 0],
            wandLength,
            [aside, minus(railFoot, wandLength), front],
            heft(0.05),
          ),
        },
        sites: {
          tiltWand: gripContact(
            wandLength,
            wand,
            [aside, minus(railFoot, times(0.5, wandLength)), front],
            facing("+z", "+y"),
          ),
        },
      },
      ...members,
    },
    lines,
    couplings,
    totalKg: mass,
    drawings,
    groups: [],
  });
  const { lift, cordPull, ...joins } = blind.joins;
  const first = slats("lift");
  // The compiler binds {slat.count} to zero in the empty branch, leaving the bar and cord linked.
  const slides = { lift: lift!, cordPull: cordPull! };
  return {
    ...blind,
    joins,
    groups: [{
      count: { name: "slatCount", value: asked, least: 1, most: MOST_COPIES,
        reason: "Slats hang between the head rail and the bar." },
      index: "slat",
      atFirst: { ...first, joins: { ...first.joins, ...slides } },
      afterFirst: slats("slatLift{slat.previous}"),
      empty: { joins: slides },
    }],
  };
}
