import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { combine } from "../model-laws/combine";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

const WIDTH: number = 0.21;
const DEPTH: number = 0.1;
const HEIGHT: number = 0.12;
const SKIN: number = 0.002;

/** The tab's size along the zipper and its height above the pouch, metres. */
const TAB: number = 0.008;
const TAB_RISE: number = 0.009;

/** Where the closed tab stands and how far it runs, metres. */
const START: number = -0.09;
const TRAVEL: number = 0.18;

/** The length of a lip along the zipper, metres. */
const LIP: number = 0.039;

/** How far a lip swings up, degrees. */
const OPEN: number = 66;

const METAL: string = "#363638";

const SIDES = [
  { sign: -1, lip: "lip", gap: "-", outer: "min", inner: "max" },
  { sign: 1, lip: "lip-", gap: "", outer: "max", inner: "min" },
] as const;

/** How far the stem's trailing face runs past a lip's far edge before it is open. */
const LIP_OPENING: number = 0.02;

/** A fabric pouch whose straight zipper opens a hollow interior. */
export function createZipperPouchArchetype(
  params: AutoMovieArchetypeZipperPouch.IParams = {},
): AutoMovieArchetype<string, never> {
  // A stop stands half the run and the tab's size out from the middle.
  const stop: number = combine([0.5, TRAVEL], [0.5, TAB]);
  return readArchetypeOperation(
    AutoMovieArchetype.compile<string, never>({
      id: params.id,
      name: "zipper pouch",
      dimensions: {
        family: "zipper-pouch",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [
        {
          id: "bottom",
          shape: { type: "box", width: WIDTH, height: SKIN, depth: DEPTH },
        },
        ...SIDES.flatMap(({ sign }): IAutoMovieModelElement[] => [
          {
            id: `wall-${sign}`,
            shape: {
              type: "box",
              width: WIDTH,
              height: combine([1, HEIGHT], [-1, SKIN]),
              depth: SKIN,
            },
          },
          {
            id: `end-${sign}`,
            shape: {
              type: "box",
              width: SKIN,
              height: HEIGHT,
              depth: combine([1, DEPTH], [-2, SKIN]),
            },
          },
          {
            id: `seam-end-${sign}`,
            shape: { type: "box", width: 0.027, height: SKIN, depth: DEPTH },
          },
          {
            id: `stop-${sign}`,
            shape: { type: "box", width: SKIN, height: 0.003, depth: 0.012 },
            color: METAL,
          },
        ]),
        {
          id: "slider-stem",
          shape: { type: "box", width: TAB, height: TAB_RISE, depth: 0.004 },
          color: METAL,
        },
        {
          id: "tab",
          shape: { type: "box", width: TAB, height: 0.003, depth: 0.016 },
          color: "#707075",
        },
        ...SIDES.map(
          ({ lip }): IAutoMovieModelElement => ({
            id: lip,
            shape: {
              type: "box",
              width: LIP,
              height: SKIN,
              depth: combine([0.5, DEPTH]),
            },
          }),
        ),
      ],
      // Four lips a side, one length apart, the first one back of the origin.
      repeats: SIDES.map(
        ({ sign, lip, gap, outer }): IAutoMovieModelRepeat => ({
          parts: [lip],
          at: { part: null, offset: { x: -LIP, y: HEIGHT } },
          course: { type: "line", along: "x", align: "min" },
          count: 4,
          spacing: LIP,
          // The copies keep the names `lip-<index>-<sign>` and `hinge-lip-<index>-<sign>`.
          separator: gap,
          tail: `-${sign}`,
          contactTail: `-${sign}`,
          joints: [
            {
              id: "hinge-lip-",
              kind: "hinge",
              // About the underside, so the thickness swings away from the seam.
              at: {
                part: lip,
                align: { y: "min", z: outer },
                turn: { z: combine([-90, sign]) },
              },
              travel: OPEN,
              carries: [lip],
              rides: null,
              // The lip rests until the stem's trailing face reaches the lip's far
              // edge, a plane square to +X.
              follows: {
                type: "passing",
                id: "zipper",
                point: { part: "slider-stem", align: { x: "min" } },
                plane: {
                  part: lip,
                  align: { x: "max" },
                  turn: { z: -90 },
                },
                over: LIP_OPENING,
              },
            },
          ],
        }),
      ),
      connections: [
        {
          parent: { part: null },
          child: { part: "bottom", align: { y: "min" } },
        },
        ...SIDES.flatMap(
          ({ sign, outer, inner }): IAutoMovieModelConnection[] => [
            {
              parent: { part: "bottom", align: { y: "min", z: outer } },
              child: { part: `wall-${sign}`, align: { y: "min", z: outer } },
            },
            {
              parent: { part: "bottom", align: { x: outer, y: "min" } },
              child: { part: `end-${sign}`, align: { x: outer, y: "min" } },
            },
            {
              parent: { part: `end-${sign}`, align: { x: outer, y: "max" } },
              child: { part: `seam-end-${sign}`, align: { x: outer, y: "max" } },
            },
            {
              parent: {
                part: null,
                offset: { x: combine([sign, stop]), y: HEIGHT },
              },
              child: { part: `stop-${sign}`, align: { x: inner, y: "min" } },
            },
          ],
        ),
        {
          parent: { part: null, offset: { x: START, y: HEIGHT } },
          child: { part: "slider-stem", align: { y: "min" } },
        },
        {
          // Forward of the stem, so a fingertip reaches the tab's underside.
          parent: {
            part: "slider-stem",
            align: { y: "max" },
            offset: { z: -0.006 },
          },
          child: { part: "tab" },
        },
        ...SIDES.map(
          ({ lip, inner }): IAutoMovieModelConnection => ({
            parent: { part: null },
            child: {
              part: lip,
              align: { x: "max", y: "max", z: inner },
            },
          }),
        ),
      ],
      joints: [
        {
          id: "zipper",
          kind: "slider",
          // At the stem's foot on the seam.
          at: { part: "slider-stem", align: { y: "min" } },
          travel: TRAVEL,
          carries: ["slider-stem", "tab"],
          rides: null,
        },
      ],
      sites: [
        {
          id: "thumb",
          kind: "surface",
          at: { part: "tab", align: { y: "max" }, offset: { z: -0.006 } },
        },
        {
          id: "index",
          kind: "surface",
          at: {
            part: "tab",
            align: { y: "min" },
            offset: { z: -0.006 },
            turn: { x: 180 },
          },
        },
        {
          id: "brace",
          kind: "surface",
          at: {
            part: null,
            offset: {
              x: combine([1, START], [-1, 0.008]),
              y: HEIGHT,
              z: -0.032,
            },
          },
        },
      ],
      // The source gives dimensions, so the empty mass is a staging estimate.
      physics: { mass: 0.06, material: "fabric" },
    }),
  );
}
