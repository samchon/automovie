import { AutoMovieArchetypeCargoPod } from "../../templates/props/AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "../../templates/props/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "../../templates/props/AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "../../templates/props/AutoMovieArchetypeScenicBasket";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const SMALL = { width: 0.5, height: 0.4, depth: 0.3, mass: 1 };
const LARGE = { width: 0.9, height: 0.55, depth: 0.6, mass: 9 };

/** The model rests on the ground with the size and mass its author gave it. */
const SIZED: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  MASS_PROMISE,
  spanPromise("x", "width"),
  spanPromise("y", "height"),
  spanPromise("z", "depth"),
];

/** Nothing, or something, lies on the line between two points. */
function crosses(
  name: string,
  from: ArchetypePoint,
  to: ArchetypePoint,
  free: boolean,
): IArchetypePromise {
  return {
    name,
    read: { type: "crossings", from, to },
    ...(free ? { equals: 0 } : { least: 1 }),
  };
}

/** A point over the middle of the hollow's floor. */
const over = (y: number, x = 0, z = 0): ArchetypePoint => ({
  site: "inside",
  offset: { x, y, z },
});

const crate = (
  change: Partial<AutoMovieArchetypeMoldedCrate.IPartParams>,
) =>
  asPartCase(
    "case",
    AutoMovieArchetypeMoldedCrate.part({
      sizes: "specimen",
      width: 0.6,
      height: 0.4,
      depth: 0.35,
      kg: 2.5,
      ...change,
    }),
  );

/** What the scenic containers hold, and how their lids and hatches open. */
export const scenicContainerCases: Readonly<Record<string, IArchetypeCase>> = {
  "scenic-coil-basket-shut": {
    create: () =>
      AutoMovieArchetypeScenicBasket.part({ ...SMALL, kind: "coilBasket" }),
    promises: [
      ...SIZED,
      crosses("the basket is hollow up into its lid", over(0.005), { site: "lidGrip" }, true),
      crosses("the basket is hollow toward its side", over(0.05), over(0.05, 0.15), true),
      // Through the middle of a flat: two flats meet in a plane that holds the axis.
      crosses("a wall closes the basket's side", over(0.05, 0, 0.01), over(0.05, 0.3, 0.01), false),
    ],
  },
  "scenic-coil-basket-lid-up": {
    create: () =>
      AutoMovieArchetypeScenicBasket.part({ ...LARGE, kind: "coilBasket" }),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      {
        name: "the raised lid's lip is clear of the mouth",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { parts: ["lid-lip"], align: { y: "min" } },
          along: "y",
        },
        least: 0.001,
      },
    ],
  },
  "scenic-coil-basket-own-build": {
    create: () =>
      AutoMovieArchetypeScenicBasket.part({
        ...LARGE,
        kind: "coilBasket",
        build: { lid: 0.1, foot: 0.3, coils: 5, wall: 0.1 },
      }),
    promises: [
      ...SIZED,
      {
        name: "the lid is as low as its author made it",
        read: { type: "extent", parts: ["lid", "lid-wall"], along: "y" },
        equals: { read: { type: "dimension", id: "height" }, times: 0.1 },
      },
    ],
  },
  "scenic-fish-basket-own-build": {
    create: () =>
      AutoMovieArchetypeScenicBasket.part({
        ...LARGE,
        kind: "woodenFishBasket",
        build: { floorWidth: 0.8, floor: 0.05 },
      }),
    promises: [
      ...SIZED,
      crosses("the fish basket is open above", over(0.005), over(1), true),
      {
        name: "the floor is as thick as its author made it",
        read: { type: "extent", parts: ["floor"], along: "y" },
        equals: { read: { type: "dimension", id: "height" }, times: 0.05 },
      },
    ],
  },
  "scenic-plank-coffer-shut": {
    create: () => AutoMovieArchetypePlankCoffer.part(LARGE),
    promises: [
      ...SIZED,
      crosses("the shut lid covers the hollow", over(0.005), over(1), false),
      crosses("the coffer is hollow below its lid", over(0.005), over(0.3), true),
      crosses("the coffer is hollow toward its side", over(0.1), over(0.1, 0.35), true),
    ],
  },
  "scenic-plank-coffer-open": {
    create: () => AutoMovieArchetypePlankCoffer.part(SMALL),
    state: travelEndState("lid"),
    promises: [
      travelPromise("lid"),
      crosses("the raised lid leaves the hollow open", over(0.005), over(1), true),
      {
        name: "the raised lid stands behind the chest's back",
        read: {
          type: "distance",
          from: { parts: ["lid"], align: { z: "max" } },
          to: { parts: ["plank-rear-2"], align: { z: "min" } },
          along: "z",
        },
        least: 0,
      },
    ],
  },
  "scenic-plank-coffer-own-build": {
    create: () =>
      asPartCase(
        "case",
        AutoMovieArchetypePlankCoffer.part({
          width: SMALL.width,
          height: SMALL.height,
          depth: SMALL.depth,
          kg: SMALL.mass,
          build: { courses: 2, lid: 0.08, opening: 90 },
        }),
      ),
    promises: [
      ...SIZED,
      {
        name: "two courses reach the lower lid",
        read: { type: "extent", parts: ["plank-0", "plank-1"], along: "y" },
        equals: { read: { type: "dimension", id: "height" }, times: 0.92 },
      },
    ],
  },
  "scenic-cargo-pod-shut": {
    create: () => AutoMovieArchetypeCargoPod.part(LARGE),
    promises: [
      ...SIZED,
      crosses("the hold is empty up to its roof", over(0.005), over(0.4), true),
      // Beside the ridge, whose two facets meet in a plane that holds the axis.
      crosses("the shut hatch closes the hold", over(0.2, 0.02), over(0.2, 0.02, 1), false),
    ],
  },
  "scenic-cargo-pod-open": {
    create: () => AutoMovieArchetypeCargoPod.part(SMALL),
    state: travelEndState("hatch"),
    promises: [
      travelPromise("hatch"),
      crosses("the open hatch leaves the hold's front free", over(0.15), over(0.15, 0, 1), true),
      crosses("the shell still closes the hold's rear", over(0.15, 0.02), over(0.15, 0.02, -1), false),
      {
        name: "the grip swings ahead of the pod",
        read: {
          type: "distance",
          from: { parts: ["shell"], align: { z: "max" } },
          to: { site: "grip" },
          along: "z",
        },
        least: 0.05,
      },
    ],
  },
  "scenic-molded-crate-specimen": {
    create: () => crate({ handHolds: true }),
    promises: [
      ...SIZED,
      ...(["frontLeftGrip", "rearRightGrip"] as const).flatMap((site) => [
        crosses(
          `the side wall is open under the ${site} grip`,
          { site, offset: { y: 0.03, z: -0.05 } },
          { site, offset: { y: 0.03, z: 0.05 } },
          true,
        ),
        crosses(
          `a sill closes the ${site} opening below`,
          { site, offset: { y: 0.058, z: -0.05 } },
          { site, offset: { y: 0.058, z: 0.05 } },
          false,
        ),
      ]),
    ],
  },
  "scenic-molded-crate-own-build": {
    create: () => crate({ build: { floor: 0.05, ribs: 9, sideRibs: 6 } }),
    promises: [
      ...SIZED,
      {
        name: "the floor is as thin as its author made it",
        read: { type: "extent", parts: ["floor"], along: "y" },
        equals: { read: { type: "dimension", id: "height" }, times: 0.05 },
      },
    ],
  },
  ...faultyCases(crate, {
    "scenic-molded-crate-without-a-height": [
      { height: undefined },
      "The specimen has a height.",
    ],
    "scenic-molded-crate-too-low-for-hands": [
      { handHolds: true, height: 0.06 },
      "The hand holds open the side walls above the floor.",
    ],
    "scenic-molded-crate-too-short-for-two-hands": [
      { handHolds: true, depth: 0.25 },
      "Two hands fit side by side under a side rim.",
    ],
  }),
};
