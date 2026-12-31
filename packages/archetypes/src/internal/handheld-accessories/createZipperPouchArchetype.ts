import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeZipperPouch } from "../../models/props/container/AutoMovieArchetypeZipperPouch";
import { quotient } from "../authored-measures/quotient";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { ZIPPER_POUCH_COLORS } from "./ZIPPER_POUCH_COLORS";
import { ZIPPER_POUCH_LIPS } from "./ZIPPER_POUCH_LIPS";
import { ZIPPER_POUCH_SIZE } from "./ZIPPER_POUCH_SIZE";

type Dimension = AutoMovieArchetypeZipperPouch.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

const SIDES = [
  { sign: -1, lip: "lip", gap: "-", outer: "min", inner: "max" },
  { sign: 1, lip: "lip-", gap: "", outer: "max", inner: "min" },
] as const;

/** The seams the four side panels are sewn along: the mouth's edges and the base. */
const SEAMS = [
  "mouth--1",
  "mouth-1",
  "mouth-end--1",
  "mouth-end-1",
  "rest",
] as const;

/**
 * A pouch whose straight zipper opens a hollow interior. The four side panels
 * hang limp between the mouth and a stiffened base where their cloth was
 * measured.
 *
 * Eight stiff lips open one after the other behind the tab.
 */
export function createZipperPouchArchetype(
  params: AutoMovieArchetypeZipperPouch.IParams,
): IAutoMovieModelDeclaration<string, Dimension> {
  const colors = { ...ZIPPER_POUCH_COLORS, ...params.colors };
  const cloth = params.colors?.cloth === undefined
    ? {}
    : { color: params.colors.cloth };
  const WIDTH = quantity<Dimension>("width");
  const DEPTH = quantity<Dimension>("depth");
  const HEIGHT = quantity<Dimension>("height");
  const SKIN = quantity<Dimension>("skin");
  const TAB = quantity<Dimension>("tab");
  const TRAVEL = quantity<Dimension>("travel");
  const LIP = quantity<Dimension>("lip");
  // The tab lies forward of its stem, flush with the stem's far side, so that a
  // fingertip reaches its underside.
  const FORWARD = scaled<Dimension>(
    -0.5,
    difference<Dimension>(quantity("tabDepth"), quantity("stemDepth")),
  );
  // The closed tab stands half its run back of the middle.
  const START = scaled<Dimension>(-0.5, TRAVEL);
  // A stop stands half the run and half the tab out from the middle.
  const stop = scaled<Dimension>(0.5, sum<Dimension>(TRAVEL, TAB));
  const panel = sheetOf(params.sheet, "y", SEAMS);
  const size = (reason: string) => authoredLimit<Dimension>("m", reason);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "zipperPouch",
    name: "zipper pouch",
    draw: {
      family: "zipper-pouch",
      units: {
        width: "m",
        depth: "m",
        height: "m",
        skin: "m",
        seam: "m",
        tab: "m",
        tabRise: "m",
        tabThickness: "m",
        tabDepth: "m",
        stemDepth: "m",
        stopHeight: "m",
        stopDepth: "m",
        lipRun: "m",
        brace: "m",
        travel: "m",
        opening: "degrees",
        mass: "kg",
        lip: "m",
      },
      fixed: { ...ZIPPER_POUCH_SIZE, ...params.fixed },
      limits: {
        width: size("The pouch has a width."),
        depth: size("The pouch has a depth."),
        height: { ...size("The pouch is taller than its cloth is thick."), minimum: "skin" },
        skin: size("The cloth has a thickness."),
        seam: size("The mouth is sewn shut at both ends."),
        tab: size("The tab has a size."),
        tabRise: size("The tab stands over the mouth."),
        tabThickness: size("The tab has a thickness."),
        tabDepth: {
          ...size("The tab reaches forward of its stem."),
          minimum: "stemDepth",
        },
        stemDepth: size("The tab stands on a stem."),
        stopHeight: size("A stop stands on the mouth."),
        stopDepth: size("A stop lies across the mouth."),
        lipRun: size("A lip opens while the stem runs on."),
        brace: size("The brace lies beside the zipper."),
        travel: size("The tab runs along the mouth."),
        opening: {
          ...authoredLimit("degrees", "A lip swings up and not over."),
          maximum: 180,
          open: "both",
        },
        mass: authoredLimit("kg", "The pouch has a mass."),
      },
      // The mouth between its sewn ends, shared among the lips of a side.
      laws: {
        // Within the front lips, whatever the pouch's depth.
        brace: scaled(0.32, DEPTH),
        lip: scaled(
          quotient<never>(1, ZIPPER_POUCH_LIPS),
          difference<Dimension>(WIDTH, scaled(2, quantity("seam"))),
        ),
      },
      constraints: [
        {
          terms: { depth: 0.5, brace: -1 },
          minimum: 0,
          reason: "The brace lies on the mouth.",
        },
        {
          // A lip shorter than its cloth is thick would not close the mouth.
          terms: { lip: 1, skin: -1 },
          minimum: 0,
          reason: "The mouth lies between the two sewn ends.",
        },
        {
          // The width is the run, the tab and the two stops in one line.
          terms: { width: 1, travel: -1, tab: -1, skin: -2 },
          minimum: 0,
          reason: "The end stops stand on the pouch.",
        },
        {
          // The run less the tab spans the mouth between its sewn ends.
          terms: { travel: 1, tab: -1, width: -1, seam: 2 },
          minimum: 0,
          reason: "The slider passes the last lip.",
        },
      ],
    },
    parts: [
      {
        id: "bottom",
        shape: { type: "box", width: WIDTH, height: SKIN, depth: DEPTH },
        ...cloth,
      },
      ...SIDES.flatMap(({ sign }): Node<IAutoMovieModelElement>[] => [
        {
          id: `wall-${sign}`,
          shape: {
            type: "box",
            width: WIDTH,
            height: difference<Dimension>(HEIGHT, SKIN),
            depth: SKIN,
          },
          ...cloth,
          ...panel,
        },
        {
          id: `end-${sign}`,
          shape: {
            type: "box",
            width: SKIN,
            height: HEIGHT,
            depth: difference<Dimension>(DEPTH, scaled(2, SKIN)),
          },
          ...cloth,
          ...panel,
        },
        {
          id: `seam-end-${sign}`,
          shape: {
            type: "box",
            width: quantity<Dimension>("seam"),
            height: SKIN,
            depth: DEPTH,
          },
          ...cloth,
        },
        {
          id: `stop-${sign}`,
          shape: { type: "box", width: SKIN, height: quantity("stopHeight"), depth: quantity("stopDepth") },
          color: colors.metal,
        },
      ]),
      {
        id: "slider-stem",
        shape: {
          type: "box",
          width: TAB,
          height: quantity<Dimension>("tabRise"),
          depth: quantity("stemDepth"),
        },
        color: colors.metal,
      },
      {
        id: "tab",
        shape: {
          type: "box",
          width: TAB,
          height: quantity("tabThickness"),
          depth: quantity("tabDepth"),
        },
        color: colors.tab,
      },
      ...SIDES.map(
        ({ lip }): Node<IAutoMovieModelElement> => ({
          id: lip,
          shape: {
            type: "box",
            width: LIP,
            height: SKIN,
            depth: scaled(0.5, DEPTH),
          },
          ...cloth,
        }),
      ),
    ],
    // Four lips a side, one length apart, the first one back of the origin.
    repeats: SIDES.map(
      ({ sign, lip, gap, outer }): Node<IAutoMovieModelRepeat> => ({
        parts: [lip],
        at: { part: null, offset: { x: scaled(-1, LIP), y: HEIGHT } },
        course: { type: "line", along: "x", align: "min" },
        count: ZIPPER_POUCH_LIPS,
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
              turn: { z: scaled<never>(-90, sign) },
            },
            travel: quantity<Dimension>("opening"),
            carries: [lip],
            rides: null,
          },
        ],
        // The lip rests until the stem's trailing face reaches the lip's far
        // edge, a plane square to +X.
        couplings: [
          {
            type: "passing",
            id: "parting-lip-",
            leader: { of: "zipper" },
            follower: { of: "hinge-lip-" },
            point: { part: "slider-stem", align: { x: "min" } },
            plane: { part: lip, align: { x: "max" }, turn: { z: -90 } },
            over: quantity<Dimension>("lipRun"),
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
        ({ sign, outer, inner }): Node<IAutoMovieModelConnection>[] => [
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
              offset: { x: scaled(sign, stop), y: HEIGHT },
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
        parent: {
          part: "slider-stem",
          align: { y: "max" },
          offset: { z: FORWARD },
        },
        child: { part: "tab" },
      },
      ...SIDES.map(
        ({ lip, inner }): Node<IAutoMovieModelConnection> => ({
          parent: { part: null },
          child: {
            part: lip,
            align: { x: "max", y: "max", z: inner },
          },
        }),
      ),
    ],
    fits: [
      { parts: ["bottom", "wall--1", "wall-1", "end--1", "end-1"], depth: SKIN },
      { parts: ["end--1", "seam-end--1"], depth: SKIN },
      { parts: ["end-1", "seam-end-1"], depth: SKIN },
      {
        parts: ["slider-stem", "tab"],
        depth: scaled(0.5, quantity("tabThickness")),
      },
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
    sites: touching([
      // The mouth's edges and the base, where the side panels are sewn.
      ...SIDES.flatMap(
        ({ sign }): Node<IAutoMovieModelSite<string>>[] => [
          {
            id: `mouth-${sign}`,
            at: { part: `wall-${sign}`, align: { y: "max" } },
            width: WIDTH,
            depth: SKIN,
          },
          {
            id: `mouth-end-${sign}`,
            at: { part: `end-${sign}`, align: { y: "max" } },
            width: SKIN,
            depth: DEPTH,
          },
        ],
      ),
      {
        id: "rest",
        at: { part: "bottom", align: { y: "max" } },
        width: WIDTH,
        depth: DEPTH,
      },
      {
        id: "thumb",
        at: { part: "tab", align: { y: "max" }, offset: { z: FORWARD } },
      },
      {
        id: "index",
        at: {
          part: "tab",
          align: { y: "min" },
          offset: { z: FORWARD },
          turn: { x: 180 },
        },
      },
      {
        id: "brace",
        at: {
          part: null,
          offset: {
            x: difference<Dimension>(START, TAB),
            y: HEIGHT,
            z: scaled<Dimension>(-1, quantity("brace")),
          },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}
