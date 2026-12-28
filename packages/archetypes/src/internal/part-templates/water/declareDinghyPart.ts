import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeDinghy as Dinghy } from "../../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { quotient } from "../../authored-measures/quotient";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { middled } from "../mechanism/middled";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { pointContact } from "../mechanism/pointContact";
import { product } from "../mechanism/product";
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { turning } from "../mechanism/turning";
import { dinghyHull } from "./dinghyHull";

/**
 * What each sail weighs beside the rest of the boat: sailcloth of 0.2 kg to the square metre, on a
 * boat of 82 kg. A sail is drawn thicker than its cloth, so its volume does not tell its weight.
 */
const SAILS = { lower: 0.007, upper: 0.007, jib: 0.004 } as const;

const UPRIGHT = facing("+y");

/** A place that turns about the upright, from the way to the bow. */
const FORWARD = facing("+y", "+z");

/** A level axis on which a positive turn lifts what points to the bow. */
const LIFTING = facing("-x", "+z");

/** Declare a sailing dinghy for two on its waterline, with its bow toward `+Z`. */
export function declareDinghyPart(params: Dinghy.IPartParams = {}): IAutoMoviePartAssembly {
  const { build, drawings, jib = "fitted", ...stated } = params;
  const form: Dinghy.IBuild = { ...Dinghy.BUILD, ...build };
  const { rig, rudder, sheet, tiller: helm, extension } = form;
  const given = sized<Dinghy.Dimension>(
    { ...Dinghy.REFERENCE, ...middled(Dinghy.BANDS) },
    stated,
  );
  const boom: PartMeasure = stated.boom ?? times(0.64, given.length);
  const mast: PartMeasure = stated.mastAhead ?? times(0.25, given.length);
  const luff: PartMeasure = luffOf(given.mainArea, boom);
  const size: typeof given = { ...given, boom, luff, mastAhead: mast };
  const { rim, floorHeight, gooseneck, rudderGap, rudderThickness, rudderDepth, beam } = size;
  const hull = dinghyHull(form, size);
  const stern: PartMeasure = times(-0.5, size.length);

  // The gooseneck, where the boom and the foot of the sail meet the mast.
  const tack: PartPoint = [0, gooseneck, mast];
  const rigged = (aft: PartMeasure, up: PartMeasure): readonly [PartMeasure, PartMeasure] => [
    plus(gooseneck, up),
    minus(mast, aft),
  ];
  /** A flat panel in the middle plane of the boat through corners up and along it. */
  const sail = (
    share: number,
    corners: readonly (readonly [up: PartMeasure, along: PartMeasure])[],
  ): IPartSolid => ({
    material: "polyester",
    weight: { type: "allocated", share },
    at: [0, 0, 0],
    shape: {
      type: "loft",
      outer: [-0.5 * rig.cloth, 0.5 * rig.cloth].map((x) => corners.map(([y, z]) => ({ x, y, z }))),
    },
  });
  // The free edge of the mainsail runs straight from the clew to the head.
  const seamed = rigged(times(1 - rig.seam, boom), times(rig.seam, luff));
  const seam = rigged(0, times(rig.seam, luff));

  const hounds: PartPoint = [0, plus(gooseneck, times(rig.hounds, luff)), mast];
  const foot: PartPoint = [0, rim, minus(times(0.5, size.length), times(0.5, size.plank))];
  const stay = (from: PartPoint): IPartSolid =>
    barSolid("stainlessSteel", [0.5 * rig.stay, 0], from, hounds, BY_VOLUME);
  const forestay = (share: number): readonly [PartMeasure, PartMeasure] => [
    plus(times(1 - share, foot[1]), times(share, hounds[1])),
    plus(times(1 - share, foot[2]), times(share, mast)),
  ];
  const abaft: PartMeasure = minus(mast, rig.abaft);
  const chain: PartMeasure = minus(rim, rig.under);
  const side: PartMeasure = hull.side(abaft, chain);

  const block: PartPoint = [0, plus(floorHeight, sheet.up), sheet.ahead];
  // From the block to the hand that holds the tail.
  const rise: number = sheet.handUp - sheet.up;
  const run: number = sheet.handAhead - sheet.ahead;
  const beyond: number = 1 + sheet.spare / Math.sqrt(rise * rise + run * run);

  const hinge: PartMeasure = minus(stern, rudderGap);
  const tillerEnd: PartPoint = [0, plus(rim, helm.tip), plus(stern, size.tillerLength)];
  const reach = (share: number): PartPoint => [
    0,
    tillerEnd[1],
    plus(tillerEnd[2], times(share, size.extension)),
  ];
  const stand = (z: PartMeasure) =>
    padContact([product(size.floorWidth, beam), size.deckDepth], [0, floorHeight, z], UPRIGHT);
  const caseHeight: PartMeasure = plus(size.draft, size.trunkTop);
  const boardFoot: PartMeasure = minus(times(-1, size.draft), size.boardDepth);
  const boardHeight: PartMeasure = plus(size.boardDepth, caseHeight, form.boardHead);
  const members: Record<string, IPartMember> & Readonly<{ body: IPartMember }> = {
    body: {
      solids: {
        ...hull.solids,
        mast: barSolid(
          "aluminium",
          [times(0.5, size.mastDiameter), 0],
          [0, hull.bilge(mast), mast],
          [0, plus(gooseneck, luff, rig.over), mast],
          BY_VOLUME,
        ),
        forestay: stay(foot),
        leftShroud: stay([side, chain, abaft]),
        rightShroud: stay([times(-1, side), chain, abaft]),
        sheetPost: barSolid(
          "stainlessSteel",
          [0.5 * sheet.post, 0],
          [0, floorHeight, sheet.ahead],
          block,
          BY_VOLUME,
        ),
        sheetBlock: ballSolid("nylon", 0.5 * sheet.block, block, BY_VOLUME),
        ...Object.fromEntries(
          rudder.pins.map((up, order) => [
            `rudderPin${order}`,
            barSolid(
              "stainlessSteel",
              [0.5 * rudder.pin, 0],
              [0, up, stern],
              [0, up, minus(hinge, rudder.lap)],
              BY_VOLUME,
            ),
          ]),
        ),
      },
      sites: {
        helmTop: stand(times(-1, size.helmDeckAstern)),
        crewTop: stand(size.crewDeckAhead),
        sheetBlock: pointContact(block, UPRIGHT),
      },
    },
    boom: {
      joint: {
        type: "hinge",
        at: tack,
        turn: facing("+y", "-z"),
        range: [times(-1, size.boomSwing), size.boomSwing],
        home: 0,
      },
      solids: {
        beam: barSolid(
          "aluminium",
          [times(0.5, size.boomDiameter), 0],
          tack,
          [0, gooseneck, minus(mast, boom)],
          BY_VOLUME,
        ),
        lowerSail: sail(SAILS.lower, [rigged(0, 0), rigged(boom, 0), seamed, seam]),
        upperSail: sail(SAILS.upper, [seam, seamed, rigged(0, luff)]),
      },
      sites: { clew: pointContact([0, gooseneck, minus(mast, boom)], UPRIGHT) },
    },
    daggerboard: {
      // Up through its case until its foot is level with the bottom.
      joint: {
        type: "slide",
        at: [0, plus(boardFoot, boardHeight), size.boardAhead],
        turn: UPRIGHT,
        range: [0, size.boardDepth],
        home: 0,
      },
      solids: {
        board: boxSolid(
          "epoxyGlassFibre",
          [size.boardThickness, boardHeight, size.boardChord],
          [0, plus(boardFoot, times(0.5, boardHeight)), size.boardAhead],
          BY_VOLUME,
        ),
      },
      ports: { boardHead: { at: [0, plus(boardFoot, boardHeight), size.boardAhead] } },
    },
    rudder: {
      joint: {
        type: "hinge",
        at: [0, rim, stern],
        turn: FORWARD,
        range: [times(-1, size.rudderTurn), size.rudderTurn],
        home: 0,
      },
      solids: {
        blade: boxSolid(
          "epoxyGlassFibre",
          [rudderThickness, plus(rudderDepth, rudder.over), size.rudderChord],
          [
            0,
            times(0.5, minus(rudder.over, rudderDepth)),
            minus(hinge, times(0.5, size.rudderChord)),
          ],
          BY_VOLUME,
        ),
        head: boxSolid(
          "epoxyGlassFibre",
          [rudderThickness, rim, rudder.deep],
          [0, plus(rudder.low, times(0.5, rim)), minus(hinge, 0.5 * rudder.deep)],
          BY_VOLUME,
        ),
        tiller: barSolid(
          "aluminium",
          [0.5 * helm.thick, 0],
          [0, plus(rim, helm.root), minus(hinge, helm.lap)],
          tillerEnd,
          BY_VOLUME,
        ),
      },
      sites: { tillerEnd: pointContact(tillerEnd, UPRIGHT) },
    },
    // A universal joint at the end of the tiller carries its extension.
    extensionSwing: {
      on: "rudder",
      joint: {
        type: "hinge",
        at: tillerEnd,
        turn: FORWARD,
        range: [-extension.swing, extension.swing],
        home: 0,
      },
    },
    extensionLift: {
      on: "extensionSwing",
      joint: {
        type: "hinge",
        at: tillerEnd,
        turn: LIFTING,
        range: [-extension.lower, extension.raise],
        home: 0,
      },
      solids: {
        rod: barSolid(
          "aluminium",
          [times(0.5, size.gripDiameter), 0],
          tillerEnd,
          reach(1),
          BY_VOLUME,
        ),
      },
      sites: {
        tiller: gripContact(
          times(extension.hold, size.extension),
          times(0.5, size.gripDiameter),
          reach(extension.grip),
          FORWARD,
        ),
      },
    },
    // The tail of the sheet swings and lifts about the block, wherever the hand leads it.
    sheetSwing: {
      joint: {
        type: "hinge",
        at: block,
        turn: FORWARD,
        range: [-sheet.swing, sheet.swing],
        home: 0,
      },
    },
    sheetLift: {
      on: "sheetSwing",
      joint: {
        type: "hinge",
        at: block,
        turn: LIFTING,
        range: [-sheet.lower, sheet.raise],
        home: 0,
      },
      solids: {
        tail: barSolid(
          "polyester",
          [times(0.5, size.sheetDiameter), 0],
          block,
          [0, plus(block[1], beyond * rise), sheet.ahead + beyond * run],
          BY_VOLUME,
        ),
      },
      sites: {
        // The palm looks along the tail toward the stern.
        mainSheet: gripContact(
          size.sheetTail,
          times(0.5, size.sheetDiameter),
          [0, plus(floorHeight, sheet.handUp), sheet.handAhead],
          turning("x", { function: "atan", of: -rise / run }, FORWARD),
        ),
      },
    },
  };
  if (jib === "fitted")
    members.jib = {
      // About the forestay, on which it is hanked.
      joint: {
        type: "hinge",
        at: foot,
        turn: tilted(
          "x",
          times(-1, {
            function: "atan",
            of: quotient(minus(foot[2], mast), minus(hounds[1], foot[1])),
          }),
        ),
        range: [times(-1, size.jibSwing), size.jibSwing],
        home: 0,
      },
      solids: {
        sail: sail(SAILS.jib, [
          forestay(rig.jib[0]),
          forestay(rig.jib[1]),
          [size.jibClewHeight, plus(mast, size.jibClewAhead)],
        ]),
      },
      ports: { jibClew: { at: [0, size.jibClewHeight, plus(mast, size.jibClewAhead)] } },
    };
  return declareMechanismPart({
    members,
    lines: {
      mainSheetReturn: {
        from: { on: "boom", at: [0, gooseneck, minus(mast, boom)] },
        to: { at: block },
        radius: times(0.5, size.sheetDiameter),
        material: "polyester",
      },
    },
    totalKg: size.mass,
    drawings,
  });
}

/** The height of a mainsail, which is half the rectangle of its boom and its luff. */
function luffOf(area: PartMeasure, boom: PartMeasure): PartMeasure {
  if (typeof area === "number" && typeof boom === "number") return (2 * area) / boom;
  // Two measures divide by their units, and a bare number takes the unit of the other.
  return times(
    2,
    typeof area === "number" || typeof boom === "number"
      ? quotient(area, boom)
      : { operator: "/", left: area, right: boom },
  );
}
