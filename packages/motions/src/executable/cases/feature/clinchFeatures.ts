import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidRegion, IAutoMovieMotionFrameTargetSite } from "@automovie/interface";

import { AutoMovieMotionHumanGrappling as Grappling } from "../../../templates/interaction/grappling/AutoMovieMotionHumanGrappling";
import { AutoMovieMotionHumanSocial as Social } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { pairCase } from "./pairCase";

const { at, during, spot } = pairCase;

/** Two people hold each other: by the coat, by the throat, or through a staged throw. */
export function clinchFeatures(): readonly IMotionFeatureCase[] {
  return [coat(), choke(), ...cues()];
}

/** One hand closes on the collar and the other on the sleeve, and both stay there. */
function coat(): IMotionFeatureCase {
  return pairCase("clinch-collar-and-sleeve", CLOSE, Grappling.clinch({
    approach: 0.5, hold: 2, withdraw: 0.5, partner: "b",
    holds: [
      { kind: "grip", effector: { type: "hand", side: "right", surface: "grip" }, on: on("b", "chestLeft") },
      { kind: "grip", effector: { type: "hand", side: "left", surface: "grip" }, on: on("b", "upperArmRight") },
    ],
  }), [
    { type: "order", instants: [at("a", "ready"), at("a", "relax")] },
    ...([["gripRight", "chestLeft"], ["gripLeft", "upperArmRight"]] as const).map(([socket, region]): IMotionFeaturePromise => ({
      type: "meet", a: { type: "socket", subject: "a", socket }, b: spot("b", region), during: during("ready", "relax"),
    })),
  ]);
}

/** Each takes the other by the side of the neck, both at one second. */
function choke(): IMotionFeatureCase {
  const grab = (entity: string) => Grappling.grab({
    approach: 0.5, hold: 1.5, withdraw: 0.5, side: "right", target: on(entity, "neckLeft"),
  });
  return pairCase("clinch-mutual-choke", CLOSE, grab("b"), [
    { type: "order", instants: [at("a", "ready"), at("a", "strokeEnd")] },
    { type: "last", from: at("a", "ready"), to: at("b", "ready"), minimum: 0, maximum: 0 },
    { type: "meet", a: spot("a", "palmRight"), b: spot("b", "neckLeft"), during: { type: "at", instants: [at("a", "ready")] } },
    { type: "meet", a: spot("b", "palmRight"), b: spot("a", "neckLeft"), during: { type: "at", instants: [at("b", "ready")] } },
  ], grab("a"));
}

/** The two roles of a staged throw move as their cue says, on one accent, away from each other. */
function cues(): readonly IMotionFeatureCase[] {
  const cue = (
    name: string, initiator: Grappling.Blocking, responder: Grappling.Blocking,
  ): IMotionFeatureCase => {
    const [first, second] = Social.grappling({
      approach: 0.5, hold: 0.8, withdraw: 0.5,
      blocking: { initiator: { blocking: initiator }, responder: { blocking: responder } },
      first: { performer: "a", action: "act" }, second: { performer: "b", action: "act" },
    });
    return pairCase(`clinch-stage-${name}`, { shares: { upperArm: 2, forearm: 2, hand: 1 } }, first, [
      { type: "order", instants: [at("a", "accent"), at("a", "settled")] },
      { type: "last", from: at("a", "accent"), to: at("b", "accent"), minimum: 0, maximum: 0 },
      ...shown("a", initiator),
      ...shown("b", responder),
    ], second);
  };
  return [
    cue("back", { type: "dip", depth: 0.15, pitch: 20 }, { type: "dip", depth: 0.25, pitch: 5 }),
    cue("side", { type: "turn", degrees: 60 }, { type: "turn", degrees: -45 }),
    // The thrower turns in under the partner on one accent.
    cue("turned-under", {
      type: "together", moves: [{ type: "turn", degrees: 60 }, { type: "dip", depth: 0.2, pitch: 10 }],
    }, { type: "dip", depth: 0.1, pitch: 15 }),
    cue("denied", { type: "denied" }, { type: "denied" }),
  ];
}

/** What a role's blocking shows on its body at the accent. */
function shown(subject: "a" | "b", blocking: Grappling.Blocking): readonly IMotionFeaturePromise[] {
  const [start, accent] = [at(subject, "start"), at(subject, "accent")];
  const hips = { type: "joint", subject, bone: "hips" } as const;
  switch (blocking.type) {
    case "dip":
      return [{
        type: "travel", point: hips, from: start, to: accent, measure: "height",
        minimum: -blocking.depth - SITE, maximum: -blocking.depth + SITE,
      }];
    // A turn to the left takes the left shoulder back: the shoulders' line leaves the way they faced.
    case "turn":
      return [{
        type: "past", as: "share", along: { x: 0, y: 0, z: subject === "a" ? 1 : -1 },
        point: { type: "joint", subject, bone: "rightUpperArm" }, of: { type: "joint", subject, bone: "leftUpperArm" },
        during: { type: "at", instants: [accent] },
        ...(blocking.degrees > 0
          ? { minimum: Math.sin(blocking.degrees * Math.PI / 360) }
          : { maximum: Math.sin(blocking.degrees * Math.PI / 360) }),
      }];
    case "together":
      return blocking.moves.flatMap((move) => shown(subject, move));
    case "denied":
      return [{ type: "travel", point: hips, from: start, to: accent, maximum: SITE }];
  }
}

function on(entity: string, site: AutoMovieHumanoidRegion): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site };
}

/** Both reach the other's coat and neck with bent arms. */
const CLOSE: pairCase.IApart = { shares: { upperArm: 1, forearm: 0.9 } };

/** Metres a displayed place may lie from where it was asked. */
const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;
