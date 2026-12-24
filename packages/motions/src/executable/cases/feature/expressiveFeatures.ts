import { AutoMovieArchetypeCoin } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryTransform } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanExpressive } from "../../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { signFeatures } from "./signFeatures";
import { gripOf, siteAt, UP, workCase } from "./workCase";

/** Spelling, miming a wall, a coin trick, and signing. */
export function expressiveFeatures(): readonly IMotionFeatureCase[] {
  return [spelling(), ...mimedWalls(), ...coins(), ...signFeatures()];
}

/** The hand comes up, its fingers take one shape after another and its wrist does not move with them. */
function spelling(): IMotionFeatureCase {
  const bent = (bone: "rightIndexProximal" | "rightMiddleProximal", events: readonly string[], degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone, axis: "flexion", during: actingAt(...events), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
  });
  const letter = (index: number, middle: number): AutoMovieMotionHumanExpressive.ILetter => ({
    duration: 0.35,
    digits: [
      { type: "pose", digit: "index", flexion: [index, index, 0.5 * index] },
      { type: "pose", digit: "middle", flexion: [middle, middle, 0.5 * middle] },
    ],
  });
  return actingCase("expressive-fingerspell", AutoMovieMotionHumanExpressive.fingerspell({
    side: "right", at: AutoMovieMotionHumanExpressive.SPELLING, approach: 0.6, recover: 0.6,
    letters: [letter(0, 80), letter(0, 0), letter(80, 0)],
  }), [
    actingOrder("letter.1", "letter.2", "letter.3", "spellingEnded"),
    bent("rightIndexProximal", ["letter.1", "letter.2"], 0), bent("rightMiddleProximal", ["letter.1"], 80),
    bent("rightMiddleProximal", ["letter.2", "letter.3", "spellingEnded"], 0),
    bent("rightIndexProximal", ["letter.3", "spellingEnded"], 80),
    ...["letter.2", "letter.3", "spellingEnded"].map((event) =>
      actingMoves("wristRight", "letter.1", event, { maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE })),
    // The palm is up before the shoulder and to the reader.
    actingPast("palmRight", "ahead", "handBackRight", actingDuring("letter.1", "spellingEnded"), 0.01),
    actingPast("palmRight", "ahead", "shoulderRight", actingAt("letter.1"), 0.1),
    { type: "end", base: "standing" },
  ]);
}

/** One hand is empty while the other has the coin, which stays down until it is shown. */
function coins(): readonly IMotionFeatureCase[] {
  const { EMPTY_HAND, COIN_REVEAL } = AutoMovieMotionHumanExpressive;
  const open: AutoMovieMotionHumanExpressive.Handshape = [
    { type: "pose", digit: "thumb", flexion: [0, 0, 0] },
    { type: "pose", digit: "index", flexion: [0, 0, 0], spread: 8 },
    { type: "pose", digit: "middle", flexion: [0, 0, 0] },
    { type: "pose", digit: "ring", flexion: [0, 0, 0] },
    { type: "pose", digit: "little", flexion: [0, 0, 0], spread: 8 },
  ];
  const vanish = { coin: "coin", open, at: EMPTY_HAND, opening: 0.5, display: 0.8, recover: 0.6 } as const;
  const coin = (held: AutoMovieHumanSide) => [socialActCase.inHand(
    "coin", AutoMovieArchetypeCoin.create({ location: here(), id: "coin", ...AutoMovieArchetypeCoin.REFERENCE }, 1), held, "edge",
  )];
  const kept = (held: AutoMovieHumanSide): readonly IMotionFeaturePromise[] => [
    { type: "custody", subject: "a", prop: "coin", during: actingDuring("start", "end") },
    { type: "stays", point: siteAt("coin", "faceObverse"), on: gripOf(held), during: actingDuring("start", "end") },
    // The coin does not give itself away while the empty hand is looked at.
    {
      type: "travel", point: siteAt("coin", "faceObverse"), from: actingEvent("start"), to: actingEvent("displayEnded"), maximum: 0.02,
    },
  ];
  return [
    workCase({
      name: "expressive-coin-vanish", props: coin("left"),
      play: AutoMovieMotionHumanExpressive.coinVanishReveal({ ...vanish, side: "right" }),
      promises: [
        actingOrder("emptyHandShown", "displayEnded"), ...kept("left"),
        actingPast("palmRight", "ahead", "handBackRight", actingDuring("emptyHandShown", "displayEnded"), 0.01),
        { type: "bend", bone: "rightMiddleProximal", axis: "flexion", during: actingDuring("emptyHandShown", "displayEnded"), minimum: -ANGLE, maximum: ANGLE },
      ],
    }),
    workCase({
      name: "expressive-coin-vanish-reveal", props: coin("right"),
      play: AutoMovieMotionHumanExpressive.coinVanishReveal({ ...vanish, side: "left", reveal: COIN_REVEAL }),
      promises: [
        actingOrder("emptyHandShown", "displayEnded", "coinRevealed", "revealEnded"), ...kept("right"),
        actingPast("palmLeft", "ahead", "handBackLeft", actingDuring("emptyHandShown", "displayEnded"), 0.01),
        // The coin comes up over the chest, and the empty hand has gone down again.
        {
          type: "past", point: siteAt("coin", "faceObverse"), of: { type: "region", region: "chestRight" }, along: UP,
          during: actingDuring("coinRevealed", "revealEnded"), minimum: 0.05,
        },
        actingPast("chestLeft", "above", "palmLeft", actingAt("coinRevealed"), 0.1),
      ],
    }),
  ];
}

/**
 * Miming a wall. The palm goes to the wall's point, stays there through the
 * hold, and withdraws to where the arm began, so the hand travels out and back.
 */
function mimedWalls(): readonly IMotionFeatureCase[] {
  return (["left", "right"] as const).map(
    (side): IMotionFeatureCase => {
      const wall = wallOf(side);
      return {
        name: `expressive-mime-wall-${side}`,
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "mimeWall",
          location: here(),
          ...AutoMovieMotionHumanExpressive.mimeWall({
            side,
            wall: {
              type: "world",
              transform: { position: wall, rotation: FACING_WALL },
            },
            approach: 0.8,
            hold: 1,
            recover: 0.8,
          }),
        }),
        promises: [
          { type: "order", instants: ["wallTouched", "wallReleased"] },
          {
            // The palm is on the wall's point all the while and does not drift on it.
            type: "meet",
            a: { type: "socket", socket: side === "left" ? "palmLeft" : "palmRight" },
            b: { type: "world", point: wall },
            during: { type: "between", from: "wallTouched", to: "wallReleased" },
            within: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          },
          {
            // The wrist leaves its entry place for the wall and comes back.
            type: "travel",
            point: { type: "joint", bone: side === "left" ? "leftHand" : "rightHand" },
            from: { type: "film", bound: "start" },
            to: "wallTouched",
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          },
          {
            type: "travel",
            point: { type: "joint", bone: side === "left" ? "leftHand" : "rightHand" },
            from: "wallReleased",
            to: { type: "film", bound: "end" },
            minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          },
        ],
      };
    },
  );
}

/** Degrees two joint angles may differ by. */
const { FILM_REFINEMENT_ANGLE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;

/** The wall point, shoulder-aligned in front of the acting arm. */
function wallOf(side: AutoMovieHumanSide): IAutoMovieVector3 {
  return { x: side === "left" ? 0.18 : -0.18, y: 1.42, z: 0.34 };
}

/** Palm flat forward against a vertical wall (+Y = +Z) with fingers pointing up (+Z = +Y, +X = -X). */
const FACING_WALL = AutoMovieGeometryTransform.facing(
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: -1, y: 0, z: 0 },
).rotation;
