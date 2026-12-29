import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeWindowCovering as Covering } from "../../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { builtCount } from "../../authored-measures/builtCount";
import { CURTAIN_BUILD } from "../../window-covering/CURTAIN_BUILD";
import type { IStatedCount } from "../IStatedCount";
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
import { following } from "../mechanism/following";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { sized } from "../mechanism/sized";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { wireArc } from "../mechanism/wireArc";

/** Declare the rod of a curtain, one side's cloth or a venetian blind, each toward `+Z`. */
export function declareWindowCoveringPart(params: Covering.IPartParams): IAutoMoviePartAssembly {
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
const spaced = (count: number): Readonly<Record<string, IStatedCount>> => ({
  spacings: { count, least: 1, reason: "A cloth hangs from a ring at either side." },
});

/**
 * A rod with rings that share the way of the leading ones evenly, down to none for the last, and
 * a stiff hem on each leading ring.
 */
function curtain(params: Covering.ICurtainPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = Covering.REFERENCE.curtain.mass,
    spacings: asked = CURTAIN_BUILD.spacings,
    fittings,
    drawings,
    ...stated
  } = params;
  const spacings: number = builtCount(asked, 1);
  const { ring, tube, finial, bracket } = { ...CURTAIN_BUILD.fittings, ...fittings };
  const size = sized<Covering.CurtainDimension>(Covering.REFERENCE.curtain, stated);
  const { drop, mountHeight, wallGap, hemWidth, hemThickness } = size;
  const { rodDiameter, drawTravel, wandLength } = size;
  const half: PartMeasure = times(0.5, size.width);
  // The rings hang on the top of the rod, and the cloth on their lowest point.
  const ringY: PartMeasure = minus(mountHeight, times(ring - tube - 0.5, rodDiameter));
  const hook: PartMeasure = minus(mountHeight, times(2 * ring - 0.5, rodDiameter));
  const foot: PartMeasure = minus(hook, drop);
  const wand: PartMeasure = times(0.5, size.wandDiameter);
  const wandAt = (y: PartMeasure): PartPoint => [
    times(0.5, hemWidth),
    y,
    plus(times(0.5, hemThickness), wand),
  ];
  const held: Record<string, IPartSolid> = {};
  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelCoupling[] = [following("trackRight", "track")];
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
        [times(0.5 * way, hemWidth), plus(foot, times(0.5, drop)), 0],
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
    for (let index = 0; spacings > 0 && index <= spacings; ++index) {
      const name: string = `${side}Ring${index}`;
      const share: number = 1 - index / spacings;
      const at: PartPoint = [
        times(way, plus(hemWidth, times(index / spacings, minus(size.panelWidth, hemWidth)))),
        ringY,
        0,
      ];
      members[name] = {
        // The outermost ring stays where it is.
        joint:
          share === 0
            ? undefined
            : {
                type: "slide",
                at,
                turn: facing(out),
                range: [0, times(share, drawTravel)],
                drive: "follower",
              },
        solids: {
          ring: wireArc(
            "aluminium",
            times(ring, rodDiameter),
            times(tube, rodDiameter),
            at,
            facing("+x"),
            undefined,
            heft(0.01),
          ),
        },
        sites: { [`${side}Hook${index}`]: pointContact([at[0], hook, 0], facing("-y")) },
      };
      if (share !== 0) couplings.push(following(name, "track", share));
      if (way === 1) {
        if (share !== 0) pairs.push([name, `rightRing${index}`]);
        pairs.push([`leftHook${index}`, `rightHook${index}`]);
      }
    }
  }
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
    counts: spaced(asked),
  });
}

/** A cloth that hangs flat below the middle of its heading. */
function curtainPanel(params: Covering.ICurtainPanelPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, spacings: asked = CURTAIN_BUILD.spacings, drawings, ...stated } = params;
  const spacings: number = builtCount(asked, 1);
  const { width, length, thickness, arealMass } = sized<Covering.CurtainPanelDimension>(
    Covering.REFERENCE.curtainPanel,
    stated,
  );
  const foot: PartMeasure = times(-1, length);
  const eyelets: Record<string, IPartContact> = {};
  for (let index = 0; spacings > 0 && index <= spacings; ++index)
    eyelets[`eyelet${index}`] = pointContact(
      [times(0.5 - index / spacings, width), 0, 0],
      facing("+y"),
    );
  return declareMechanismPart({
    members: {
      body: {
        solids: {
          panel: boxSolid("polyester", [width, length, thickness], [0, times(0.5, foot), 0], {
            weight: {
              type: "density",
              kgPerM3: { operator: "/", left: arealMass, right: thickness },
            },
          }),
        },
        sites: {
          heading: edgeContact(width, [0, 0, 0], facing("+y")),
          lowerHem: edgeContact(width, [0, foot, 0], facing("-y")),
          ...eyelets,
          leftCorner: pointContact([times(0.5, width), foot, 0], facing("-y")),
          rightCorner: pointContact([times(-0.5, width), foot, 0], facing("-y")),
        },
      },
    },
    pairs: [["leftCorner", "rightCorner"]],
    drawings,
    counts: spaced(asked),
  });
}

/**
 * A blind whose bottom bar picks the slats up one after another, the lowest first, until they lie
 * stacked below the head rail.
 *
 * Four live ladder cords span the head rail and bottom bar, and one live lift cord runs from the
 * cord lock to the moving tassel.
 */
function blinds(params: Covering.IBlindsPartParams): IAutoMoviePartAssembly {
  const {
    kind: _kind,
    mass = Covering.REFERENCE.blinds.mass,
    slatCount: asked = Covering.REFERENCE.blinds.slatCount,
    stackPitch = Covering.REFERENCE.blinds.stackPitch,
    build,
    drawings,
    ...stated
  } = params;
  const slatCount: number = builtCount(asked, 1);
  const { ladder, ladderCord, fitting, inset, tassel } = { ...Covering.BLINDS_BUILD, ...build };
  const size = sized<Exclude<Covering.BlindsDimension, "slatCount" | "stackPitch">>(
    Covering.REFERENCE.blinds,
    stated,
  );
  const { width, mountHeight, headHeight, headDepth, slatDepth, bottomHeight } = size;
  const { tiltTravel, wandLength, cordLength, tasselLength } = size;
  const half: PartMeasure = times(0.5, width);
  const deep: PartMeasure = times(0.5, headDepth);
  const barTop: PartMeasure = plus(minus(mountHeight, size.drop), bottomHeight);
  const railFoot: PartMeasure = minus(mountHeight, headHeight);
  const run: PartMeasure = minus(size.drop, headHeight, bottomHeight);
  const step: PartMeasure = times(1 / (slatCount + 1), run);
  // How far the stack rises from one slat until it takes the next one.
  const rise: PartMeasure = minus(step, stackPitch);
  const travel: PartMeasure = times(slatCount + 1, rise);

  const cord: PartMeasure = times(0.5, size.cordDiameter);
  const board = (y: PartMeasure, height: PartMeasure, share: number): IPartSolid =>
    boxSolid("aluminium", [width, height, slatDepth], [0, y, 0], heft(share));

  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  for (let index = 0; index < slatCount; ++index) {
    const y: PartMeasure = plus(barTop, times(index + 1, step));
    const lifted: string = `slatLift${index}`;
    const below: string = index === 0 ? "lift" : `slatLift${index - 1}`;
    const slat: string = `slat${index}`;
    members[lifted] = {
      joint: {
        type: "slide",
        at: [0, y, 0],
        turn: facing("+y"),
        range: [0, times(slatCount - index, rise)],
        drive: "follower",
      },
    };
    members[slat] = {
      on: lifted,
      joint: {
        type: "hinge",
        at: [0, y, 0],
        turn: facing("+x"),
        range: [times(-1, tiltTravel), tiltTravel],
        drive: "follower",
      },
      solids: { slat: board(y, size.slatThickness, 0.06) },
    };
    couplings.push(following(slat, "slatTilt"), {
      type: "pickup",
      id: `${lifted}Pickup`,
      leader: { of: below },
      follower: { of: lifted },
      // The joint of each stands on the upper face of the bar or in the middle of the slat.
      point: { part: below, contact: "root" },
      against: { part: lifted, contact: "root" },
      gap: stackPitch,
    });
  }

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
  couplings.push(following("cordPull", "lift", 1));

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
    const x: PartMeasure = times(side * ladder, width);
    const z: PartMeasure = times(0.5 * edge, slatDepth);
    lines[label] = {
      from: { at: [x, railFoot, z] },
      to: { on: "lift", at: [x, barTop, z] },
      radius: times(ladderCord, cord),
      material: "nylon",
    };
  }
  return declareMechanismPart({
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
    counts: {
      slatCount: { count: asked, least: 1, reason: "Slats hang between the head rail and the bar." },
    },
  });
}
