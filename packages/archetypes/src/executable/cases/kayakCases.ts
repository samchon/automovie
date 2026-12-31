import { KAYAK_BANDS } from "../../internal/watercraft-geometry/KAYAK_BANDS";
import { AutoMovieArchetypeKayak } from "../../templates/vehicles/AutoMovieArchetypeKayak";
import type { IArchetypeCase } from "./IArchetypeCase";
import { faultyCases } from "./internal/faultyCases";
import { asPartCase } from "./internal/asPartCase";

const KAYAK: AutoMovieArchetypeKayak.IPartParams = {
};

/** The Pungo 120 kayak, whose figures its maker states, and one of its author's sizes. */
export const kayakCases: Readonly<Record<string, IArchetypeCase>> = {
  "kayak-pungo-120": {
    create: () => asPartCase("case", AutoMovieArchetypeKayak.part({ }), { seed: 7 }),
    promises: [
      {
        name: "the hull is 3.66 m long",
        read: { type: "extent", along: "z" },
        equals: KAYAK_BANDS.length!.value,
        within: 1e-9,
      },
      {
        name: "the hull is 0.74 m across the beam",
        read: { type: "extent", along: "x" },
        equals: KAYAK_BANDS.beam!.value,
        within: 1e-9,
      },
      {
        name: "the seat contact lies on the seat pan's front edge",
        read: {
          type: "distance",
          from: { parts: ["seat-pan"], align: { z: "max" } },
          to: { site: "seat" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the seat pan sits aft of amidships; how far is authored",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["seat-pan"], align: { z: "center" } },
          along: "z",
        },
        most: 0,
      },
      {
        name: "the seat is centred between the rails",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "seat" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the seat is as wide as its pan",
        read: { type: "size", site: "seat", of: "width" },
        equals: { read: { type: "extent", parts: ["seat-pan"], along: "x" } },
        within: 1e-9,
      },
      {
        name: "the seat is as deep as its pan",
        read: { type: "size", site: "seat", of: "depth" },
        equals: { read: { type: "extent", parts: ["seat-pan"], along: "z" } },
        within: 1e-9,
      },
      {
        name: "the seat pan rests on the hull's bottom, a wall over its underside",
        read: {
          type: "distance",
          from: { parts: ["side"], align: { y: "min" } },
          to: { parts: ["seat-pan"], align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "wall" } },
        within: 1e-9,
      },
    ],
  },
  "kayak-footbraces-at-the-ends-of-their-rails": {
    create: () => AutoMovieArchetypeKayak.part(KAYAK),
    state: { leftFootSlide: 0.2, rightFootSlide: -0.2 },
    promises: [
      {
        name: "the footbraces stand clear of the hull",
        read: { type: "gap", from: ["leftFoot-plate", "rightFoot-plate"], to: ["side"] },
        least: 0.005,
      },
      {
        name: "one foot rests ahead of the other by nearly both ways",
        read: { type: "distance", from: { site: "rightFoot" }, to: { site: "leftFoot" }, along: "z" },
        least: 0.39,
        most: 0.4,
      },
    ],
  },
  "kayak-of-its-authors-sizes": {
    create: () => AutoMovieArchetypeKayak.part({ ...KAYAK, length: 4.3, beam: 0.6, depth: 0.31, cockpitLength: 0.95, cockpitWidth: 0.42, seatAstern: 0.12, footAhead: 0.55, plateWidth: 0.09, plateHeight: 0.18, mass: 24 }),
    promises: [
      {
        name: "a narrower hull holds a narrower seat on its bottom",
        read: { type: "extent", parts: ["seat-pan"], along: "x" },
        equals: 0.51 * 0.6,
        within: 1e-9,
      },
      {
        name: "the footbraces stand clear of the hull",
        read: { type: "gap", from: ["leftFoot-plate", "rightFoot-plate"], to: ["side"] },
        least: 0.002,
      },
    ],
  },
  "kayak-own-build": {
    create: () => AutoMovieArchetypeKayak.part({ ...KAYAK, build: { stern: { half: 0.02, high: 0.12 }, brace: { thick: 0.03, rail: 0.016, spare: 0.02 } } }),
    promises: [
      {
        name: "a rail runs the plate's way and its author's spare at both ends",
        read: { type: "extent", parts: ["leftFoot-rail"], along: "z" },
        least: 0.44 - 1e-9,
        most: 0.46,
      },
    ],
  },
  ...faultyCases((change) => AutoMovieArchetypeKayak.part({ ...KAYAK, ...change }), {
    "kayak-seat-wider-than-its-cockpit": [
      { cockpitWidth: 0.3 },
      "The paddler reaches the seat through the cockpit.",
    ],
    "kayak-footbraces-sliding-into-the-seat": [
      { footTravel: 0.6 },
      "The footbraces stay ahead of the seat.",
    ],
  }),
};
