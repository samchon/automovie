import { attentionParts } from "../../../internal/social/attentionParts";
import { AutoMovieArchetypeBow, AutoMovieArchetypeHolster, AutoMovieArchetypeProjectile, AutoMovieArchetypeUnits } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionShooting } from "../../../templates/archery/AutoMovieMotionShooting";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { squareTo } from "../../../internal/whole-body/squareTo";
import { bounded } from "../../../internal/statement/bounded";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { archeryTarget } from "./archeryTarget";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { limbs } from "./limbs";
import { metBy } from "./metBy";
import { partModel } from "./partModel";
import { propAct } from "./propAct";

/**
 * An archer, whose left side looks at the mark, takes an arrow out of a quiver, lays it on the
 * string, draws to the jaw or to the ear, and looses.
 *
 * All places, degrees and seconds are chosen, and the speed of the arrow is measured.
 *
 * The string goes home at a stated speed, and the limbs follow it.
 */
export function archeryCases(): readonly IStagedCase[] {
  return [takesArrow(), nocked(), drawn("archery-draw", "rightJaw", 0.5), drawn("archery-draw-ear", "rightEar", 0.56), loosed()];
}

/** The arrow comes out of the quiver at the right hip while the left hand keeps the bow. */
function takesArrow(): IStagedCase {
  const slot = onPart("quiver", "slot1");
  const point = onPart("arrow", "tip");
  return companyCase("archery-quiver-draw", {
    seconds: 3.2, persons: ARCHER,
    things: () => [...equipment(), inHand.loose(partModel("quiver", AutoMovieArchetypeHolster.part({ kind: "quiver", length: TUBE, diameter: 0.09, wall: 0.003, slots: 12, kg: 0.65 })))],
    does: () => [
      ...keepsBow(null), jointKept("bow", "string", 0), inHand.holds("quiver", { a: onPart("quiver"), b: shifted(onPart("a"), limbs.metres({ x: -0.23, y: 0.45 - limbs.HIPS, z: -0.12 })) }),
      inHand.holds("arrow", { a: point, b: facing(slot) }, at("takes/end")),
      // The hand may lie anywhere round the shaft.
      AutoMovieMotionHandling.takeFromCarrier({
        id: "takes", location: here(), from: BEGIN, grip: onArrow({ turnZ: OPEN, turnX: bounded(30) }), arrives: 0.55, loads: 0.12, holds: null,
        closes: graspOf({ on: "arrow", digits: ["Thumb", "Index", "Middle"], open: "pinched" }), stance: UNSTATED,
      }),
      AutoMovieMotionHandling.drawFromCarrier({
        id: "draws", location: here(), from: at("takes/end"), guide: { a: point, b: facing(slot), hold: { y: OPEN } },
        free: { end: point, target: facing(shifted(slot, { y: TUBE + 0.03 })), arrives: 0.5, stance: UNSTATED },
        carry: propAct.comes(onPart("arrow", "nock"), bodyWish.aimed("a", { x: -0.1, y: 1.15, z: 0.35 }, TO_ARCHER), 0.7, propAct.nearly(15)),
      }),
      bodySeen.past(point, onPart("quiver", "mount"), AXES.up, "draws/drawn", { least: 0.02 }), bodySeen.apart(onPart("arrow", "nock"), "rightPalm", "draws/end", { most: 0.14 }), bodySeen.apart(GRIP, "leftPalm", "draws/end", { most: 0.03 }),
    ],
  });
}

/** The nock comes onto the string from the front, and the fingers let the shaft go. */
function nocked(): IStagedCase {
  return companyCase("archery-nock", {
    seconds: 2.4, persons: ARCHER, things: equipment,
    does: () => [...keepsBow(null), jointKept("bow", "string", 0), ...nocks(null), propAct.shapes("right opens", at("nocks/contact"), "right", FINGERS.eased, at("nocks/leaves"), null), bodySeen.apart(onPart("arrow", "nock"), STRING, "nocks/end", { most: 0.005 })],
  });
}

/** The bow goes up to the mark, and the string comes to a place on the face. */
function drawn(name: string, anchor: "rightJaw" | "rightEar", metres: number): IStagedCase {
  return companyCase(name, {
    seconds: 3.4, persons: ARCHER, things: equipment,
    does: () => [
      ...keepsBow(at("nocks/leaves")), jointKept("bow", "string", 0, { until: at("draws/contact") }), ...nocks(null), ...watches(), draws(anchor, 0.4, null), propAct.shapes("right holds", STAGE_START, "right", FINGERS.pinched, 0.2, null), ...fullDraw(anchor, metres),
    ],
  });
}

/** The fingers open at the full draw, the string goes home and the open hand goes back along the line. */
function loosed(): IStagedCase {
  const left: IAutoMovieInstantReference = at("looses/launch");
  return companyCase("archery-loose", {
    seconds: 4, persons: ARCHER, things: () => [...equipment(), archeryTarget({ x: -LINE.z, face: FAR })],
    does: () => [
      ...keepsBow(at("nocks/leaves")), jointKept("bow", "string", 0, { until: at("draws/contact") }), ...nocks(left), ...watches(), draws("rightJaw", at("looses/break"), at("looses/break")),
      AutoMovieMotionShooting.shoot({
        id: "looses", location: here(), from: at("draws/drawn"), keeps: [], trigger: null, breaks: 0.4, lock: HOME, drives: [{ coordinate: { body: "bow", of: "string" }, value: 0 }],
        shots: [{ grip: null, thing: onPart("arrow", "nock"), leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: SPEED } }, speedTolerance: 2 } }], kicks: [], springs: [],
        recovers: [raised(0.3), propAct.comes(PADS, bodyWish.spot("a", { x: -0.2, y: LINE.y + 0.02, z: 0.08 }), 0.3)], stance: UNSTATED,
      }),
      jointKept("bow", "string", 0, { from: left }), metBy(["arrow"], ["target"], { type: "stick" }),
      propAct.shapes("right holds", STAGE_START, "right", FINGERS.pinched, 0.2, at("looses/break")), propAct.shapes("right opens", at("looses/break"), "right", FINGERS.eased, 0.08, null),
      ...fullDraw("rightJaw", 0.5), { ...after("soon", left, 0.15), location: here() }, bodySeen.moved(onPart("arrow", "nock"), "looses/launch", "soon", { least: 5.5 }, AXES.ahead),
      bodySeen.moved(PADS, "looses/launch", "looses/end", { most: limbs.metre(-0.04) }, AXES.ahead), bodySeen.apart(GRIP, "leftPalm", "looses/end", { most: 0.03 }),
    ],
  });
}

/** The left hand holds the bow upright, and keeps it low before the body until it is raised. `null`, to the end. */
function keepsBow(until: IAutoMovieInstantReference | null): readonly IAutoMovieStagingStatement[] {
  // The web of the thumb lies behind the bow, and the palm looks half ahead of the archer.
  const grip: IAutoMovieMotionJoin = barGrip.join("left", { on: shifted(GRIP, undefined, turnedBy("x", -70)), radius: 0.0176, turn: 180, hold: "firm" });
  const ground = shifted(held(onPart("a"), STAGE_START), limbs.metres({ y: -limbs.HIPS }));
  const target = shifted(ground, limbs.metres({ x: 0.34, y: 1.12, z: 0.34 }), squareTo(OUT, TO_ARCHER));
  const low = propAct.comes(GRIP, target, 0.5, propAct.within(8));
  return [
    inHand.holds("bow", grip), propAct.shapes("left holds", STAGE_START, "left", FINGERS.grippedWide, 0.2, null),
    until === null ? propAct.keeps("readies", STAGE_START, low) : AutoMovieMotionReach.bring({ ...low, id: "readies", location: here(), from: STAGE_START, stays: until, stance: UNSTATED }),
  ];
}

/** The right hand brings the arrow, which it has, to the string. The string has it until a moment, with `null` to the end. */
function nocks(until: IAutoMovieInstantReference | null): readonly IAutoMovieStagingGroup[] {
  const { a, b } = onArrow();
  return [
    inHand.holds("arrow", { a: b, b: a }, at("nocks/leaves")),
    AutoMovieMotionHandling.putDown({
      id: "nocks", location: here(), from: at("readies/arrival"), grip: null, place: { a: facing(STRING), b: onPart("arrow", "nock"), clear: 0.03 },
      arrives: 0.7, releases: 0.15, opens: null, returns: null, stays: until, stance: UNSTATED,
    }),
  ];
}

/** The fingers take the string at the nock and draw it to the face, while the bow goes up to the line. */
function draws(anchor: "rightJaw" | "rightEar", lasts: number | IAutoMovieInstantReference, holds: IAutoMovieInstantReference | null): IAutoMovieStagingGroup {
  return AutoMovieMotionShooting.drawBow({
    id: "draws", location: here(), from: at("nocks/leaves"), draws: [{ ...gripOf({ on: STRING, out: OUT_OF_SHAFT, fingers: TO_POINT, hold: propAct.within(25) }), drawn: { ...keptFrom(at("draws/contact")), ...propAct.within(25) }, lead: 1 }], meets: 0.2,
    anchors: [{ type: "placed", end: PADS, target: shifted(onPart("a", anchor), { y: 0.03 }) }], pulls: 0.9, raises: [raised(0.8)],
    aims: [{ frame: GRIP, axis: AXES.down, toward: MARK, within: 2, arrives: 1.05 }], lasts, holds, stance: UNSTATED,
  });
}

/** The grip of the bow is out at the arm. How high it is on the line follows from the string and from the mark. */
function raised(arrives: number): AutoMovieMotionReach.IThrough.IPlace {
  const about = bounded(0.06);
  const [upright, open] = [bounded(8), OPEN] as const;
  return propAct.comes(GRIP, bodyWish.aimed("a", LINE, TO_ARCHER, OUT), arrives, { x: about, z: about, turnX: open, turnY: upright, turnZ: open });
}

/** The head and the eyes are on the mark from early on. */
function watches(): readonly IAutoMovieStagingGroup[] {
  return attentionParts("a", MARK).map((look, index) => AutoMovieMotionReach.look({ ...look, id: `watches${index}`, location: here(), from: BEGIN, arrives: 0.6, lasts: null }));
}

/** The pads of the thumb and two fingers on the shaft just ahead of the nock. */
function onArrow(hold: IAutoMovieMotionJoin["hold"] = gripOf.FIRM): IAutoMovieMotionJoin {
  return gripOf({ on: onPart("arrow", "nock"), at: { x: 0, y: -0.04, z: 0 }, out: OUT_OF_SHAFT, fingers: TO_POINT, hold });
}

/** The fingers are at the face, and the string lies far enough behind the grip of the bow, level with it and on its line. */
function fullDraw(anchor: string, metres: number): readonly IAutoMovieStagingStatement[] {
  const when = "draws/drawn";
  return [
    bodySeen.apart(PADS, STRING, when, { most: 0.005 }), bodySeen.apart(PADS, anchor, when, { most: 0.06 }), bodySeen.past(GRIP, STRING, AXES.ahead, when, { least: metres }),
    bodySeen.past(GRIP, STRING, AXES.up, when, { least: -0.03, most: 0.03 }), bodySeen.past(GRIP, STRING, AXES.left, when, { least: -0.03, most: 0.03 }),
  ];
}

/** A horse bow and a war arrow. What holds them places them. */
function equipment(): readonly IPlacedModel[] {
  return [
    inHand.loose(partModel("bow", AutoMovieArchetypeBow.part({ kind: "horseBow", length: 53 * AutoMovieArchetypeUnits.INCH, drawTravel: 0.64 })), [{ of: "string", value: 0 }]),
    inHand.loose(partModel("arrow", AutoMovieArchetypeProjectile.part({ kind: "arrow", model: "westminster", length: 0.78, pinch: 0.04 }))),
  ];
}

/** The left side of the archer looks along +Z of the world, where the mark is. */
const ARCHER = [{ id: "a", facing: -90 }] as const;

/** The grip of the bow and the place on its string, and what holds the string. */
const GRIP = onPart("bow", "grip");
const STRING = onPart("bow", "nock");
const PADS = shifted(onPart("a", "rightPalm"), gripOf.PINCH);

/** Where the grip of the bow is at the full draw, and metres to the mark at the height of the jaw. */
const LINE: IAutoMovieVector3 = { x: 0.68, y: 1.55, z: 0.09 };
const FAR: number = 10;
const MARK = worldAt({ x: -LINE.z, y: LINE.y, z: FAR });

/** Along the line to the archer, and out before the archer, as the archer counts directions. */
const TO_ARCHER: IAutoMovieVector3 = AXES.right;
const OUT: IAutoMovieVector3 = AXES.ahead;

/** At the nock of the arrow and at that of the string: to the point, and to the palm that lies beside the shaft. */
const TO_POINT: IAutoMovieVector3 = AXES.down;
const OUT_OF_SHAFT: IAutoMovieVector3 = AXES.ahead;

/** Metres of the quiver from its bottom to its mouth. */
const TUBE: number = 0.5;

/**
 * Metres a second at which an arrow of 100.3 g left a Turkish horn war bow of 72.1 lb at 28 in.
 *
 * @reference [Karpowicz 2005](https://www.atarn.org/islamic/akarpowicz/turkish_bow_tests.htm): Turkish Bow Tests, arrow release speed from a 72.1 lb Turkish horn war bow.
 */
const SPEED: number = 40;

/** Seconds in which an even push over 0.64 m gives that speed. */
const HOME: number = (2 * 0.64) / SPEED;
