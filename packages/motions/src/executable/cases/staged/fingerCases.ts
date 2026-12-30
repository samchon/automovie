import { AutoMovieArchetypeBanknote, AutoMovieArchetypeBook, AutoMovieArchetypePen, AutoMovieArchetypePhone, AutoMovieArchetypePlayingCard } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieStagingGroup, IAutoMovieStagingRotation, IAutoMovieVector3 } from "@automovie/interface";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { OPEN } from "../../../internal/statement/OPEN";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionFingerActs";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { stick } from "./stick";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";

/**
 * Pages, cards and notes that the fingertips turn and lay down, a pen, a stick and a phone that
 * move within the hand, and thumbs that type on a phone.
 *
 * All places, degrees and seconds are chosen. A page turns on its hinge. A card and a
 * note are held at the middle and reach less far from there than they would need to hang down, so they are stiff. A pen that
 * the digits roll is led through its turn.
 */
export function fingerCases(): readonly IStagedCase[] {
  return [turnsPage("right"), turnsPage("left"), lays("finger-deal-card", true), lays("finger-count-money", false), ...regrasps(), passes(), ...types()];
}

/** The leaf of a closed book is pinched at its edge and turned over the spine. */
function turnsPage(side: AutoMovieBodySide): IStagedCase {
  const place: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.38 };
  return companyCase(`finger-turn-page-${side}`, {
    seconds: 3, tables: [tableAt(place)],
    things: () => [placeModel({ declaration: partModel("book", AutoMovieArchetypeBook.part()), at: place, fixed: true })],
    does: () => [AutoMovieMotionFingerActs.turnPage({
      id: "turns", location: here(), from: BEGIN, arrives: 0.6, turns: 0.8, pace: { type: "eased" }, stance: UNSTATED,
      // The edge runs along the +X of its site, which points ahead. The hand need not turn over with the leaf.
      grip: { ...gripOf({ side, on: onPart("book", "page-edge"), out: AXES.up, fingers: AXES.left }), hold: { turnZ: OPEN } },
      hinge: { body: "book", of: "page" }, lies: 0, angle: 150, returns: goesHome({ side }),
    })],
  });
}

/** A card, or else two notes, taken from where they lie and laid down one after the other, the second on the first. */
function lays(name: string, card: boolean): IStagedCase {
  const pieces: readonly string[] = card ? ["first"] : ["first", "second"];
  const lies = (index: number): IAutoMovieVector3 => ({ x: 0.05 - 0.2 * index, y: 0.95, z: 0.32 });
  const model = (id: string, index: number): IPlacedModel => placeModel({
    at: lies(index),
    declaration: card ? partModel(id, AutoMovieArchetypePlayingCard.part({ thickness: 0.0003, kg: 0.0018 })) : partModel(id, AutoMovieArchetypeBanknote.part()),
  });
  const takes = (id: string, index: number): IAutoMovieStagingGroup => AutoMovieMotionHandling.pickUp({
    id: `takes ${id}`, location: here(), from: index === 0 ? BEGIN : at(`${card ? "deals" : "counts"} ${pieces[index - 1]}/end`),
    support: { a: worldAt(lies(index)), b: facing(onPart(id)), clear: 0.03 }, grip: gripOf({ on: onPart(id, "top"), out: AXES.up, fingers: AXES.ahead }), arrives: 0.5, loads: 0.12,
    closes: graspOf({ on: id, digits: ["Thumb", "Index", "Middle"], open: "pinched" }), holds: at(`${card ? "deals" : "counts"} ${id}/${card ? "leaves" : "counted0"}`), carry: null, stays: null, stance: UNSTATED,
  });
  const puts = (id: string, index: number) => ({
    grip: null, place: { a: index === 0 ? worldAt({ x: -0.15, y: 0.95, z: 0.45 }) : onPart(pieces[index - 1]!, "top"), b: facing(onPart(id, "rest")), clear: 0.02 },
    arrives: 0.6, releases: 0.12, opens: null, returns: goesHome({ arrives: 0.4 }), stays: null, stance: UNSTATED,
  });
  return companyCase(name, {
    seconds: 0.6 + 1.8 * pieces.length, tables: [tableAt({ x: -0.05, y: 0.95, z: 0.4 })], things: () => pieces.map(model),
    does: () => pieces.flatMap((id, index) => [
      takes(id, index),
      card ? AutoMovieMotionHandling.putDown({ id: `deals ${id}`, location: here(), from: at(`takes ${id}/lifts`), ...puts(id, index) })
        : AutoMovieMotionFingerActs.countMoney({ id: `counts ${id}`, location: here(), from: at(`takes ${id}/lifts`), pieces: [puts(id, index)] }),
    ]),
  });
}

/** What the right hand holds before the chest moves in it: about its length, along it, about itself, and into the palm. */
function regrasps(): readonly IStagedCase[] {
  const moves = (name: string, thing: () => IPlacedModel, grip: IAutoMovieMotionJoin, arrives: number, { by = ORIGIN, turned = LEVEL, hold }: {
    readonly by?: IAutoMovieVector3; readonly turned?: IAutoMovieStagingRotation; readonly hold: IAutoMovieDirections;
  }): IStagedCase => {
    const { a, b } = grip;
    return companyCase(name, {
      seconds: 0.3 + 0.6 + arrives + 0.3, things: () => [inHand.placed(thing())],
      does: () => [
        inHand.holds("thing", { a: b, b: a }, at("moves/begin")), raises("right"),
        AutoMovieMotionFingerActs.regrasp({
          id: "moves", location: here(), from: at("raises/brought"), arrives, stance: UNSTATED,
          move: {
            type: "slides", grip: { a, b, lead: 1 }, hold,
            way: {
              pace: { type: "keyed" }, points: [{ place: ORIGIN, at: at("moves/begin") }, { place: by, at: at("moves/regrasped") }],
              attitude: { type: "keyed", keys: [{ at: at("moves/begin"), rotation: LEVEL }, { at: at("moves/regrasped"), rotation: turned }] },
            },
          },
        }),
        // The digits keep the thing where it came to.
        AutoMovieMotionContact.hold({
          id: "keeps", location: here(), from: at("moves/regrasped"), lasts: null, a: shifted(a, by, turned), b, lead: 1, stance: UNSTATED,
        }),
      ],
    });
  };
  const pen = (): IPlacedModel => placeModel({ declaration: partModel("thing", AutoMovieArchetypePen.part({ length: 0.147, thickness: 0.009, kg: 0.007 })), at: ORIGIN });
  const pinched: IAutoMovieMotionJoin = gripOf({ on: onPart("thing"), at: { x: 0, y: 0, z: 0.115 }, out: AXES.up, fingers: AXES.ahead });
  return [
    moves("finger-regrasp-twist", pen, pinched, 0.6, { turned: turnedBy("y", 40), hold: { turnY: OPEN } }),
    moves("finger-regrasp-roll", pen, pinched, 0.8, { turned: turnedBy("z", 120), hold: { turnZ: OPEN } }),
    moves("finger-regrasp-stow", pen, pinched, 0.6, { by: { x: 0, y: -0.036, z: -0.05 }, hold: { y: OPEN, z: OPEN } }),
    // The case slides through the hand that lies on its back.
    moves("finger-regrasp-shift", phone, behind("thing", "right"), 0.6, { by: { x: 0, y: 0, z: 0.03 }, hold: { z: OPEN } }),
  ];
}

/** A short stick goes from the fingertips of the right hand to those of the left one. */
function passes(): IStagedCase {
  // Each hand comes from its own side. The right one holds the lower part.
  const by = (side: AutoMovieBodySide): IAutoMovieMotionJoin =>
    gripOf({ side, on: onPart("thing", "middle"), at: { x: 0, y: side === "right" ? -0.035 : 0.035, z: 0 }, out: AXES[side], fingers: AXES.ahead });
  const { a, b } = by("right");
  return companyCase("finger-regrasp-pass", {
    seconds: 3, boxes: [stick.loose(stick({ id: "thing", radius: 0.008, length: 0.12, mass: 0.02 }))],
    does: () => [
      inHand.holds("thing", { a: b, b: a }, at("passes/end")), raises("right"),
      AutoMovieMotionFingerActs.regrasp({
        id: "passes", location: here(), from: at("raises/brought"), arrives: 0.6, stance: UNSTATED,
        move: { type: "changes", from: null, to: by("left"), overlap: 0.2, holds: null, closes: { bends: digitBends("a", "left", "pinched"), arrives: 0.15 } },
      }),
      AutoMovieMotionHandling.bring({ id: "leaves", location: here(), from: at("passes/end"), brings: [goesHome()], stays: 0 }),
    ],
  });
}

type IKey = readonly [thumb: AutoMovieBodySide, right: number, down: number];

/** Keep the phone's key order while timing each thumb from its own last release. */
export function thumbVoices(keys: readonly IKey[]) {
  type Site = AutoMovieMotionHandling.IPlay.IVoice["sites"][number];
  const contacts: Partial<Record<AutoMovieBodySide, { sites: [Site, ...Site[]]; last: number }>> = {};
  const face = onPart("thing", "face");
  for (const [index, [thumb, x, z]] of keys.entries()) {
    const own = contacts[thumb];
    const site = {
      on: shifted(face, { x, z }),
      when: own === undefined ? APPROACH + index * BEAT : (index - own.last) * BEAT - DWELL,
      lasts: DWELL,
    };
    if (own === undefined) contacts[thumb] = { sites: [site], last: index };
    else {
      own.sites.push(site);
      own.last = index;
    }
  }
  const thumbs = SIDES.filter((side) => contacts[side] !== undefined);
  const [first, ...others] = thumbs.map((side): AutoMovieMotionHandling.IPlay.IVoice => ({
    id: `${side} thumb`, end: onPart("a", `${side}ThumbPad`), sites: contacts[side]!.sites, hold: tilted(60), force: null, clear: 0.012,
  }));
  return { thumbs, voices: [first!, ...others] as const };
}

/** A phone that the hands hold up while thumbs tap three keys, each named in metres to the right of the middle of the screen and down. */
function types(): readonly IStagedCase[] {
  const one: readonly IKey[] = [["right", 0.016, 0.016], ["right", 0.001, 0.021], ["right", 0.013, 0.031]];
  const both: readonly IKey[] = [["left", -0.016, 0.016], ["right", 0.016, 0.021], ["left", -0.013, 0.031]];
  const typed = (name: string, keys: readonly IKey[], raised: number): IStagedCase => {
    const holder: AutoMovieBodySide = "left";
    const { a, b } = behind("thing", holder);
    const { thumbs, voices } = thumbVoices(keys);
    return companyCase(name, {
      seconds: 3.2, things: () => [inHand.placed(phone())],
      does: () => [
        inHand.holds("thing", { a: b, b: a }),
        AutoMovieMotionHandling.bring({
          id: "raises", location: here(), from: BEGIN, stays: at("types/end"),
          brings: [{ end: onPart("thing", "face"), target: shifted(worldAt({ x: 0.04, y: raised, z: 0.36 }), undefined, turnedBy("y", 180)), arrives: 0.6, hold: tilted(90), stance: UNSTATED }],
        }),
        AutoMovieMotionFingerActs.text({
          id: "types", location: here(), from: at("raises/brought"), voices, places: [], stance: UNSTATED,
          returns: thumbs.filter((side) => side !== holder).map((side) => goesHome({ side })),
        }),
      ],
    });
  };
  return [typed("finger-text-reply", one, 1.12), typed("finger-text-screen-raised", one, 1.22), typed("finger-text-two-thumbs", both, 1.12)];
}

/** The hand comes before the chest with the palm across the body: the act `raises`. */
function raises(side: AutoMovieBodySide): IAutoMovieStagingGroup {
  return AutoMovieMotionHandling.bring({
    id: "raises", location: here(), from: BEGIN, stays: 0,
    brings: [{ end: onPart("a", `${side}Palm`), target: handAt(side, { ...limbs.reach(0.172, -0.086, 0.552), fingers: { x: -0.4, y: 0, z: 1 }, palm: { x: -1, y: 0, z: -0.4 } }), arrives: 0.6, hold: tilted(20), stance: UNSTATED }],
  });
}

/** An upright phone whose screen looks along its +Z. */
function phone(): IPlacedModel {
  return placeModel({ declaration: partModel("thing", AutoMovieArchetypePhone.part({ model: "iphone16" })), at: ORIGIN });
}

/** A palm on the lower part of the back of the phone, with the fingers across it and a little up. */
function behind(id: string, side: AutoMovieBodySide): IAutoMovieMotionJoin {
  // Who looks at the screen has the +X of the phone at the right hand.
  const across: number = 0.8 * outOf(side);
  return gripOf({ side, on: onPart(id), at: { x: 0, y: 0.045, z: -0.004 }, out: AXES.back, fingers: { x: across, y: 0.6, z: 0 }, before: { y: 0.004, z: 0.03 } });
}

/** Seconds to the first key, from key to key and on a key. */
const APPROACH: number = 0.28;
const BEAT: number = 0.3;
const DWELL: number = 0.09;
