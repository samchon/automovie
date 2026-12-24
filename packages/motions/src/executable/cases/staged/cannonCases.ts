import { AutoMovieArchetypeCannon, AutoMovieArchetypeProjectile, AutoMovieArchetypeStageCartridgeProp, AutoMovieArchetypeStagePrimingWire, AutoMovieArchetypeStageSpongeRammer } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionWhen } from "../../../primitives/act/AutoMovieMotionWhen";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import type { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { ballGrip } from "./ballGrip";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { propAct } from "./propAct";
import { thingStays } from "./thingStays";
import { upright } from "./upright";

/**
 * The crew of a six-pounder: each duty by itself with its own tool, all of them at once, and the
 * drill in its order, whose last pull may wait for a word.
 *
 * The gun stands with its muzzle toward `+Z`. All posts, degrees and seconds are chosen. The gun
 * and its tools have the measures of the Ordnance Manual of 1862.
 *
 * The drill ends with the pulled lanyard: the gun does not fire, and no charge of powder is loaded.
 */
export function cannonCases(): readonly IStagedCase[] {
  return [
    sponged("f-small"), sponged("m-tall"), rammed(), loaded(), pricked(), primed(), covered(), elevated("raise", 90), elevated("lower", -90), traversed(), pulled(), crew(), drill("cannon-drill", null), drill("cannon-drill-command", 14),
  ];
}

/** Who does a duty, the id of the act, and when it begins. */
interface IDuty {
  readonly person: string;
  readonly id: string;
  readonly from: IAutoMovieInstantReference;
}
type IDoes = readonly IAutoMovieStagingStatement[];

/** The sponge goes down the bore and comes out again. */
function sponged(person: "f-small" | "m-tall"): IStagedCase {
  return companyCase(`cannon-sponge-${person}`, {
    seconds: 4.6, persons: [{ id: "a", person, ...POSTS.n1 }], things: () => [gun(), staff()],
    does: () => [...stands(), ...hasStaff("a"), ...sponges({ person: "a", id: "sponges", from: BEGIN }), ...inAndOut("sponges", onPart("staff", "sponge"), DEPTH - 0.02, seen.AHEAD)],
  });
}

/** The head of the rammer drives the shot down the bore and leaves it there. */
function rammed(): IStagedCase {
  const shot = onPart("shot", "body");
  return companyCase("cannon-ram", {
    // The shot lies in the bore just behind the mouth.
    seconds: 4.8, persons: [{ id: "a", ...POSTS.n1 }], things: () => [gun(), staff(), inHand.lying(roundShot(), { at: { x: 0, y: 1.0947 - SHOT, z: 0.8 } })],
    does: () => [
      ...stands(), ...hasStaff("a"), ...rams({ person: "a", id: "rams", from: BEGIN }), ...inAndOut("rams", onPart("staff", "rammer"), DEPTH - 0.02, seen.AHEAD),
      seen.moved(shot, "rams/contact", "rams/home", { most: 0.2 - DEPTH }, seen.AHEAD), seen.moved(shot, "rams/home", "rams/end", { most: 0.01 }),
    ],
  });
}

/** The shot comes into the mouth of the bore, and the hand goes away from it. */
function loaded(): IStagedCase {
  return companyCase("cannon-load", {
    seconds: 2.8, persons: [{ id: "a", ...POSTS.n2 }], things: () => [gun(), inHand.loose(roundShot())],
    does: () => [
      ...stands(), ...hasShot("a", at("loads/leaves")), ...loads({ person: "a", id: "loads", from: BEGIN }, null),
      seen.apart(onPart("shot", "body"), MUZZLE, "loads/end", { most: 0.06 }), seen.apart("rightPalm", MUZZLE, "loads/end", { least: 0.15 }),
    ],
  });
}

/** The wire goes down the vent as far as the bore and comes out again. */
function pricked(): IStagedCase {
  return companyCase("cannon-prime-prick", {
    seconds: 3.2, persons: [{ id: "a", ...POSTS.n3 }], things: () => [gun(), wire()],
    does: () => [...stands(), ...hasWire("a"), ...pricks({ person: "a", id: "pricks", from: BEGIN }), ...inAndOut("pricks", onPart("wire", "face"), 0.065, seen.UP)],
  });
}

/**
 * Two fingers set the tube of a friction primer into the vent and leave its head on it.
 *
 * The primer is a plain tube. Its wire and the hook of the lanyard are not shown.
 */
function primed(): IStagedCase {
  const head = onPart("primer", "end");
  const { a, b } = gripOf({ on: head, at: { x: 0, y: -0.003, z: 0 } });
  return companyCase("cannon-prime-seat", {
    seconds: 2.8, persons: [{ id: "a", ...POSTS.n3 }], things: () => [gun(), primer()],
    does: () => [
      ...stands(), inHand.holds("primer", { a: b, b: a }, at("seats/leaves")), closes("primer closes", "a", "right", "pinched", STAGE_START, at("seats/leaves")),
      propAct.puts({ id: "seats", from: BEGIN, thing: "primer", on: shifted(VENT, { y: HEAD - TUBE.length }), hold: { turnY: { type: "open" } }, arrives: 1.2, clear: TUBE.length }),
      seen.apart(head, VENT, "seats/end", { most: HEAD + 0.002 }), seen.apart("rightPalm", VENT, "seats/end", { least: 0.15 }),
    ],
  });
}

/** A finger closes the vent for three seconds. */
function covered(): IStagedCase {
  return companyCase("cannon-prime-cover", {
    seconds: 4.8, persons: [{ id: "a", ...POSTS.n3 }], things: () => [gun()],
    does: () => [...stands(), ...covers({ person: "a", id: "covers", from: BEGIN }, "right", 3), seen.apart("rightIndexTip", VENT, ["covers/contact0", "covers/leave0"], { most: 0.004 })],
  });
}

/** A quarter turn of the screw moves its head by a fortieth of an inch, and the muzzle by 0.88 mm the other way. */
function elevated(name: "raise" | "lower", degrees: number): IStagedCase {
  const way = Math.sign(degrees);
  return companyCase(`cannon-point-${name}`, {
    seconds: 2.4, persons: [{ id: "a", ...POSTS.gunner }], things: () => [gun()],
    does: () => [...stands("points"), ...points({ person: "a", id: "points", from: BEGIN }, degrees), seen.moved(MUZZLE, "points/contact", "points/value0", { least: 0.0008, most: 0.001 }, { x: 0, y: way, z: 0 })],
  });
}

/** The trail is drawn aside by its handspike, and the gun turns about the place between its wheels. */
function traversed(): IStagedCase {
  const handle = onPart("gun", "handspike");
  const root = onPart("gun");
  return companyCase("cannon-point-traverse", {
    seconds: 4, persons: [{ id: "a", ...POSTS.trail }], things: () => [gun()],
    does: () => [
      ...JOINTS.map((joint) => jointKept("gun", joint, 0)),
      AutoMovieMotionContact.hold({ id: "gun turns", location: here(), from: STAGE_START, a: held(root, STAGE_START), b: root, hold: { turnY: { type: "open" } }, lasts: null, stance: UNSTATED }),
      follows("takes", BEGIN, barGrip.join("right", { on: handle, radius: 0.022, turn: 180 }), 1, 1.5), closes("right closes", "a", "right", "gripped", BEGIN, at("takes/end")), goesBack("a", "right", at("takes/end")),
      AutoMovieMotionReach.bring({
        id: "draws", location: here(), from: at("takes/contact"), end: handle, target: shifted(held(handle, STAGE_START), { z: 0.12 }), hold: { x: { type: "open" }, y: { type: "open" } }, arrives: 1.2, stays: null, stance: UNSTATED,
      }),
      seen.apart("rightPalm", handle, ["takes/contact", "takes/end"], { most: 0.05 }), seen.moved(MUZZLE, "takes/contact", "draws/arrival", { least: -0.055, most: -0.03 }, seen.LEFT),
    ],
  });
}

/** The toggle comes back by the whole wire of the primer, and no farther. */
function pulled(): IStagedCase {
  return companyCase("cannon-pull-lanyard", {
    seconds: 2.4, persons: [{ id: "a", ...POSTS.n4 }], things: () => [gun()],
    does: () => [...stands(null, "pulls"), ...pulls({ person: "a", id: "pulls", from: BEGIN }), seen.moved(LANYARD, "pulls/contact", "pulls/value0", { least: -PULL - 0.001, most: 0.001 - PULL }, seen.AHEAD)],
  });
}

/** Everybody is busy at once, while the shot waits beside the muzzle. */
function crew(): IStagedCase {
  return companyCase("cannon-crew", {
    seconds: 4.6, persons: CREW.map((id) => ({ id, ...POSTS[id] })), things: () => [gun(), staff(), wire(), inHand.loose(roundShot())],
    does: () => [
      ...stands("points", "pulls"), ...hasStaff("n1"), ...hasWire("n3"), ...hasShot("n2", null),
      ...sponges({ person: "n1", id: "sponges", from: BEGIN }), ...pricks({ person: "n3", id: "pricks", from: BEGIN }), ...points({ person: "gunner", id: "points", from: BEGIN }, 90), ...pulls({ person: "n4", id: "pulls", from: BEGIN }),
      propAct.keeps("shot waits", BEGIN, propAct.comes(onPart("shot", "body"), worldAt({ x: -0.32, y: 1.15, z: 1.05 }), 0.8, propAct.ANYHOW)),
      ...inAndOut("sponges", onPart("staff", "sponge"), DEPTH - 0.02, seen.AHEAD), ...inAndOut("pricks", onPart("wire", "face"), 0.065, seen.UP),
    ],
  });
}

/**
 * Sponge, load, ram, prick, point and fire: nobody begins before the one ahead is done, and a finger
 * is on the vent while the sponge is in the bore.
 *
 * @param word Seconds at which the chief of the piece gives the word for the last pull. `null`, it follows the pointing.
 */
function drill(name: string, word: number | null): IStagedCase {
  const chief = { id: "chief", person: "m-tall", at: { x: 1.5, y: 0, z: -3 }, facing: 0 } as const;
  const fire = word === null ? at("points/end") : at("word");
  return companyCase(name, {
    seconds: word === null ? 14.5 : word + 1.6, persons: [...CREW.map((id) => ({ id, ...POSTS[id] })), ...(word === null ? [] : [chief])], things: () => [gun(), staff(), wire(), inHand.loose(roundShot())],
    does: () => [
      ...stands("points", "pulls"), ...hasStaff("n1"), ...hasWire("n3"), ...hasShot("n2", at("loads/leaves")), ...(word === null ? [] : [{ ...after("word", STAGE_START, word), location: here() }]),
      ...covers({ person: "n3", id: "covers", from: BEGIN }, "left", at("sponges/end")), ...sponges({ person: "n1", id: "sponges", from: at(STAGE_START.id, 0.8) }),
      // The staff is out of the way while the shot is loaded.
      AutoMovieMotionReach.bring({ ...propAct.comes(onPart("staff", "sponge"), worldAt({ x: 0.3, y: 1.4, z: 1.15 }), 0.6), id: "staff waits", location: here(), from: at("sponges/end"), stays: at("loads/end"), stance: UNSTATED }),
      ...loads({ person: "n2", id: "loads", from: at("sponges/end") }, at("rams/begin")), ...rams({ person: "n1", id: "rams", from: at("loads/end") }), ...pricks({ person: "n3", id: "pricks", from: at("rams/end") }),
      ...points({ person: "gunner", id: "points", from: at("pricks/end") }, 90), ...pulls({ person: "n4", id: "pulls", from: fire }),
      seen.apart(onPart("n3", "leftIndexTip"), VENT, ["sponges/contact", "sponges/end"], { most: 0.004 }), seen.moved(onPart("shot", "body"), "rams/contact", "rams/home", { most: 0.2 - DEPTH }, seen.AHEAD),
      ...inAndOut("pricks", onPart("wire", "face"), 0.065, seen.UP), seen.moved(LANYARD, "pulls/contact", "pulls/value0", { most: 0.001 - PULL }, seen.AHEAD),
    ],
  });
}

/** The sponge end first, both hands over the staff. */
function sponges(duty: IDuty): IDoes {
  return strokes(duty, "sponge", null);
}

/** The staff is turned end for end about the right hand, and its other end drives the shot. */
function rams(duty: IDuty): IDoes {
  return strokes(duty, "rammer", {
    guide: { a: MUZZLE, b: onPart("shot", "body"), hold: { ...propAct.ANYHOW, y: { type: "open" } } }, between: { a: { bodies: ["staff"] }, b: { bodies: ["shot"] } }, law: { type: "solid" }, holds: null,
  });
}

/** One end of the staff goes to the mouth, down the bore and out again, the left hand behind the right one. */
function strokes({ person, id, from }: IDuty, end: "sponge" | "rammer", pushes: AutoMovieMotionHandling.IRam["pushes"]): IDoes {
  const tip = onPart("staff", end);
  const behind = end === "sponge" ? { x: -APART, turn: 180 } : { x: APART, turn: 0 };
  return [
    AutoMovieMotionHandling.ram({
      id, location: here(), from, guide: { a: MUZZLE, b: facing(tip), hold: ALONG }, arrives: end === "sponge" ? 0.9 : 1.3,
      home: propAct.comes(tip, shifted(MUZZLE, { y: -DEPTH }), 0.8), dwell: 0.3, out: propAct.comes(tip, shifted(MUZZLE, { y: 0.12 }), 0.8), pushes, stance: UNSTATED,
    }),
    follows(`${id} left`, from, barGrip.join("left", { person, on: SHAFT, radius: STAFF, ...behind }), 0.8, at(`${id}/end`)), closes(`${id} left closes`, person, "left", "gripped", from, at(`${id}/end`)),
  ];
}

/** The shot is put just into the mouth, where it stays until a moment. `null`, to the end. */
function loads({ person, id, from }: IDuty, stays: IAutoMovieInstantReference | null): IDoes {
  return [AutoMovieMotionHandling.putDown({
    id, location: here(), from, grip: null, place: { a: shifted(MUZZLE, { y: -0.05 }), b: onPart("shot", "body"), clear: 0.12, hold: propAct.ANYHOW },
    arrives: 0.9, releases: 0.2, opens: null, returns: goesHome({ person }), stays, stance: UNSTATED,
  })];
}

/** The wire goes down the vent through the wall over the bore. */
function pricks({ id, from }: IDuty): IDoes {
  const tip = onPart("wire", "face");
  return [AutoMovieMotionHandling.ram({
    id, location: here(), from, guide: { a: VENT, b: facing(tip), hold: ALONG }, arrives: 0.7,
    home: propAct.comes(tip, shifted(VENT, { y: -0.07 }), 0.45), dwell: 0.1, out: propAct.comes(tip, shifted(VENT, { y: 0.06 }), 0.45), pushes: null, stance: UNSTATED,
  })];
}

/** The tip of an index finger lies on the vent. */
function covers({ person, id, from }: IDuty, side: AutoMovieHumanSide, lasts: AutoMovieMotionWhen): IDoes {
  return [
    AutoMovieMotionContact.press({ id, location: here(), from, end: onPart(person, `${side}IndexTip`), sites: [{ on: VENT, when: 0.6, lasts }], hold: propAct.nearly(50), force: null, clear: 0.03 }),
    goesBack(person, side, at(`${id}/end`)),
  ];
}

/** The screw under the breech is turned. */
function points({ person, id, from }: IDuty, degrees: number): IDoes {
  return worked(person, id, from, "screw", barGrip.join("right", { person, on: upright(onPart("gun", "screw#contact")), radius: 0.0254 }), degrees);
}

/** The toggle at the end of the lanyard is drawn back. */
function pulls({ person, id, from }: IDuty): IDoes {
  // The toggle lies across the line, and the hand comes over it.
  return worked(person, id, from, "lanyard", barGrip.join("right", { person, on: shifted(LANYARD, undefined, turnedBy("y", 90)), radius: 0.0095, turn: 180 }), PULL);
}

/** The right hand takes a part of the gun, moves its joint, lets it go and hangs again. */
function worked(person: string, id: string, from: IAutoMovieInstantReference, joint: string, join: IAutoMovieMotionJoin, value: number): IDoes {
  return [
    propAct.drives({ id, from, join, joint: ["gun", joint], arrives: 0.6, values: [[value, 0.5]], lasts: 0.1 }), closes(`${id} closes`, person, "right", "gripped", from, at(`${id}/end`)), goesBack(person, "right", at(`${id}/end`)),
    jointKept("gun", joint, value, { from: at(`${id}/value0`) }),
  ];
}

/** The tool goes in by some metres from the mouth on, and comes out again by as many. */
function inAndOut(id: string, tip: ReturnType<typeof onPart>, metres: number, out: Parameters<typeof seen.moved>[4]): IDoes {
  return [seen.moved(tip, `${id}/contact`, `${id}/home`, { most: -metres }, out), seen.moved(tip, `${id}/home`, `${id}/end`, { least: metres }, out)];
}

/** The gun stands, and none of its joints moves but the screw and the lanyard, from the contact of the act that works each. */
function stands(turns: string | null = null, draws: string | null = null): IDoes {
  const until = (joint: string): string | null => (joint === "screw" ? turns : joint === "lanyard" ? draws : null);
  return [thingStays("gun"), ...JOINTS.map((joint) => jointKept("gun", joint, 0, { until: until(joint) === null ? null : at(`${until(joint)!}/contact`) }))];
}

/** A hand comes to a thing and follows it for a time. */
function follows(id: string, from: IAutoMovieInstantReference, join: IAutoMovieMotionJoin, arrives: number, lasts: AutoMovieMotionWhen): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.hold({ ...join, id, location: here(), from, arrives, lead: 1, lasts, stance: UNSTATED });
}

/** The digits of a hand of anybody take a shape for a time, with `null` to the end. */
function closes(id: string, person: string, side: AutoMovieHumanSide, shape: keyof typeof FINGERS, from: IAutoMovieInstantReference, lasts: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
  return AutoMovieMotionPosture.show({ id, location: here(), from, bends: digitBends(person, side, shape), arrives: 0.4, lasts });
}

/** A hand of anybody goes back to where it hung. */
function goesBack(person: string, side: AutoMovieHumanSide, from: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.through({ id: `${person} ${side} goes home`, location: here(), from, targets: [goesHome({ person, side })] });
}

/** The right hand is over the middle of the staff, the thumb toward the rammer. */
function hasStaff(person: string): IDoes {
  return [inHand.holds("staff", barGrip.join("right", { person, on: SHAFT, radius: STAFF, turn: 180 })), closes("staff closes", person, "right", "gripped", STAGE_START, null)];
}
function hasShot(person: string, lasts: IAutoMovieInstantReference | null): IDoes {
  return [inHand.holds("shot", ballGrip.join("right", { person, on: onPart("shot", "body"), radius: SHOT }), lasts), closes("shot closes", person, "right", "rounded", STAGE_START, lasts)];
}

/** The ring is between the pads, and the wire runs on beyond the fingers. */
function hasWire(person: string): IDoes {
  const { a, b } = gripOf({ person, on: onPart("wire", "grip"), fingers: { x: 1, y: 0, z: 0 } });
  return [inHand.holds("wire", { a: b, b: a }), closes("wire closes", person, "right", "pinched", STAGE_START, null)];
}

function gun(): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeCannon.create({ location: here(), id: "gun", kind: "fieldGun", recoil: 1.6 }, 1), { at: { x: 0, y: 0, z: 0 } });
}
function staff(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageSpongeRammer.create({ location: here(), id: "staff" }, 1));
}
function wire(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStagePrimingWire.create({ location: here(), id: "wire", mass: 0.025 }, 1));
}
function primer(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageCartridgeProp.create({ location: here(), id: "primer", sizes: "specimen", ...TUBE }, 1));
}
function roundShot(): ReturnType<typeof AutoMovieArchetypeProjectile.create> {
  return AutoMovieArchetypeProjectile.create({ location: here(), id: "shot", kind: "roundShot", model: "sixPounder" }, 1);
}

const BEGIN = at(STAGE_START.id, 0.3);

/** Where each of the crew stands, and the degrees to the left of the muzzle to which they look. */
const POSTS = {
  // Beside the staff, the right shoulder toward the gun.
  n1: { at: { x: 0.45, y: 0, z: 1.85 }, facing: -90 },
  n2: { at: { x: -0.45, y: 0, z: 0.95 }, facing: 90 },
  n3: { at: { x: 0.45, y: 0, z: -0.4 }, facing: -90 },
  gunner: { at: { x: 0.45, y: 0, z: -1 }, facing: -45 },
  trail: { at: { x: 0.35, y: 0, z: -2.7 }, facing: -90 },
  n4: { at: { x: 0.2, y: 0, z: -4.75 }, facing: 0 },
} as const;
const CREW = ["n1", "n2", "n3", "gunner", "n4"] as const;

const MUZZLE = onPart("gun", "muzzle");
const VENT = onPart("gun", "vent");
const LANYARD = onPart("gun", "lanyard#contact");
const SHAFT = onPart("staff", "shaft");

/** The joints of the gun that nothing else moves. The breech follows the screw. */
const JOINTS = ["recoil", "screw", "leftSpin", "rightSpin", "lanyard"] as const;

/** A tool in a bore or in the vent goes along it and may turn about it. */
const ALONG = { y: { type: "open" }, turnY: { type: "open" } } as const;

/** The primer: its long tube of 1.75 in, a width and a mass that are chosen, and metres of it that stay above the vent. */
const TUBE = { length: 1.75 * 0.0254, diameter: 0.0048, mass: 0.004 } as const;
const HEAD: number = 0.006;

/** Metres of the staff in the bore, between both hands, and from its middle line to its surface. */
const DEPTH: number = 0.6;
const APART: number = 0.4;
const STAFF: number = 0.75 * 0.0254;

/** Metres of the radius of the shot, 3.58 in across, and of the wire that the lanyard draws out of the primer, 3.4 in. */
const SHOT: number = (3.58 * 0.0254) / 2;
const PULL: number = 3.4 * 0.0254;
