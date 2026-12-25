import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import type { IArchetypeCase } from "./IArchetypeCase";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

/** A bus with a third doorway at a station behind its middle one. */
const threeDoors = (rear: number): AutoMovieArchetypeTransitBus.IParams => ({
  aisleWidth: 0.59,
  build: {
    doorways: [
      { id: "front", station: 5.05, pole: -1 },
      { id: "middle1", station: 1, pole: 1 },
      { id: "rear", station: rear, pole: 1 },
    ],
    rows: {
      street: [-2.42, -1.57, -0.72, 0.13, 0.98, 1.83, 2.68],
      curb: [-0.2, 2.68],
      seat: 4,
    },
  },
});

/** The transit bus with its stated aisle, its two doorways and their leaves. */
export const transitBusCases: Readonly<Record<string, IArchetypeCase>> = {
  "transit-bus-default": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.59,
      }),
    promises: [
      {
        name: "the aisle is the gap between the opposing cushions",
        read: {
          type: "gap",
          from: ["street-4-cushion--1"],
          to: ["curb-1-cushion-1"],
        },
        equals: { read: { type: "size", site: "aisle", of: "width" } },
      },
      {
        name: "the front doorway is ahead of the front axle",
        read: {
          type: "distance",
          from: { parts: ["tyre-front-1"] },
          to: { site: "frontDoorway" },
          along: "z",
        },
        least: 1e-9,
      },
      {
        name: "the rear doorway is behind the front axle",
        read: {
          type: "distance",
          from: { parts: ["tyre-front-1"] },
          to: { site: "rearDoorway" },
          along: "z",
        },
        most: -1e-9,
      },
      {
        name: "the rear doorway is ahead of the rear axle",
        read: {
          type: "distance",
          from: { parts: ["tyre-rear-1"] },
          to: { site: "rearDoorway" },
          along: "z",
        },
        least: 1e-9,
      },
    ],
  },
  "transit-bus-short-body": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.7,
        build: {
          length: 9.6,
          ceiling: 2.2,
          axle: { front: 2.2, wheelbase: 4.6 },
          doorways: [
            { id: "front", station: 3.75, pole: -1 },
            { id: "rear", station: -0.6, pole: 1 },
          ],
          door: {
            leaf: 0.47,
            height: 1.95,
            panel: 0.9,
            cap: 0.1,
            thickness: 0.04,
            gap: 0.02,
          },
          rows: { street: [-0.4, 0.5], curb: [1.3], seat: 1 },
          cooler: { width: 1.4, length: 2, start: -1 },
        },
        cab: { lock: 30 },
      }),
    promises: [
      {
        name: "a shorter bus keeps its bumpers outside its stated body",
        read: {
          type: "distance",
          from: { parts: ["bumper--1"], align: { z: "max" } },
          to: { parts: ["bumper-1"], align: { z: "min" } },
          along: "z",
        },
        equals: 9.6,
      },
      {
        name: "the ceiling hangs at its stated height",
        read: {
          type: "distance",
          from: { parts: ["deck"], align: { y: "max" } },
          to: { parts: ["roof"], align: { y: "min" } },
          along: "y",
        },
        equals: 2.2,
      },
      {
        name: "the doorway is as wide as two stated leaves",
        read: { type: "size", site: "rearDoorway", of: "width" },
        equals: 0.94,
      },
      {
        name: "the seat's front edge stands in the stated row",
        read: {
          type: "distance",
          from: { site: "aisle" },
          to: { site: "seat" },
          along: "z",
        },
        equals: 0.5,
      },
    ],
  },
  "transit-bus-of-three-doors": {
    create: () => AutoMovieArchetypeTransitBus.create(threeDoors(-2.2)),
    state: { middle1Door: 0.45 },
    promises: [
      {
        name: "the rear doorway stands at its stated place behind the middle one",
        read: {
          type: "distance",
          from: { site: "middle1Doorway" },
          to: { site: "rearDoorway" },
          along: "z",
        },
        equals: -3.2,
      },
      {
        name: "the middle door opens and the rear one stays closed",
        read: { type: "gap", from: ["rearDoor-panel"], to: ["rearDoorFollower-panel"] },
        most: 1e-9,
      },
      {
        name: "the open middle doorway is as wide as two leaves",
        read: { type: "gap", from: ["middle1Door-panel"], to: ["middle1DoorFollower-panel"] },
        equals: 0.9,
      },
      {
        name: "the wall ends where the rear doorway begins",
        read: {
          type: "distance",
          from: { site: "rearDoorway" },
          to: { parts: ["curb-sill-1"], align: { z: "max" } },
          along: "z",
        },
        equals: -0.45,
      },
    ],
  },
  "transit-bus-door-over-its-axle": {
    create: () => AutoMovieArchetypeTransitBus.create(threeDoors(-3.7)),
    faults: "wheel-housing-rear",
  },
  "transit-bus-at-full-left-lock": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.59,
      }),
    state: travelEndState("wheel"),
    promises: [
      travelPromise("wheel"),
      {
        name: "the inner tyre clears its housing",
        read: { type: "gap", from: ["tyre-front-1"], to: ["wheel-housing-front-1-inner"] },
        least: 0.02,
      },
      {
        name: "the front tyres clear the ends of their arches",
        read: {
          type: "gap",
          from: ["tyre-front-1", "tyre-front--1"],
          to: [
            "wheel-housing-front-1-end-1",
            "wheel-housing-front-1-end--1",
            "wheel-housing-front--1-end-1",
            "wheel-housing-front--1-end--1",
          ],
        },
        least: 0.02,
      },
    ],
  },
  "transit-bus-pedals-pressed": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.59,
      }),
    state: travelEndState({ accelerator: "travel", brake: "travel" }),
    promises: [
      travelPromise("accelerator"),
      travelPromise("brake"),
      {
        name: "a pressed pedal still leans over the floor",
        read: {
          type: "distance",
          from: { parts: ["cab-platform"], align: { y: "max" } },
          to: { site: "brakePad" },
          along: "y",
        },
        least: 0.03,
      },
      {
        name: "the pedals keep clear of the steering column",
        read: { type: "gap", from: ["pedal-brake"], to: ["steering-column"] },
        least: 0.01,
      },
    ],
  },
  "transit-bus-steers-past-its-housing": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.59,
        cab: { lock: 60 },
      }),
    faults: "into wheel-housing-front",
  },
  "transit-bus-front-door-open": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.59,
      }),
    state: { frontDoor: 0.45 },
    promises: [
      {
        name: "the front door's leader opens 0.45 m forward of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "frontDoorway" },
          to: { parts: ["frontDoor-panel"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.45,
      },
      {
        name: "the front door's follower opens 0.45 m back of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "frontDoorway" },
          to: { parts: ["frontDoorFollower-panel"], align: { z: "max" } },
          along: "z",
        },
        equals: -0.45,
      },
    ],
  },
  "transit-bus-rear-door-open": {
    create: () =>
      AutoMovieArchetypeTransitBus.create({
        aisleWidth: 0.59,
      }),
    state: { rearDoor: 0.45 },
    promises: [
      {
        name: "the rear door's leader opens 0.45 m forward of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "rearDoorway" },
          to: { parts: ["rearDoor-panel"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.45,
      },
      {
        name: "the rear door's follower opens 0.45 m back of the doorway's middle",
        read: {
          type: "distance",
          from: { site: "rearDoorway" },
          to: { parts: ["rearDoorFollower-panel"], align: { z: "max" } },
          along: "z",
        },
        equals: -0.45,
      },
    ],
  },
};
