import { AutoMovieArchetypeCannon, AutoMovieArchetypeProjectile, AutoMovieArchetypeStageCartridgeProp, AutoMovieArchetypeStagePrimingWire, AutoMovieArchetypeStageSpongeRammer } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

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
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { ballGrip } from "./ballGrip";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { flies } from "./flies";
import { goesHome } from "./goesHome";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { jointKept } from "./jointKept";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { thingStays } from "./thingStays";
import { upright } from "./upright";
import { walkWay } from "./walkWay";

/**
 * The crew of a six-pounder: each duty by itself with its own tool, all of them at once, and the
 * drill in its order, whose last pull may wait for a word.
 *
 * The gun stands with its muzzle toward `+Z`. All posts, degrees and seconds are chosen. The gun
 * and its tools have the measures of the Ordnance Manual of 1862.
 *
 * The charge of powder is a bag that is fixed to the shot, as in the fixed rounds of a field gun. From
 * the pulled lanyard on, the shot flies off and the gun rolls back by stated ways, and the bag has
 * burnt inside the bore.
 */
export function cannonCases(): readonly IStagedCase[] {
  return [
    sponged("f-small"), sponged("m-tall"), rammed(), loaded(), pricked(), primed(), covered(), elevated("raise", 90), elevated("lower", -90), traversed(), pulled(), crew(), drill("cannon-drill", null), drill("cannon-drill-command", 19),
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
    does: () => [...stands(), ...hasStaff("a"), ...sponges({ person: "a", id: "sponges", from: BEGIN }), ...inAndOut("sponges", onPart("staff", "sponge"), DEPTH - 0.02, AXES.ahead)],
  });
}

/** The head of the rammer drives the shot down the bore and leaves it there. */
function rammed(): IStagedCase {
  const shot = onPart("shot", "body");
  return companyCase("cannon-ram", {
    // The shot lies in the bore just behind the mouth.
    seconds: 4.8, persons: [{ id: "a", ...POSTS.n1 }], things: () => [gun(), staff(), inHand.lying(roundShot(), { at: { x: 0, y: 1.0947 - SHOT, z: 0.8 } })],
    does: () => [
      ...stands(), ...hasStaff("a"), ...rams({ person: "a", id: "rams", from: BEGIN }), ...inAndOut("rams", onPart("staff", "rammer"), DEPTH - 0.02, AXES.ahead),
      seen.moved(shot, "rams/contact", "rams/home", { most: 0.2 - DEPTH }, AXES.ahead), seen.moved(shot, "rams/home", "rams/end", { most: 0.01 }),
    ],
  });
}

/** The shot comes into the mouth of the bore, and the hand goes away from it. */
function loaded(): IStagedCase {
  return companyCase("cannon-load", {
    seconds: 2.8, persons: [{ id: "a", ...POSTS.n2 }], things: () => [gun(), inHand.loose(roundShot()), charge()],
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
    does: () => [...stands(), ...hasWire("a"), ...pricks({ person: "a", id: "pricks", from: BEGIN }), ...inAndOut("pricks", onPart("wire", "face"), 0.065, AXES.up)],
  });
}

/**
 * Two fingers set the tube of a friction primer into the vent and leave its head on it, with the
 * wire for the hook of the lanyard across its top.
 */
function primed(): IStagedCase {
  const head = onPart("primer", "end");
  const { a, b } = gripOf({ on: head, at: { x: 0, y: -0.003, z: 0 } });
  return companyCase("cannon-prime-seat", {
    seconds: 2.8, persons: [{ id: "a", ...POSTS.n3 }], things: () => [gun(), primer(), friction()],
    does: () => [
      ...stands(), inHand.holds("friction", { a: onPart("friction"), b: shifted(head, undefined, turnedBy("z", 90)) }), inHand.holds("primer", { a: b, b: a }, at("seats/leaves")), closes("primer closes", "a", "right", "pinched", STAGE_START, at("seats/leaves")),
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
      seen.apart("rightPalm", handle, ["takes/contact", "takes/end"], { most: 0.05 }), seen.moved(MUZZLE, "takes/contact", "draws/arrival", { least: -0.055, most: -0.03 }, AXES.left),
    ],
  });
}

/** The toggle comes back by the whole wire of the primer, and no farther. The loaded gun fires. */
function pulled(): IStagedCase {
  const fire = at("pulls/value0");
  return companyCase("cannon-pull-lanyard", {
    seconds: 3, persons: [{ id: "a", ...POSTS.n4 }], things: () => [gun(), inHand.loose(roundShot()), charge()],
    does: () => [
      ...stands(null, "pulls", fire), inHand.holds("shot", { a: ROUND, b: shifted(MUZZLE, { y: -DEPTH - SHOT }, turnedBy("x", 180)) }, fire), inHand.holds("charge", { a: onPart("charge"), b: shifted(ROUND, { y: SHOT }) }, fire), ...breaks(fire), ...pulls({ person: "a", id: "pulls", from: BEGIN }), seen.moved(LANYARD, "pulls/contact", "pulls/value0", { least: -PULL - 0.001, most: 0.001 - PULL }, AXES.ahead),
    ],
  });
}

/** The shot flies off, the gun rolls back on its wheels, and the bag of the charge stays in the bore. */
function breaks(fire: ReturnType<typeof at>): IDoes {
  const rolled = (share: number): readonly [IAutoMovieStagingValue, ...IAutoMovieStagingValue[]] => {
    const spun: number = ((-share * RECOIL) / WHEEL) * (180 / Math.PI);
    return [{ of: "recoil", value: share * RECOIL }, { of: "leftSpin", value: spun }, { of: "rightSpin", value: spun }];
  };
  return [
    flies({ id: "shot flies", thing: onPart("shot", "body"), in: held(MUZZLE, fire), from: fire, places: [[0, SPEED * FLIES, 0, FLIES]] }),
    // Fast at first, and slower as the trail drags.
    AutoMovieMotionPosture.play({
      id: "gun rolls back", location: here(), from: fire, body: "gun", pace: { type: "keyed" }, keys: [{ when: 0, values: rolled(0) }, { when: 0.15, values: rolled(0.35) }, { when: 0.3, values: rolled(0.8) }, { when: 0.45, values: rolled(1) }],
    }),
    ...ROLLS.map((joint, index) => jointKept("gun", joint, rolled(1)[index]!.value as number, { from: at("gun rolls back/end") })),
    propAct.joins("charge burnt", fire, { a: onPart("charge"), b: shifted(MUZZLE, { y: -DEPTH - 2 * SHOT }, turnedBy("x", 180)) }, null),
    seen.moved(MUZZLE, "pulls/value0", "gun rolls back/end", { least: -RECOIL - 0.02, most: 0.02 - RECOIL }, AXES.ahead), seen.moved(onPart("shot", "body"), "pulls/value0", "gun rolls back/end", { least: 50 }, AXES.ahead),
  ];
}

/** Everybody is busy at once, while the shot waits beside the muzzle. */
function crew(): IStagedCase {
  return companyCase("cannon-crew", {
    seconds: 4.6, persons: CREW.map((id) => ({ id, ...POSTS[id] })), things: () => [gun(), staff(), wire(), inHand.loose(roundShot()), charge()],
    does: () => [
      ...stands("points", "pulls"), ...hasStaff("n1"), ...hasWire("n3"), ...hasShot("n2", null),
      ...sponges({ person: "n1", id: "sponges", from: BEGIN }), ...pricks({ person: "n3", id: "pricks", from: BEGIN }), ...points({ person: "gunner", id: "points", from: BEGIN }, 90), ...pulls({ person: "n4", id: "pulls", from: BEGIN }),
      propAct.keeps("shot waits", BEGIN, propAct.comes(onPart("shot", "body"), worldAt({ x: -0.32, y: 1.15, z: 1.05 }), 0.8, propAct.ANYHOW)),
      ...inAndOut("sponges", onPart("staff", "sponge"), DEPTH - 0.02, AXES.ahead), ...inAndOut("pricks", onPart("wire", "face"), 0.065, AXES.up),
    ],
  });
}

/**
 * Sponge, load, ram, prick, point, step clear of the wheels and fire: nobody begins before the one
 * ahead is done, and a finger is on the vent while the sponge is in the bore.
 *
 * @param word Seconds at which the chief of the piece gives the word for the last pull. `null`, it follows when all are clear.
 */
function drill(name: string, word: number | null): IStagedCase {
  const chief = { id: "chief", person: "m-tall", at: { x: 1.5, y: 0, z: -3 }, facing: 0 } as const;
  const [begins, fire] = [word === null ? at("n3 clears/end") : at("word"), at("pulls/value0")];
  return companyCase(name, {
    seconds: word === null ? 20.5 : word + 2.4, persons: [...CREW.map((id) => ({ id, ...POSTS[id], moves: id === "gunner" || id === "n3" })), ...(word === null ? [] : [chief])], things: () => [gun(), staff(), wire(), inHand.loose(roundShot()), charge()],
    does: () => [
      ...stands("points", "pulls", fire), ...hasStaff("n1"), ...hasWire("n3"), ...hasShot("n2", at("loads/leaves"), fire), ...(word === null ? [] : [{ ...after("word", STAGE_START, word), location: here() }]),
      ...covers({ person: "n3", id: "covers", from: BEGIN }, "left", at("sponges/end")), ...sponges({ person: "n1", id: "sponges", from: at(STAGE_START.id, 0.8) }),
      // The staff is out of the way while the shot is loaded.
      AutoMovieMotionReach.bring({ ...propAct.comes(onPart("staff", "sponge"), worldAt({ x: 0.3, y: 1.4, z: 1.15 }), 0.6), id: "staff waits", location: here(), from: at("sponges/end"), stays: at("loads/end"), stance: UNSTATED }),
      AutoMovieMotionReach.bring({ ...propAct.comes(onPart("staff", "sponge"), worldAt({ x: 0.45, y: 1.4, z: 1.4 }), 0.8), id: "staff is clear", location: here(), from: at("rams/end"), stays: null, stance: UNSTATED }),
      ...loads({ person: "n2", id: "loads", from: at("sponges/end") }, at("rams/begin")), ...rams({ person: "n1", id: "rams", from: at("loads/end") }, { b: facing(ROUND), hold: { turnY: { type: "open" } } }, fire), ...pricks({ person: "n3", id: "pricks", from: at("rams/end") }),
      ...points({ person: "gunner", id: "points", from: at("pricks/end") }, 90), ...pulls({ person: "n4", id: "pulls", from: begins }), ...breaks(fire),
      // Both go back from the breech first, and then out behind the wheel.
      standsUntil("gunner", at("gunner clears/begin")), standsUntil("n3", at("n3 clears/begin")), clears("gunner", at("gunner right goes home/end"), [{ z: -1.45 }]), clears("n3", at("gunner clears/land2"), [{ x: -0.65 }, { x: -0.65, z: -1.05 }]),
      seen.apart(onPart("n3", "leftIndexTip"), VENT, ["sponges/contact", "sponges/end"], { most: 0.004 }), seen.moved(onPart("shot", "body"), "rams/contact", "rams/home", { most: 0.2 - DEPTH }, AXES.ahead),
      ...inAndOut("pricks", onPart("wire", "face"), 0.065, AXES.up), seen.moved(LANYARD, "pulls/contact", "pulls/value0", { most: 0.001 - PULL }, AXES.ahead),
    ],
  });
}

/** Somebody goes backward along corners, metres to the left and ahead of their post, and looks at the gun all the time. */
function clears(person: string, from: IAutoMovieInstantReference, points: walkWay.IWay["points"]): IAutoMovieStagingGroup {
  return walkWay.walks({ id: `${person} clears`, from, person, by: "scene", seconds: 0.55, arms: null, steps: walkWay.along({ points, step: 0.5, faces: 0 }) });
}

/** The sponge end first, both hands over the staff. */
function sponges(duty: IDuty): IDoes {
  return strokes(duty, "sponge", null);
}

/** The staff is turned end for end about the right hand, and its other end drives the shot. */
function rams(duty: IDuty, round: { readonly b: IAutoMovieMotionJoin["b"]; readonly hold: NonNullable<IAutoMovieMotionJoin["hold"]> } = { b: onPart("shot", "body"), hold: propAct.ANYHOW }, holds: IAutoMovieInstantReference | null = null): IDoes {
  return strokes(duty, "rammer", {
    guide: { a: MUZZLE, b: round.b, hold: { ...round.hold, y: { type: "open" } } }, between: { a: { bodies: ["staff"] }, b: { bodies: ["shot"] } }, law: { type: "solid" }, holds,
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
    id, location: here(), from, grip: null, place: { a: shifted(MUZZLE, { y: -0.05 }), b: ROUND, clear: 0.12 + CHARGE.length, hold: { turnY: { type: "open" } } },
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
function covers({ person, id, from }: IDuty, side: AutoMovieBodySide, lasts: AutoMovieMotionWhen): IDoes {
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

/** The gun stands, and none of its joints moves but the screw and the lanyard, from the contact of the act that works each, and those that roll, from the shot on. */
function stands(turns: string | null = null, draws: string | null = null, fires: IAutoMovieInstantReference | null = null): IDoes {
  const works = (id: string | null): IAutoMovieInstantReference | null => (id === null ? null : at(`${id}/contact`));
  return [thingStays("gun"), ...JOINTS.map((joint) => jointKept("gun", joint, 0, { until: joint === "screw" ? works(turns) : joint === "lanyard" ? works(draws) : fires }))];
}

/** A hand comes to a thing and follows it for a time. */
function follows(id: string, from: IAutoMovieInstantReference, join: IAutoMovieMotionJoin, arrives: number, lasts: AutoMovieMotionWhen): IAutoMovieStagingGroup {
  return AutoMovieMotionContact.hold({ ...join, id, location: here(), from, arrives, lead: 1, lasts, stance: UNSTATED });
}

/** The digits of a hand of anybody take a shape for a time, with `null` to the end. */
function closes(id: string, person: string, side: AutoMovieBodySide, shape: keyof typeof FINGERS, from: IAutoMovieInstantReference, lasts: AutoMovieMotionWhen | null): IAutoMovieStagingGroup {
  return AutoMovieMotionPosture.show({ id, location: here(), from, bends: digitBends(person, side, shape), arrives: 0.4, lasts });
}

/** A hand of anybody goes back to where it hung. */
function goesBack(person: string, side: AutoMovieBodySide, from: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  return AutoMovieMotionReach.through({ id: `${person} ${side} goes home`, location: here(), from, targets: [goesHome({ person, side })] });
}

/** The right hand is over the middle of the staff, the thumb toward the rammer. */
function hasStaff(person: string): IDoes {
  return [inHand.holds("staff", barGrip.join("right", { person, on: SHAFT, radius: STAFF, turn: 180 })), closes("staff closes", person, "right", "gripped", STAGE_START, null)];
}
/** The shot with its charge, until a moment at which the charge burns. `null`, to the end. */
function hasShot(person: string, lasts: IAutoMovieInstantReference | null, burns: IAutoMovieInstantReference | null = null): IDoes {
  return [inHand.holds("charge", { a: onPart("charge"), b: shifted(ROUND, { y: SHOT }) }, burns), inHand.holds("shot", ballGrip.join("right", { person, on: onPart("shot", "body"), radius: SHOT }), lasts), closes("shot closes", person, "right", "rounded", STAGE_START, lasts)];
}

/** The ring is between the pads, and the wire runs on beyond the fingers. */
function hasWire(person: string): IDoes {
  const { a, b } = gripOf({ person, on: onPart("wire", "grip"), fingers: { x: 1, y: 0, z: 0 } });
  return [inHand.holds("wire", { a: b, b: a }), closes("wire closes", person, "right", "pinched", STAGE_START, null)];
}

function gun(): IPlacedModel {
  return inHand.lying(AutoMovieArchetypeCannon.create({ location: here(), id: "gun", kind: "fieldGun", recoil: RECOIL, wheelDiameter: 2 * WHEEL }, 1), { at: { x: 0, y: 0, z: 0 } });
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
function friction(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageCartridgeProp.create({ location: here(), id: "friction", sizes: "specimen", length: PULL, diameter: 0.0012, mass: 0.0005 }, 1));
}
function charge(): IPlacedModel {
  return inHand.loose(AutoMovieArchetypeStageCartridgeProp.create({ location: here(), id: "charge", sizes: "specimen", ...CHARGE }, 1));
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
const SHAFT = onPart("staff", "grip");

/** The joints of the gun that nothing else moves. The breech follows the screw. */
const ROLLS = ["recoil", "leftSpin", "rightSpin"] as const;
const JOINTS = [...ROLLS, "screw", "lanyard"] as const;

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

/** The bag of powder behind the shot, 1.25 lb, with a chosen length, and the middle of the shot with `+Y` toward the bag. */
const CHARGE = { length: 0.15, diameter: 3.4 * 0.0254, mass: 1.25 * 0.45359237 } as const;
const ROUND = shifted(onPart("shot", "body"), undefined, turnedBy("x", 90));

/** Metres by which the gun rolls back, chosen, and of the radius of a wheel 57 in high. */
const RECOIL: number = 1.6;
const WHEEL: number = (57 * 0.0254) / 2;

/** Metres a second of the shot, chosen near those of its time, and the seconds for which its way is stated. */
const SPEED: number = 440;
const FLIES: number = 0.25;
