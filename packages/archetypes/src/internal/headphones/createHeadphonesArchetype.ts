import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HEADPHONES_UNITS } from "./HEADPHONES_UNITS";

type Dimension = AutoMovieArchetypeHeadphones.Dimension;
type Affordance = AutoMovieArchetypeHeadphones.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** Colours of the frame, the cup shells and the padding. */
const COLORS = { band: "#1d1f22", cup: "#2c2f36", pad: "#14161a" } as const;


/** The two sides, the wearer's left toward `+X`. */
const SIDES = [
  { side: "Left", sign: 1 },
  { side: "Right", sign: -1 },
] as const;

/**
 * Headphones standing on their cups. An arch slides up out of two arms that
 * stand on the cups, and each cup turns about its own arm.
 *
 * @todo Waits for a bar of the engine that bends along a curve (`bends` takes
 *   one straight, untapered strut). Then the arch widens over a head and its
 *   pads press on it.
 */
export function createHeadphonesArchetype(
  params: AutoMovieArchetypeHeadphones.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const width = quantity("width");
  const cupDiameter = quantity("cupDiameter");
  const cupDepth = quantity("cupDepth");
  const bandHeight = quantity("bandHeight");
  const band = quantity("bandThickness");
  const stretch = quantity("stretch");
  const cupRadius = scaled(0.5, cupDiameter);
  const padThickness = quantity("padThickness");
  const pad = scaled(0.5, padThickness);
  const crownPad = quantity("crownPad");
  const padX = sum(scaled(0.5, width), pad);
  const innerX = sum(scaled(0.5, width), padThickness);
  const outerX = sum(innerX, cupDepth);
  const armX = sum(innerX, scaled(0.5, cupDepth));
  const archY = sum(cupDiameter, scaled(2, stretch));
  const top = sum(cupDiameter, bandHeight);
  const arch = (from: number, to: number, segments: number) => ({
    center: { x: 0, y: archY },
    radii: { x: armX, y: difference(bandHeight, scaled(2, stretch)) },
    from,
    to,
    segments,
  });
  const parts: Node<IAutoMovieModelElement>[] = [
    {
      id: "band",
      shape: { type: "path", radius: band, points: [arch(0, 180, 24)] },
      color: COLORS.band,
    },
    {
      id: "crownPad",
      shape: {
        type: "path",
        radius: crownPad,
        points: [arch(60, 120, 8)],
      },
      color: COLORS.pad,
      surface: "fabric",
      // Authored, against the other parts: foam pads.
      density: 0.2,
    },
    ...SIDES.flatMap(({ side, sign }): Node<IAutoMovieModelElement>[] => [
      {
        id: `sleeve${side}`,
        shape: {
          type: "strut",
          radius: band,
          from: {
            part: null,
            offset: {
              x: scaled(sign, armX),
              y: difference(archY, scaled(1.25, stretch)),
            },
          },
          to: { part: null, offset: { x: scaled(sign, armX), y: archY } },
        },
        color: COLORS.band,
      },
      {
        id: `arm${side}`,
        shape: {
          type: "strut",
          radius: scaled(0.6, band),
          from: {
            part: null,
            offset: {
              x: scaled(sign, armX),
              y: difference(cupDiameter, band),
            },
          },
          to: { part: null, offset: { x: scaled(sign, armX), y: archY } },
        },
        color: "#8a8d91",
        surface: "steel",
      },
      {
        id: `cup${side}`,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.8, cupRadius) },
            { y: scaled(0.3, cupDepth), outer: cupRadius },
            { y: cupDepth, outer: cupRadius },
          ],
          segments: 32,
        },
        color: COLORS.cup,
      },
      {
        id: `cushion${side}`,
        shape:
          params.kind === "overEar"
            ? { type: "torus", radius: difference(cupRadius, pad), tube: pad }
            : {
                type: "cylinder",
                radius: difference(cupRadius, pad),
                height: padThickness,
              },
        color: COLORS.pad,
        surface: "fabric",
        // Authored, against the other parts: foam pads.
        density: 0.2,
      },
    ]),
  ];
  const connections = SIDES.flatMap(
    ({ side, sign }): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { x: scaled(sign, outerX), y: cupRadius },
          turn: { z: 90 * sign },
        },
        child: { part: `cup${side}` },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(sign, padX), y: cupRadius },
          turn: { z: 90 * sign },
        },
        child: { part: `cushion${side}` },
      },
    ],
  );
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = [
    {
      id: "headbandStretch",
      kind: "slider",
      at: {
        part: null,
        offset: { y: top },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: stretch,
      carries: ["band", "crownPad", "sleeveLeft", "sleeveRight"],
      rides: null,
    },
    ...SIDES.map(
      ({ side, sign }): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: side === "Left" ? "cupSwivel" : "cupSwivelRight",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: scaled(sign, armX), y: cupDiameter },
          facing: {
            out: { x: 0, y: -sign, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        ...(side === "Left"
          ? { travel: quantity("swivel") }
          : { follows: { type: "ratio", id: "cupSwivel", ratio: 1 } }),
        carries: [`cup${side}`, `cushion${side}`],
        rides: null,
      }),
    ),
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "headWear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: difference(top, crownPad) },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      rides: "headbandStretch",
    },
    {
      // The band lies behind the neck there, so the neck runs along the front.
      id: "neckWear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: cupDiameter },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "headband",
      kind: "handle",
      symmetry: "half",
      at: {
        part: null,
        offset: { y: top },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "power",
      aperture: scaled(2, crownPad),
      length: armX,
      rides: "headbandStretch",
    },
    ...SIDES.flatMap(
      ({ side, sign }): Node<IAutoMovieModelSite<Affordance>>[] => [
        {
          id: side === "Left" ? "leftCup" : "rightCup",
          kind: "handle",
          symmetry: "half",
          at: {
            part: `cup${side}`,
            axes: "model",
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          grip: "precision",
          aperture: cupDiameter,
          length: cupRadius,
        },
        {
          id: side === "Left" ? "leftEarSeat" : "rightEarSeat",
          kind: "socket",
          at: {
            part: `cushion${side}`,
            axes: "model",
            offset: { x: scaled(-sign, pad) },
            facing: {
              out: { x: -sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
        },
      ],
    ),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "headphones",
    name: "headphones",
    draw: {
      family: "headphones",
      units: HEADPHONES_UNITS,
      seed,
      fixed: params,
      limits: {
        ...authoredLimits(HEADPHONES_UNITS, {
          width: "The pads leave room for a head between them.",
          cupDiameter: "A cup has a diameter.",
          cupDepth: "A cup has a depth.",
          bandHeight: "The band rises over a head.",
          bandThickness: "The band has a thickness.",
          stretch: "The band slides out of its arms.",
          mass: "Headphones have a weight.",
        }),
        swivel: {
          required: true,
          minimum: 0,
          maximum: 90,
          open: "minimum",
          unit: "degrees",
          source: "A quarter turn lays a cup flat.",
        },
        ...statedLimits<Dimension>(params, HEADPHONES_UNITS, {
          padThickness: "An ear pad has a thickness.",
          crownPad: "The band's padding has a radius.",
        }),
      },
      laws: openLaws<Dimension>(params, {
        padThickness: scaled(0.25, cupDiameter),
        crownPad: scaled(1.5, band),
      }),
      // Each row orders the widths of one stack or divides one height.
      constraints: [
        {
          terms: {
            cupDiameter: 1,
            padThickness: params.kind === "overEar" ? -2 : -1,
          },
          minimum: 0,
          reason: "A pad lies round within its cup's edge.",
        },
        {
          terms: { cupDepth: 1, bandThickness: -2 },
          minimum: 0,
          reason: "The band is no thicker than a cup is deep.",
        },
        {
          terms: { bandHeight: 1, stretch: -2, crownPad: -2 },
          minimum: 0,
          reason: "The arch rises above the arms by more than its padding.",
        },
      ],
    },
    relations: [
      {
        type: "apart",
        things: ["cupLeft", "cushionLeft"],
        from: ["cupRight", "cushionRight"],
      },
    ],
    parts,
    connections,
    joints,
    sites: touching(sites),
    stands: true,
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
