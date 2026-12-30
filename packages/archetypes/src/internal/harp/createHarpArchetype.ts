import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { HARP_BUILD } from "./HARP_BUILD";
import { HARP_COLORS } from "./HARP_COLORS";
import { HARP_UNITS } from "./HARP_UNITS";
import { neckRise } from "./neckRise";

/**
 * A foot, a leaning hollow sound box, a pillar, a curved neck and its row of
 * strings, which stand on the soundboard and pass the neck at its side to the
 * pins they are tuned by.
 */
export function createHarpArchetype(
  params: AutoMovieArchetypeHarp.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHarp.Affordance, Dimension> {
  const { location, id, build: stated, colors: own, ...fixed } = params;
  const colors = { ...HARP_COLORS, ...own };
  const build: AutoMovieArchetypeHarp.IBuild = { ...HARP_BUILD, ...stated };
  const { pitches, row, pins } = build;
  const height = quantity<Dimension>("height");
  const depth = quantity<Dimension>("depth");
  const shoulderHeight = quantity<Dimension>("shoulderHeight");
  const footHeight = quantity<Dimension>("footHeight");
  const boxWidth = quantity<Dimension>("boxWidth");
  const boxThickness = quantity<Dimension>("boxThickness");
  const neckWidth = quantity<Dimension>("neckWidth");
  const stringDiameter = quantity<Dimension>("stringDiameter");
  const neckEnd = sum<Dimension>(
    shoulderHeight,
    quantity<Dimension>("neckRise"),
  );
  const board = scaled<Dimension>(build.board, boxThickness);
  /** Middle of the soundboard and of the back from the box's, square to them. */
  const face = scaled<Dimension>(0.5, difference(boxThickness, board));
  const flank = scaled<Dimension>(0.5, difference(boxWidth, board));
  const cavity = difference<Dimension>(boxThickness, scaled(2, board));
  /** The strings hang in the harp's middle, and the neck stands beside them. */
  const neckX = scaled<Dimension>(difference<Dimension>(-0.5, pins.aside), neckWidth);
  const low = { y: footHeight, z: depth } as const;
  const high = { y: shoulderHeight } as const;
  /**
   * A point of the box off the middle of one of its ends: out of the soundboard,
   * toward `+X` and in from the end.
   */
  const corner = (
    end: "low" | "high",
    out: Bind,
    side: Bind,
    inward: Bind = 0,
  ): Anchor => ({
    part: null,
    offset: end === "low" ? low : high,
    facing: {
      out: { x: 0, y: 1, z: 1 },
      along: { to: { part: null, offset: end === "low" ? high : low } },
    },
    reach: { x: inward, y: out, z: end === "low" ? side : scaled(-1, side) },
  });
  const plank = (
    part: string,
    width: Bind,
    thick: Bind,
    from: Anchor,
    to: Anchor,
    color: string,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: part,
    color,
    shape: { type: "strut", section: { width, depth: thick }, from, to },
  });
  const along = (
    part: string,
    width: Bind,
    thick: Bind,
    out: Bind,
    side: Bind,
    color: string,
  ) =>
    plank(
      part,
      width,
      thick,
      corner("low", out, side),
      corner("high", out, side),
      color,
    );
  const end = (part: string, which: "low" | "high") =>
    plank(
      part,
      difference(boxWidth, scaled(2, board)),
      cavity,
      corner(which, 0, 0),
      corner(which, 0, 0, board),
      colors.frame,
    );
  /** The neck's bends from the pillar to the sound box, over a straight line. */
  const bends = [{ at: 0, rise: 0 }, ...build.neck, { at: 1, rise: 0 }];
  /** The neck's middle a share of the way from the pillar to the sound box. */
  const course = (at: Bind): { y: Bind; z: Bind } => ({
    y: sum(
      sum(scaled(difference<Dimension>(1, at), height), scaled(at, neckEnd)),
      scaled(neckRise(bends, at), depth),
    ),
    z: scaled(difference<Dimension>(1, at), depth),
  });
  /** One edge of the neck's outline, half its width off its middle. */
  const edge = (side: 0.5 | -0.5) =>
    bends.map(({ at }) => {
      const { y, z } = course(at);
      return {
        x: z,
        y: sum<Dimension>(y, scaled(scaled<Dimension>(side, build.neckHeight), neckWidth)),
      };
    });
  /** The middle of a string's pin, `aside` of the neck's own middle. */
  const rank = (index: number): Bind =>
    quotient<Dimension>(index, { operator: "max", left: 1, right: difference<Dimension>(pitches.length, 1) });
  const pin = (index: number, aside: Bind = scaled(-1, neckX)): Anchor => {
    return {
      part: null,
      offset: {
        x: sum<Dimension>(neckX, aside),
        ...course(sum(row.from, scaled(difference<Dimension>(row.to, row.from), rank(index)))),
      },
    };
  };
  const strings = pitches.map((pitch, index) => ({
    id: `string${pitch}` as const,
    turn: `pin${pitch}` as const,
    index,
    diameter: scaled<Dimension>(
      difference<Dimension>(1, scaled(difference<Dimension>(1, build.highest), rank(index))),
      stringDiameter,
    ),
  }));
  const ids = strings.map((string) => string.id);
  return {
    type: "model",
    location,
    id: id ?? "harp",
    name: "harp",
    draw: {
      family: "harp",
      units: HARP_UNITS,
      seed,
      fixed,
      limits: authoredLimits(HARP_UNITS, {
        height: "The pillar stands in front of the strings.",
        depth: "The strings stand side by side.",
        shoulderHeight: "The box leans on a shoulder.",
        neckRise: "The shortest string has a length.",
        footHeight: "The harp stands on a foot.",
        boxWidth: "The box is hollow wood.",
        boxThickness: "The box is hollow wood.",
        pillarDiameter: "The pillar bears the strings' pull.",
        neckWidth: "The neck holds the pins.",
        stringDiameter: "A string is round.",
        mass: "The harp weighs something.",
      }),
      constraints: [
        {
          terms: { height: 1, shoulderHeight: -1, neckRise: -1 },
          minimum: 0,
          reason: "The neck does not climb toward the player.",
        },
        {
          terms: { shoulderHeight: 1, footHeight: -1 },
          minimum: 0,
          reason: "The box rises from its foot.",
        },
      ],
    },
    parts: [
      boxPart<Dimension>("foot", boxWidth, footHeight, depth, colors.frame),
      along("soundBoard", boxWidth, board, face, 0, colors.soundboard),
      along("boxBack", boxWidth, board, scaled(-1, face), 0, colors.frame),
      along("boxRight", board, cavity, 0, flank, colors.frame),
      along("boxLeft", board, cavity, 0, scaled(-1, flank), colors.frame),
      end("boxFoot", "low"),
      end("boxTop", "high"),
      rodPart<Dimension>(
        "pillar",
        scaled(0.5, quantity<Dimension>("pillarDiameter")),
        { y: footHeight, z: depth },
        { y: height, z: depth },
        colors.frame,
        false,
      ),
      {
        id: "neck",
        color: colors.frame,
        shape: {
          type: "extrusion",
          outer: [...edge(0.5), ...edge(-0.5).reverse()],
          depth: neckWidth,
        },
      },
      plank(
        "neckBlock",
        neckWidth,
        neckWidth,
        { part: null, offset: { y: shoulderHeight } },
        { part: null, offset: { y: neckEnd } },
        colors.frame,
      ),
      ...strings.flatMap((
        string,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[] => [
        {
          id: string.id,
          color: colors.strings,
          shape: {
            type: "strut",
            radius: scaled<Dimension>(0.5, string.diameter),
            // Each string hangs plumb from its pin to the soundboard.
            from: {
              part: "soundBoard",
              cast: { from: pin(string.index), toward: { x: 0, y: -1, z: 0 } },
            },
            to: pin(string.index),
          },
        },
        {
          id: `${string.id}Pin`,
          color: colors.pins,
          shape: {
            type: "strut",
            radius: scaled<Dimension>(scaled<Dimension>(0.5, pins.thick), neckWidth),
            from: pin(string.index, scaled(difference<Dimension>(-0.5, pins.out), neckWidth)),
            to: pin(string.index, scaled(sum<Dimension>(sum<Dimension>(0.5, pins.aside), pins.past), neckWidth)),
          },
        },
      ]),
    ],
    connections: [
      placeAt<Dimension>(
        "foot",
        { z: sum<Dimension>(depth, boxThickness) },
        { y: "min", z: "max" },
      ),
      {
        // Its outline lies in the plane of the strings, `+X` toward the pillar.
        parent: { part: null, offset: { x: neckX }, turn: { y: -90 } },
        child: { part: "neck" },
      },
    ],
    joints: touching(strings.map(
      (string): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelJoint<AutoMovieArchetypeHarp.Affordance>,
        Dimension
      > => ({
        // A crank without a travel turns on without an end.
        id: string.turn,
        kind: "hinge",
        endless: true,
        at: {
          ...pin(string.index, 0),
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        radius: scaled<Dimension>(scaled<Dimension>(0.5, pins.thick), neckWidth),
        carries: [`${string.id}Pin`],
        rides: null,
      }),
    )),
    relations: [
      { type: "apart", things: ids, from: ids },
      { type: "apart", things: ids, from: ["neck", "neckBlock", "pillar"] },
    ],
    fits: [
      {
        parts: ["foot", "soundBoard", "boxBack", "boxLeft", "boxRight", "boxFoot"],
        depth: scaled(0.5, boxThickness),
      },
      {
        parts: ["neckBlock", "soundBoard", "boxBack", "boxLeft", "boxRight", "boxTop"],
        depth: scaled(0.5, boxThickness),
      },
      { parts: ["neck", "neckBlock"], depth: scaled(difference<Dimension>(0.5, pins.aside), neckWidth) },
      {
        parts: ["neck", "pillar"],
        depth: {
          operator: "min",
          left: scaled(0.5, quantity<Dimension>("pillarDiameter")),
          right: scaled(0.5, neckWidth),
        },
      },
      ...strings.flatMap((string) => [
        { parts: [`${string.id}Pin`, "neck"], depth: scaled(scaled<Dimension>(0.5, pins.thick), neckWidth) },
        { parts: [string.id, `${string.id}Pin`], depth: scaled(0.5, string.diameter) },
        { parts: [string.id, "soundBoard"], depth: scaled(0.5, string.diameter) },
      ]),
    ],
    sites: touching([
      ...strings.map(
        (string) =>
          ({
            id: string.id,
            symmetry: "none",
            at: {
              part: string.id,
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
            },
            aperture: scaled<Dimension>(2, string.diameter),
            length: { part: string.id },
          }) as const,
      ),
      {
        id: "shoulder",
        materialPart: "boxTop",
        at: {
          part: null,
          offset: { y: shoulderHeight },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: boxWidth,
        depth: boxThickness,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}
type Dimension = AutoMovieArchetypeHarp.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
