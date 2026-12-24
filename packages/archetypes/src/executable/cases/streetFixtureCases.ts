import { STREET_INPUTS } from "./internal/STREET_INPUTS";
import { OBSTACLE_INPUTS } from "./internal/OBSTACLE_INPUTS";
import { AutoMovieArchetypeCrowdBarrier } from "../../models/architecture/structure/AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeFireHydrant } from "../../models/architecture/structure/AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import type { IArchetypeCase } from "./IArchetypeCase";
import { AutoMovieArchetypeBollard } from "../../models/architecture/structure/AutoMovieArchetypeBollard";
import { AutoMovieArchetypeLampPost } from "../../models/architecture/structure/AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeTrafficCone } from "../../models/architecture/structure/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { faultyCases } from "./internal/faultyCases";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const LOCATION = {
  file: "src/executable/cases/streetFixtureCases.ts", line: 1, column: 1,
} as const;

/** A measured cone with some of its measures changed. */
function cone(change: Partial<AutoMovieArchetypeTrafficCone.IParams>) {
  return AutoMovieArchetypeTrafficCone.create({
    location: LOCATION, source: "specimen", height: 0.5, base: 0.28, baseHeight: 0.02,
    foot: 0.2, tip: 0.05, mass: 1.4, ...change,
  });
}

/** The hydrant with some of its measures changed. */
function hydrant(change: Partial<AutoMovieArchetypeFireHydrant.IParams>) {
  return AutoMovieArchetypeFireHydrant.create({
    location: LOCATION, ...STREET_INPUTS.hydrant, ...change,
  });
}

/** Street fixtures: where a hand, a foot or a face meets each of them. */
export const streetFixtureCases: Readonly<Record<string, IArchetypeCase>> = {
  "crowd-barrier-rail": {
    create: () => AutoMovieArchetypeCrowdBarrier.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 11, column: 19 }, ...OBSTACLE_INPUTS.crowdBarrier }),
    promises: [
      {
        name: "the grip of the top rail lies half a tube under the top",
        read: {
          type: "distance",
          from: { site: "rail" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "tube" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "fire-hydrant-nut": {
    create: () => AutoMovieArchetypeFireHydrant.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 28, column: 19 },  ...STREET_INPUTS.hydrant }),
    promises: [
      {
        name: "the operating nut is the top of the hydrant",
        read: {
          type: "distance",
          from: { site: "nut" },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  "kerb-edge": {
    create: () => AutoMovieArchetypeKerb.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 44, column: 19 },  kind: "kerb", height: 0.12 }),
    promises: [
      {
        name: "the edge a foot clears is the front of the top",
        read: {
          type: "distance",
          from: { site: "top" },
          to: { site: "edge" },
          along: "z",
        },
        equals: {
          read: { type: "size", site: "top", of: "depth" },
          times: 0.5,
        },
        within: 1e-9,
      },
    ],
  },
  "sign-post-face": {
    create: () => AutoMovieArchetypeSignPost.create({ location: { file: "src/executable/cases/streetFixtureCases.ts", line: 63, column: 19 },  ...STREET_INPUTS.signPost, model: "STOP 30 in" }),
    promises: [
      {
        name: "the face lies on the plate's outer face",
        read: {
          type: "distance",
          from: { site: "face" },
          to: { parts: ["sign"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the face is as wide as the octagon blank",
        read: { type: "size", site: "face", of: "width" },
        equals: { read: { type: "extent", parts: ["sign"], along: "x" } },
        within: 1e-9,
      },
    ],
  },
  "crowd-barrier-of-its-author": {
    create: () =>
      AutoMovieArchetypeCrowdBarrier.create({
        location: LOCATION,
        ...OBSTACLE_INPUTS.crowdBarrier,
        length: 1.5,
        height: 0.95,
        tube: 0.045,
        spacing: 0.2,
      }),
    promises: [
      {
        name: "a shorter barrier is as long as its author says",
        read: { type: "extent", along: "x" },
        equals: 1.5,
        within: 1e-3,
      },
      {
        name: "and as high",
        read: { type: "extent", along: "y" },
        equals: 0.95,
        within: 1e-3,
      },
      {
        name: "its rail is held between posts of the stated tube",
        read: { type: "size", site: "rail", of: "length" },
        equals: 1.5 - 2 * 0.045,
        within: 1e-9,
      },
    ],
  },
  "bollard-of-its-author": {
    create: () =>
      AutoMovieArchetypeBollard.create({
        location: LOCATION, source: "specimen", height: 0.7, diameter: 0.14, mass: 22,
      }),
    promises: [
      {
        name: "a measured bollard stands as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 0.7,
        within: 1e-9,
      },
      {
        name: "a measured bollard is as thick as its author says",
        read: { type: "extent", along: "x" },
        equals: 0.14,
        within: 1e-3,
      },
    ],
  },
  "fire-hydrant-of-its-author": {
    create: () =>
      AutoMovieArchetypeFireHydrant.create({
        location: LOCATION, height: 0.9, diameter: 0.26, mass: 150,
        nozzleHeight: 0.5, pumperReach: 0.24, hoseReach: 0.22, pumperBore: 0.13,
        hoseBore: 0.075, nut: 0.045, nutHeight: 0.06, nutTurn: 5400,
      }),
    state: { nut: 5400 },
    promises: [
      {
        name: "a measured hydrant stands as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 0.9,
        within: 1e-3,
      },
      {
        name: "its nut is as high as its author says",
        read: { type: "extent", along: "y", parts: ["nut"] },
        equals: 0.06,
        within: 1e-9,
      },
      {
        name: "its pumper is as wide as its author says",
        read: { type: "extent", along: "x", parts: ["pumper"] },
        equals: 0.13,
        within: 1e-3,
      },
      {
        name: "its nut turns as far as its author says",
        read: { type: "size", site: "nut", of: "travel" },
        equals: 5400,
      },
    ],
  },
  "fire-hydrant-with-one-hose": {
    create: () => hydrant({ outlets: ["hoseRight"], colors: { body: "#e2b714" } }),
    promises: [
      {
        name: "the hydrant reaches out to the side of its one outlet",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { x: "min" } },
          along: "x",
        },
        equals: { read: { type: "dimension", id: "hoseReach" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "and no farther than its barrel to the front",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "fire-hydrant-bore-of-an-outlet-it-lacks": {
    create: () => hydrant({ outlets: ["hoseRight"], pumperBore: 0.12 }),
    faults: "Only an option that is not chosen has this measurement.",
  },
  "lamp-post-of-its-author": {
    create: () =>
      AutoMovieArchetypeLampPost.create({
        location: LOCATION, mass: 60, height: 5, base: 0.4, baseHeight: 0.5,
        diameter: 0.14, top: 0.16, head: 0.5, headHeight: 0.6,
      }),
    promises: [
      {
        name: "a measured lamp stands on its author's height with its luminaire",
        read: { type: "extent", along: "y" },
        equals: 5.6,
        within: 1e-3,
      },
      {
        name: "a shaft wider at its top than at its butt shows its top's width",
        read: { type: "extent", along: "x", parts: ["shaft"] },
        equals: 0.16,
        within: 2e-3,
      },
    ],
  },
  "sign-post-of-its-author": {
    create: () =>
      AutoMovieArchetypeSignPost.create({
        location: LOCATION, source: "specimen", height: 1.6, diameter: 0.07,
        head: 0.6, blankThickness: 0.002, mass: 9,
      }),
    promises: [
      {
        name: "a measured blank is as wide as its author says",
        read: { type: "extent", along: "x", parts: ["sign"] },
        equals: 0.6,
        within: 1e-3,
      },
      {
        name: "a measured sign hangs its lower edge where its author says",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sign"], align: { y: "min" } },
          along: "y",
        },
        equals: 1.6,
        within: 1e-3,
      },
    ],
  },
  "sign-post-warning-triangle": {
    create: () =>
      AutoMovieArchetypeSignPost.create({
        location: LOCATION, source: "specimen", height: 2.1, diameter: 0.06,
        head: 0.9, blankThickness: 0.003, mass: 11, colors: { sign: "#f2f2f2" },
        outline: [{ x: -0.5, y: -0.25 }, { x: 0.5, y: -0.25 }, { x: 0, y: 0.6 }],
      }),
    promises: [
      {
        name: "the post ends at the top corner of the blank",
        read: { type: "extent", along: "y", parts: ["post"] },
        equals: 2.1 + 0.85 * 0.9,
        within: 1e-9,
      },
      {
        name: "the blank hangs its lower edge where its author says",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sign"], align: { y: "min" } },
          along: "y",
        },
        equals: 2.1,
        within: 1e-9,
      },
    ],
  },
  "traffic-cone-night-collars": {
    create: () =>
      AutoMovieArchetypeTrafficCone.create({
        location: LOCATION,
        ...STREET_INPUTS.trafficCone,
        model: "cone 28 in",
        collars: AutoMovieArchetypeTrafficCone.NIGHT_COLLARS,
      }),
    promises: [
      {
        name: "the upper collar begins 3 1/2 in below the tip",
        read: {
          type: "distance",
          from: { parts: ["cone-4"], align: { y: "max" } },
          to: { site: "top" },
          along: "y",
        },
        equals: 3.5 * INCH,
        within: 1e-9,
      },
      {
        name: "the upper collar is 6 in high",
        read: { type: "extent", along: "y", parts: ["cone-4"] },
        equals: 6 * INCH,
        within: 1e-9,
      },
      {
        name: "two inches of orange part the collars",
        read: { type: "extent", along: "y", parts: ["cone-3"] },
        equals: 2 * INCH,
        within: 1e-9,
      },
      {
        name: "the lower collar is 4 in high",
        read: { type: "extent", along: "y", parts: ["cone-2"] },
        equals: 4 * INCH,
        within: 1e-9,
      },
    ],
  },
  "traffic-cone-of-its-author": {
    create: () => cone({ collars: [] }),
    promises: [
      {
        name: "a measured cone without collars stands as high as its author says",
        read: { type: "extent", along: "y" },
        equals: 0.5,
        within: 1e-9,
      },
      {
        name: "its foot is as wide as its author says",
        read: { type: "extent", along: "x", parts: ["cone-1"] },
        equals: 0.2,
        within: 2e-3,
      },
    ],
  },
  "kerb-battered": {
    create: () =>
      AutoMovieArchetypeKerb.create({
        location: LOCATION, kind: "kerb", height: 0.12, unitHeight: 0.3,
        depth: 0.15, length: 1, mass: 95, batterWidth: 0.03, batterHeight: 0.1,
      }),
    promises: [
      {
        name: "the batter leaves a top as deep as its author says",
        read: { type: "size", site: "top", of: "depth" },
        equals: 0.12,
        within: 1e-9,
      },
      {
        name: "the foot stands out before the edge by the batter",
        read: {
          type: "distance",
          from: { site: "edge" },
          to: { parts: null, align: { z: "max" } },
          along: "z",
        },
        equals: 0.03,
        within: 1e-9,
      },
      {
        name: "the kerb is as high as its author says, its bedded part included",
        read: { type: "extent", along: "y" },
        equals: 0.3,
        within: 1e-9,
      },
    ],
  },
  "kerb-of-its-traits": {
    create: () =>
      AutoMovieArchetypeKerb.create({
        location: LOCATION, form: { name: "threshold", bedded: true, color: "#5b4632" },
        height: 0.02, unitHeight: 0.05, depth: 0.1, length: 0.9, mass: 9,
      }),
    promises: [
      {
        name: "a block of its author's traits reaches down by its bedded part",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["threshold"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.02 - 0.05,
        within: 1e-9,
      },
    ],
  },
  "kerb-deep-step": {
    create: () =>
      AutoMovieArchetypeKerb.create({
        location: LOCATION, kind: "step", height: 0.15, depth: 1.2, length: 1.6, mass: 300,
      }),
    promises: [
      {
        name: "a step is as deep as its author says",
        read: { type: "extent", along: "z" },
        equals: 1.2,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(cone, {
    "traffic-cone-solid-tip": [
      { wall: 0.03 },
      "The cone stays open inside up to its tip.",
    ],
    "traffic-cone-collar-on-its-plate": [
      { collars: [{ below: 0.4, height: 0.1 }] },
      "The collars lie on the cone.",
    ],
  }),
  ...faultyCases(hydrant, {
    "fire-hydrant-nozzle-inside-its-barrel": [
      { pumperReach: 0.1 },
      "The pumper nozzle reaches out of the barrel.",
    ],
    "fire-hydrant-nut-wider-than-its-barrel": [{ nut: 0.3 }, "nut reaches"],
    "fire-hydrant-nozzle-in-the-ground": [
      { nozzleHeight: 0.04 },
      "below what carries the model",
    ],
  }),
  "lamp-post-base-as-high-as-its-shaft": {
    create: () =>
      AutoMovieArchetypeLampPost.create({
        location: LOCATION, ...STREET_INPUTS.lampPost, height: 0.3, baseHeight: 0.3,
      }),
    faults: "The shaft rises out of its base.",
  },
  "kerb-above-the-road": {
    create: () =>
      AutoMovieArchetypeKerb.create({ location: LOCATION, kind: "kerb", height: 0.26 }),
    faults: "The kerb reaches down to the road.",
  },
};
