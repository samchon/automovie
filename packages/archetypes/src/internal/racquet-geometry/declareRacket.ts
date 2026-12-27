import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RACQUET_COLORS } from "./RACQUET_COLORS";

/**
 * Number of samples around each oval, with stations on both axes.
 */
const TENNIS_RACKET_HEAD_RIM_STATIONS: number = 32;

/** Facets around a padel racket's head outline. */
const RACKET_PADEL_RIM_SEGMENTS: number = 20;

type Affordance = AutoMovieArchetypeRacket.Affordance;
type Dimension = AutoMovieArchetypeRacket.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Outline = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  Dimension
>[];

/** How a racket is built, as its sport or its author has it. */
interface IRacketTraits {
  readonly name: string;
  readonly build: AutoMovieArchetypeRacket.Build;

  /** How the head joins the handle; none where a blade runs into it. */
  readonly throat: AutoMovieArchetypeRacket.Throat | undefined;

  /** Strings along and across a strung head. */
  readonly mains: number;
  readonly crosses: number;

  /** Holes from the middle of a core to its outermost one. */
  readonly holeRings: number;

  /** Facets around the handle. */
  readonly flats: number;

  /** What the ball sounds on. */
  readonly acoustic: "plastic" | "wood";
}

const SEGMENTS: number = TENNIS_RACKET_HEAD_RIM_STATIONS;

/**
 * A handle from the butt, a throat where the head stands off it, and the head:
 * strings across an oval frame, a blade between two rubbers, or a pierced core.
 * Every part is drawn, has its share of the weight and meets the ball itself.
 *
 * @param draw The sizes.
 * @param params The scene id and the place.
 * @param traits How the racket is built.
 */
export function declareRacket(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeRacket.IParams,
  traits: IRacketTraits,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { build, throat } = traits;
  const colors = { ...RACQUET_COLORS.racket, ...params.colors };
  const headWidth = quantity<Dimension>("headWidth");
  const headLength = quantity<Dimension>("headLength");
  const handleLength = quantity<Dimension>("handleLength");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const thickness = quantity<Dimension>("thickness");
  const rimWidth = quantity<Dimension>("rimWidth");
  const neckRadius = quantity<Dimension>("neckRadius");
  const shoulder = quantity<Dimension>("shoulderAngle");
  const gauge = quantity<Dimension>("stringGauge");
  const rubber = quantity<Dimension>("rubberThickness");
  const pitch = quantity<Dimension>("holePitch");
  const hole = scaled(0.5, quantity<Dimension>("holeDiameter"));
  const gripRadius = scaled(0.5, gripDiameter);
  const center = { x: 0, y: 0 };
  const radii = { x: scaled(0.5, headWidth), y: scaled(0.5, headLength) };
  const bottom = scaled(-1, radii.y);
  /** The head's centre above the butt. */
  const middle = difference(quantity<Dimension>("length"), radii.y);
  /** The handle's end, seen from the head's centre. */
  const foot = difference(handleLength, middle);

  /** The oval from one shoulder over the top to the other. */
  const crown = {
    center,
    radii,
    from: difference(shoulder, 90),
    to: difference(270, shoulder),
    segments: (3 * SEGMENTS) / 4,
  };
  const oval = {
    center,
    radii,
    from: 0,
    to: 360,
    segments: build === "core" ? RACKET_PADEL_RIM_SEGMENTS : SEGMENTS,
  };
  const opening = {
    center,
    radii: {
      x: difference(radii.x, rimWidth),
      y: difference(radii.y, rimWidth),
    },
    from: 0,
    to: 360,
    segments: SEGMENTS,
  };
  /** The arms of a split throat run from the shoulders to a neck on the handle. */
  const armed: Outline = [
    crown,
    { x: scaled(-1, neckRadius), y: foot },
    { x: neckRadius, y: foot },
  ];
  const fork = sum(foot, scaled(2, rimWidth));
  const gap: Outline = [
    {
      center: { x: 0, y: scaled(-0.5, rimWidth) },
      radii,
      from: difference(270, scaled(0.5, shoulder)),
      to: sum(270, scaled(0.5, shoulder)),
      segments: SEGMENTS / 8,
    },
    { x: scaled(0.5, neckRadius), y: fork },
    { x: scaled(-0.5, neckRadius), y: fork },
  ];
  const body: Outline = throat === "split" ? armed : [oval];
  const gaps: Outline[] = throat === "split" ? [gap] : [];

  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "handle",
      color: colors.handle,
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: gripRadius },
          { y: handleLength, outer: gripRadius },
        ],
        segments: traits.flats,
        radii: "face",
      },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    { parent: { part: null }, child: { part: "handle" } },
    {
      parent: { part: null, offset: { y: middle } },
      child: { part: "head" },
    },
  ];
  if (throat === "shaft")
    parts.push({
      id: "throat",
      color: colors.throat,
      shape: {
        type: "strut",
        radius: neckRadius,
        from: { part: "handle", align: { y: "max" } },
        // Its round end closes on the oval, which curves away from it.
        to: {
          part: "head",
          offset: {
            y: sum(
              bottom,
              build === "strung" ? scaled(0.5, rimWidth) : neckRadius,
            ),
          },
        },
      },
    });
  switch (build) {
    case "strung":
      parts.push(
        {
          id: "head",
          color: colors.frame,
          shape: {
            type: "extrusion",
            outer: body,
            holes: [[opening], ...gaps],
            depth: thickness,
          },
        },
        {
          id: "strings",
          color: colors.strings,
          shape: {
            type: "pattern",
            rule: {
              type: "strings",
              width: gauge,
              depth: gauge,
              panel: { outline: [opening] },
              // Each family has one gap more than it has strings, for its last string to the rim.
              families: [
                { along: { x: 0, y: 1 }, gaps: traits.mains + 1, offset: scaled(-0.5, gauge) },
                { along: { x: 1, y: 0 }, gaps: traits.crosses + 1, offset: scaled(0.5, gauge) },
              ],
            },
          },
        },
      );
      connections.push({
        parent: { part: "head" },
        child: { part: "strings" },
      });
      break;
    case "blade": {
      const wood = difference(thickness, scaled(2, rubber));
      parts.push({
        id: "head",
        color: colors.blade,
        shape: {
          type: "extrusion",
          outer: [
            crown,
            { x: scaled(-1, gripRadius), y: bottom },
            { x: gripRadius, y: bottom },
          ],
          depth: wood,
        },
      });
      for (const [id, side, color] of [
        ["frontRubber", 0.5, colors.frontRubber],
        ["backRubber", -0.5, colors.backRubber],
      ] as const) {
        parts.push({
          id,
          color,
          shape: { type: "extrusion", outer: [crown], depth: rubber },
        });
        connections.push({
          parent: {
            part: "head",
            offset: { z: scaled(side, sum(wood, rubber)) },
          },
          child: { part: id },
        });
      }
      break;
    }
    case "core": {
      const { holeRings } = traits;
      const holes: Outline[] = [];
      for (let across: number = -holeRings; across <= holeRings; ++across)
        for (let along: number = -holeRings; along <= holeRings; ++along)
          if (across * across + along * along <= holeRings * holeRings)
            holes.push([
              {
                center: { x: scaled(across, pitch), y: scaled(along, pitch) },
                radii: { x: hole, y: hole },
                from: 0,
                to: 360,
                segments: 8,
              },
            ]);
      parts.push({
        id: "head",
        color: colors.core,
        shape: {
          type: "extrusion",
          outer: body,
          holes: [...gaps, ...holes],
          depth: thickness,
        },
      });
      break;
    }
  }

  const arm: Node<IAutoMovieModelSite<Affordance>>[] =
    throat === "split"
      ? [
          {
            id: "throat",
            symmetry: "none",
            at: {
              part: "head",
              limb: {
                hole: build === "strung" ? 1 : 0,
                side: "x-min",
                face: "z-min",
              },
            },
            // One arm, from the neck to the shoulder where the oval begins, as
            // a round bar of its mean thickness.
            surface: {
              type: "span",
              length: {
                between: [
                  {
                    part: null,
                    offset: { x: scaled(-1, neckRadius), y: handleLength },
                  },
                  {
                    part: "head",
                    cast: {
                      from: {
                        part: null,
                        offset: { x: scaled(-1, headWidth), y: middle },
                        turn: { z: scaled(-1, shoulder) },
                        reach: { y: bottom },
                      },
                      toward: { x: 1, y: 0, z: 0 },
                    },
                  },
                ],
              },
              radius: scaled(0.25, sum(rimWidth, thickness)),
            },
          },
        ]
      : [];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "racket",
    name: traits.name,
    draw,
    parts,
    fits: throat === "shaft"
      ? [{ parts: ["throat", "head"], depth: build === "strung" ? scaled(0.5, rimWidth) : neckRadius }]
      : [],
    connections,
    sites: touching([
      ...arm,
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          align: { x: "center", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: gripDiameter,
        length: handleLength,
      },
      {
        id: "face",
        // The cross strings stand before the mains, a gauge ahead of the middle.
        at: {
          part: "head",
          offset: {
            z: build === "strung" ? gauge : scaled(0.5, thickness),
          },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: headWidth,
        depth: headLength,
      },
      {
        id: "sweetSpot",
        at: { part: "head" },
      },
    ]),
    relations: [{ type: "apart", things: ["head"], from: ["handle"] }],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: traits.acoustic,
    },
  };
}
