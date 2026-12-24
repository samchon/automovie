import { AutoMovieArchetypeFingerRing } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A held ring is slid onto the ring finger of a partner's presented left hand
 * and stays on that finger.
 */
export function ringFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "dress-slip-ring",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
      ],
      get props() {
        const { seed, ...rest } = RING;
        const location = here();
        return [
          {
            ...AutoMovieMotionHumanObject.prop({
              id: "ring",
              location,
              subject: AutoMovieArchetypeFingerRing.create({ ...rest, id: "ring", location }, seed),
              frame: { position: { x: 0, y: 1, z: 0.2 }, rotation: IDENTITY },
            }),
            held: { subject: "a", side: "right" as const, site: "hold" },
          },
        ];
      },
      get composition() {
        const present = PRESENT;
        const slip = SLIP;
        return [
          AutoMovieMotionHumanChain.subject("b").play({
            id: "present",
            location: here(),
            ...AutoMovieMotionHumanWardrobe.presentHand({ ...present, hold: 6 }),
          }),
          AutoMovieMotionHumanChain.subject("a").play({
            id: "slip",
            location: here(),
            ...AutoMovieMotionHumanWardrobe.slipRing({ ...slip, prop: "ring", partner: "b" }),
          }),
        ];
      },
      promises: [
        { type: "order", instants: ["ready", "strokeEnd"] },
        {
          // Worn, the ring goes down with the hand the partner takes back.
          type: "travel",
          point: { type: "site", prop: "ring", site: "wear" },
          from: "strokeEnd",
          to: { type: "film", bound: "end" },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        {
          // It lies on the first phalanx, two fifths from the knuckle.
          type: "apart",
          a: { type: "site", prop: "ring", site: "wear" },
          b: { type: "joint", subject: "b", bone: "leftRingProximal" },
          during: { type: "at", instants: ["strokeEnd", { type: "film", bound: "end" }] },
          maximum: 0.03,
        },
        {
          // The free palm is under the forearm while the ring goes on.
          type: "past",
          point: { type: "socket", subject: "a", socket: "palmLeft" },
          of: { type: "joint", subject: "b", bone: "leftHand" },
          along: { x: 0, y: -1, z: 0 },
          during: { type: "between", from: "ready", to: "strokeEnd" },
          minimum: 0.01,
        },
        {
          type: "contact",
          part: "rightHand",
          with: "ring",
          open: true,
          during: { type: "at", instants: ["ready"] },
        },
      ],
    },
  ];
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const RING: Omit<AutoMovieArchetypeFingerRing.IParams, "location" | "id"> & { seed?: number } = {
  wire: 0.002,
  mass: 0.004,
  seed: 1,
};

const PRESENT: Omit<Parameters<typeof AutoMovieMotionHumanWardrobe.presentHand>[0], "hold"> = {
  side: "left",
  approach: 0.45,
  recover: 0.45,
  target: {
    type: "world",
    transform: { position: { x: 0, y: 1.05, z: 0.3 }, rotation: IDENTITY },
  },
};

const SLIP: Omit<Parameters<typeof AutoMovieMotionHumanWardrobe.slipRing>[0], "prop" | "partner"> = {
  side: "right",
  hand: "left",
  finger: "ring",
  approach: 0.45,
  align: 0.35,
  stroke: 0.4,
  withdraw: 0.35,
  recover: 0.45,
  setback: 0.02,
  retreat: 0.04,
  share: 0.4,
  supportShare: 0.6,
  ready: {
    type: "offset",
    of: { type: "link", entity: "b", link: "leftRingDistal" },
    transform: { position: { x: 0, y: 0.03, z: 0 }, rotation: IDENTITY },
  },
};
