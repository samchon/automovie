import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanFencing } from "../../../templates/activity/striking/AutoMovieMotionHumanFencing";
import { AutoMovieMotionHumanStageFight } from "../../../templates/activity/striking/AutoMovieMotionHumanStageFight";
import { armed } from "../internal/armed";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const { at, held } = armed;

/**
 * A held weapon shows its mark through a stage beat, is presented and taken back, leaves the
 * hand when it is dropped and stays in it along a walk.
 */
export function weaponFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "weapon-stage-prop-figure-eight",
      location: here(),
      performers: [armed.PERFORMER],
      get props() { return [armed.prop("sword", armed.sword("sword"))]; },
      get composition() {
        return armed.take("sword").play({
          id: "beat",
          location: here(),
          ...AutoMovieMotionHumanStageFight.stageProp({ ...FIGURE_EIGHT, performer: "a", hand: "right", prop: "sword" }),
        });
      },
      promises: [
        {
          type: "order",
          instants: [at("beat", "strokeStart"), at("beat"), at("beat", "strokeEnd")],
        },
        // The accent shows the named mark at the authored point.
        {
          type: "meet",
          a: { type: "site", prop: "sword", site: "point" },
          b: { type: "world", point: POINT },
          during: { type: "at", instants: [at("beat")] },
        },
        held("sword", at("beat")),
        // The stance stays planted through the beat.
        ...(["soleLeft", "soleRight"] as const).map(
          (socket): IMotionFeaturePromise => ({
            type: "travel",
            point: { type: "socket", socket },
            from: at("beat", "strokeStart"),
            to: at("beat", "strokeEnd"),
            measure: "floor",
            maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SLIP,
          }),
        ),
      ],
    },
    {
      name: "weapon-prop-cue",
      location: here(),
      performers: [armed.PERFORMER],
      get props() { return [armed.prop("sword", armed.sword("sword"))]; },
      get composition() {
        return armed.take("sword").play({
          id: "cue",
          location: here(),
          ...AutoMovieMotionHumanStageFight.propCue({
            performer: "a",
            prop: "sword",
            hand: "right",
            pose: { position: DISPLAY, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            approach: 0.6,
            hold: 0.8,
            recover: 0.6,
          }),
        });
      },
      promises: [
        { type: "order", instants: [at("cue", "accent"), at("cue", "restore")] },
        {
          type: "meet",
          a: { type: "root", subject: "sword" },
          b: { type: "world", point: DISPLAY },
          during: { type: "between", from: at("cue", "accent"), to: at("cue", "restore") },
        },
        {
          type: "travel",
          point: { type: "root", subject: "sword" },
          from: at("cue", "start"),
          to: at("cue", "end"),
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        held("sword", at("cue", "accent")),
        held("sword", at("cue", "restore")),
      ],
    },
    {
      name: "weapon-drop",
      location: here(),
      performers: [armed.PERFORMER],
      get props() { return [armed.prop("sword", armed.sword("sword"))]; },
      get composition() {
        return armed.take("sword").play({
          id: "drop",
          location: here(),
          ...AutoMovieMotionHumanFencing.dropWeapon({
            prop: "sword",
            side: "right",
            holdSeconds: 0.4,
            openSeconds: 0.45,
          }),
        });
      },
      promises: [
        held("sword", { type: "event", subject: "a", event: "grip" }),
        {
          type: "contact",
          part: "rightHand",
          with: "sword",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        },
      ],
    },
    {
      name: "weapon-armed-travel",
      location: here(),
      performers: [armed.PERFORMER],
      get props() { return [armed.prop("sword", armed.sword("sword"))]; },
      get composition() {
        return armed.take("sword").play({
          id: "travel",
          location: here(),
          ...AutoMovieMotionHumanFencing.armedTravel({ side: "right", prop: "sword", mode: "walk", path: [AHEAD], seconds: 4 }),
        });
      },
      promises: [
        {
          type: "meet",
          a: { type: "root" },
          b: { type: "world", point: AHEAD },
          during: { type: "at", instants: ["arrive"] },
          on: "floor",
        },
        held("sword", at("travel", "arrive")),
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** Where the accent of a beat shows the point. */
const POINT: IAutoMovieVector3 = { x: -0.15, y: 1.2, z: 1.0 };

/** A display pose of a held prop in the root frame: raised before the right shoulder. */
const DISPLAY: IAutoMovieVector3 = { x: -0.2, y: 1.4, z: 0.35 };

/** Where the armed walk ends. */
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 2 };

const IDENTITY = AutoMovieGeometryQuaternion.identity();

const FIGURE_EIGHT: Omit<AutoMovieMotionHumanStageFight.IShow, "prop" | "hand" | "performer"> = {
  frame: { type: "root" },
  path: [
    { time: "start", pose: { type: "root", entity: "sword" } },
    { time: "strokeStart", pose: { position: { x: -0.28, y: 1.28, z: 0.35 }, rotation: IDENTITY } },
    { time: "stroke", pose: { position: { x: -0.15, y: 1.2, z: 0.45 }, rotation: IDENTITY } },
    { time: "strokeEnd", pose: { position: { x: -0.05, y: 1.25, z: 0.38 }, rotation: IDENTITY } },
    { time: "end", pose: { type: "root", entity: "sword" } },
  ],
  windup: 0.3,
  approach: 0.35,
  hold: 0.3,
  recover: 0.35,
};
