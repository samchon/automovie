import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { IAutoMovieFrameReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionBend } from "../../../primitives/act/IAutoMovieMotionBend";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { AutoMovieMotionSocial } from "../../../templates/interaction/social/AutoMovieMotionSocial";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { companyCase } from "./companyCase";
import { gaitOf } from "./gaitOf";
import { goesAlong } from "./goesAlong";
import { goesHome } from "./goesHome";
import { pair } from "../../../internal/expression/pair";
import { limbs } from "./limbs";
import { pivotsTo } from "./pivotsTo";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { pulsed } from "./pulsed";
import { standsUntil } from "./standsUntil";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { touchCase } from "./touchCase";
import { withThings } from "./withThings";

/**
 * A person among others: squeezes, yields or pushes through a crowd, turns to a speaker, looks
 * twice, peeks round an edge and listens at a wall.
 *
 * All places, degrees and seconds are chosen.
 */
export function companyWayCases(): readonly IStagedCase[] {
  return [squeezed(), yields(), pushes(), attends(true), attends(false), taken(), peeks(), listens()];
}

const BEGIN = at(STAGE_START.id, 0.3);
const GAIT = { step: 0.3, seconds: 0.5, steps: 6 } as const;

/** The trunk turns by some degrees to the left over both of its joints. */
function twisted(degrees: number): readonly [IAutoMovieMotionBend, ...IAutoMovieMotionBend[]] {
  const bend = (of: string): IAutoMovieMotionBend => ({ coordinate: { body: "a", of, axis: "twist" }, value: degrees / 2, spread: 5 });
  return [bend("spine"), bend("chest")];
}

function nodded(from: number, count: number, seconds: number): IAutoMovieStagingStatement {
  return playRows("nods", from, pulsed({ "head.flexion": 0 }, [{ "head.flexion": 8 }], { count, seconds }));
}

function gone(least: number, along: IAutoMovieVector3, when: string): IAutoMovieStagingStatement {
  return promised("the way is done", here(), at(when), { type: "distance", from: held(onPart("a"), STAGE_START), to: onPart("a"), along }, { least });
}

/** Two who talk across the way, and somebody who goes between them with one shoulder ahead. */
function squeezed(): IStagedCase {
  const walk: number = gaitOf.lasts(GAIT);
  return companyCase("social-act-crowd", {
    seconds: 0.6 + walk + 0.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: -0.5, y: 0, z: 0.9 }, facing: 90 }, { id: "c", at: { x: 0.5, y: 0, z: 0.9 }, facing: -90 }],
    does: () => [
      standsUntil("a", at("passes/begin")),
      AutoMovieMotionSocial.crowdNavigate({
        id: "passes", location: here(), from: at(STAGE_START.id, 0.6), steps: gaitOf(GAIT), gaps: ["b", "c"].map((other) => ({ a: { bodies: ["a"] }, b: { bodies: [other] }, margin: 0.03 })),
        shows: [{ begins: 0.1, bends: twisted(-60), arrives: 0.7, lasts: walk - 1.6 }], parts: [],
      }),
      nodded(1.2, 2, 1), gone(1.4, AXES.ahead, "passes/end"),
    ],
  });
}

/** Somebody comes by on the left, and the person makes a step to the right with the near shoulder back. */
function yields(): IStagedCase {
  const [aside, by] = [{ step: 0.4, steps: 2, seconds: 0.45 }, { step: 0.4, steps: 5, seconds: 0.5 }] as const;
  return companyCase("social-act-crowd-yield", {
    seconds: 0.3 + goesAlong.lasts(by) + 0.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0.3, y: 0, z: 1.1 }, facing: 180, moves: true }],
    does: () => [
      ...["a", "b"].map((person) => standsUntil(person, BEGIN)), goesAlong({ ...aside, id: "yields", from: BEGIN, way: { x: -1 } }), goesAlong({ ...by, person: "b", id: "comes by", from: BEGIN }),
      AutoMovieMotionReach.apart({ id: "room", location: here(), from: BEGIN, a: { bodies: ["a"] }, b: { bodies: ["b"] }, margin: 0.05, lasts: null }),
      AutoMovieMotionPosture.show({ id: "narrow", location: here(), from: BEGIN, bends: twisted(30), arrives: 0.7, lasts: 0.8 }), nodded(1, 1, 0.6), gone(0.3, AXES.right, "yields/end"),
    ],
  });
}

/** The right palm lies on a back in the way and moves it aside, and the trunk leans into the walk. */
function pushes(): IStagedCase {
  const walk: number = gaitOf.lasts(GAIT);
  return companyCase("social-act-crowd-push", {
    seconds: 0.6 + walk + 0.4, persons: [{ id: "a", moves: true }, { id: "b", at: { x: -0.42, y: 0, z: 1 } }],
    does: () => [
      standsUntil("a", at("pushes/begin")),
      AutoMovieMotionSocial.crowdNavigate({
        id: "pushes", location: here(), from: at(STAGE_START.id, 0.6), steps: gaitOf(GAIT), gaps: [], shows: [],
        parts: [{ begins: 0.6, a: onPart("b", "leftBack"), b: onPart("a", "rightPalm"), hold: tilted(60), arrives: 0.6, lasts: 0.7 }],
      }),
      playRows("leans", 0.6, [[0, { "chest.flexion": 0 }], [0.5, { "chest.flexion": 8 }], [walk - 1, { "chest.flexion": 8 }], [0.5, { "chest.flexion": 0 }]]), gone(1.4, AXES.ahead, "pushes/end"),
    ],
  });
}

/** Eyes and head go to the speaker first, and then the hips on the balls of the feet or only the chest. */
function attends(pivots: boolean): IStagedCase {
  const [x, z] = pivots ? [1.2, 0.2] : [0.9, 0.9];
  const degrees: number = (Math.atan2(x, z) * 180) / Math.PI;
  const [head, ...eyes] = AutoMovieMotionAttention.parts("a", onPart("b", "face"));
  const chest = { frame: onPart("a", "chest"), axis: AXES.ahead, toward: onPart("b", "chest"), within: 12, begins: 0.25, arrives: 0.7 } as const;
  const wears: playRows.IShown = pivots ? FACES.listening : FACES.smile;
  return companyCase(`social-act-turn-to-speaker${pivots ? "" : "-feet-kept"}`, {
    seconds: 0.3 + 0.95 + 1 + 0.6, persons: [{ id: "a", moves: pivots }, { id: "b", at: { x, y: 0, z }, facing: degrees - 180 }],
    does: () => [
      ...(pivots ? [standsUntil("a", at("attends/begin", 0.25)), ...pivotsTo.stays("a", at("attends/faced"))] : []),
      AutoMovieMotionSocial.turnToSpeaker({
        id: "attends", location: here(), from: BEGIN, lasts: 1, looks: [{ ...head, begins: 0.1, arrives: 0.4 }, ...eyes.map((eye) => ({ ...eye, begins: 0, arrives: 0.2 })), ...(pivots ? [] : [chest])],
        pivot: pivots ? { ...pivotsTo.turned("a", degrees), begins: 0.25, arrives: 0.7, balanced: ["a"] } : null,
      }),
      // The lids shut for a moment as the eyes set out.
      playRows("blinks", 0.3, [[0, pair({ eyeBlink: 0 })], [0.1, pair({ eyeBlink: 1 })], [0.15, pair({ eyeBlink: 0 })]]), playRows("wears", 0.6, [[0, still(wears)], [0.6, wears], [1, wears], [0.5, still(wears)]]),
    ],
  });
}

/** A glance, a look down and away, and back with wide eyes. */
function taken(): IStagedCase {
  const [glance, away, snap, holds] = [0.5, 0.5, 0.18, 0.8];
  const looks = (on: IAutoMovieFrameReference) => AutoMovieMotionAttention.parts("a", on);
  const seen: number = 0.3 + glance + 0.15 + away + 0.25;
  return companyCase("social-act-double-take", {
    seconds: seen + snap + holds + 0.6, persons: [{ id: "a" }, { id: "b", at: { x: 0.5, y: 0, z: 1.6 }, facing: 180 }],
    does: () => [
      AutoMovieMotionSocial.doubleTake({
        id: "looks", location: here(), from: BEGIN,
        takes: [
          { looks: looks(onPart("b", "face")), arrives: glance, stays: 0.15, shows: null }, { looks: looks(onPart("b", "rightSole")), arrives: away, stays: 0.25, shows: null },
          { looks: looks(onPart("b", "face")), arrives: snap, stays: holds, shows: null },
        ],
      }),
      // The trunk recoils a little with it.
      playRows("wears", seen, [[0, still(SURPRISED)], [snap, SURPRISED], [holds, SURPRISED], [0.5, still(SURPRISED)]]),
    ],
  });
}

/** Half of the head comes out beside a partition while the hips stay behind it. */
function peeks(): IStagedCase {
  const head = onPart("a", "head");
  const edge: number = 0.25;
  const hidden = (when: string): IAutoMovieStagingStatement => promised(`the head is behind the edge at ${when}`, here(), at(when), { type: "distance", from: worldAt({ x: edge, y: 0, z: 0 }), to: onPart("a", "leftCheek"), along: AXES.right }, { least: 0 });
  return companyCase("social-act-peek", {
    seconds: 0.3 + 0.7 + 1.8 + 0.3 + 0.3, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: 2.5 }, facing: 180 }], things: () => [partition({ x: edge - PARTITION / 2, y: 0, z: 0.35 })],
    does: () => [
      AutoMovieMotionSocial.peek({
        id: "peeks", location: here(), from: BEGIN, leans: { end: head, target: shifted(held(head, STAGE_START), { x: edge + 0.02, y: -0.05 }), arrives: 0.7, stance: UNSTATED }, looks: AutoMovieMotionAttention.parts("a", onPart("b", "face")),
        // The palm lies on the back of the partition, which looks at the person.
        rests: [{ a: shifted(worldAt({ x: -0.15, y: 1.35, z: 0.29 }), undefined, turnedBy("x", -90)), b: onPart("a", "rightPalm"), hold: tilted(20) }], stays: 1.8, stance: UNSTATED,
        returns: [{ end: head, target: held(head, STAGE_START), arrives: 0.3, stance: UNSTATED }, goesHome({ arrives: 0.3 })],
      }),
      hidden("peeks/begin"), hidden("peeks/end"),
      promised("half of the head is out", here(), at("peeks/out"), { type: "distance", from: worldAt({ x: edge, y: 0, z: 0 }), to: onPart("a", "leftCheek"), along: AXES.left }, { least: limbs.metre(0.05) }),
    ],
  });
}

/** The left ear and the left palm lie on a wall beside the person. */
function listens(): IStagedCase {
  const [ear, palm] = [{ x: 0.29, y: 1.55, z: 0.02 }, { x: 0.29, y: 1.4, z: 0.3 }].map((place) => shifted(worldAt(place), undefined, turnedBy("z", 90)));
  return withThings("social-act-eavesdrop", touchCase("listens", {
    touches: [{ arrives: 0.7, lasts: 2.5, ends: [["leftPalm", palm!, 25], ["leftEar", ear!, 45]], fingers: { left: FINGERS.flat } }], wears: FACES.listening, back: 0.6,
  }), () => [partition({ x: 0.35, y: 0, z: 0.2 }, -90)], () => []);
}

function partition(place: IAutoMovieVector3, facing: number = 0): IPlacedModel {
  return placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: 2.4, length: PARTITION, thickness: 0.12, mass: 160 }), at: place, facing, fixed: true });
}

/** Metres of a partition along its face. */
const PARTITION: number = 1.2;

const SURPRISED: playRows.IShown = { ...pair({ eyeWide: 0.7, browOuterUp: 0.6 }), browInnerUp: 0.6, jawOpen: 0.25, "chest.flexion": -5 };
