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
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { bentByShare } from "../bending-parts/bentByShare";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import { HEADPHONES_BUILD } from "./HEADPHONES_BUILD";
import { HEADPHONES_COLORS } from "./HEADPHONES_COLORS";
import { HEADPHONES_UNITS } from "./HEADPHONES_UNITS";

type Dimension = AutoMovieArchetypeHeadphones.Dimension;
type Affordance = AutoMovieArchetypeHeadphones.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** The pads of each kind whose author states none. */
const PADS: Readonly<
  Record<
    AutoMovieArchetypeHeadphones.Kind,
    NonNullable<AutoMovieArchetypeHeadphones.IParams["pads"]>
  >
> = { overEar: "ring", onEar: "flat" };

/** The two sides, the wearer's left toward `+X`. */
const SIDES = [
  { side: "Left", sign: 1 },
  { side: "Right", sign: -1 },
] as const;

/**
 * Headphones standing on their cups. An arch slides up out of two arms that
 * stand on the cups, and each cup turns about its own arm.
 *
 * With its `spread` stated the arch widens evenly from its top, by the channel
 * `spread`, and carries the arms with their cups on its two ends. The arms then slide
 * down out of it in place of the arch going up. Without it the arch is stiff.
 */
export function createHeadphonesArchetype(
  params: AutoMovieArchetypeHeadphones.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    spread,
    build: made,
    colors,
    pads = PADS[params.kind],
    ...sizes
  } = params;
  const build = { ...HEADPHONES_BUILD, ...made };
  const painted = { ...HEADPHONES_COLORS, ...colors };
  const springy: boolean = spread !== undefined;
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
  const halfCrown = scaled<never>(0.5, build.crown);
  const arch = (from: IAutoMovieModelDeclaration.IExpression<never>, to: IAutoMovieModelDeclaration.IExpression<never>, segments: number) => ({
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
      color: painted.band,
    },
    {
      id: "crownPad",
      shape: {
        type: "path",
        radius: crownPad,
        points: [arch(difference<never>(90, halfCrown), sum<never>(90, halfCrown), 8)],
      },
      color: painted.pad,
      surface: "fabric",
      density: build.foam,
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
              y: difference(archY, scaled(build.sleeve, stretch)),
            },
          },
          to: { part: null, offset: { x: scaled(sign, armX), y: archY } },
        },
        color: painted.band,
      },
      {
        id: `arm${side}`,
        shape: {
          type: "strut",
          radius: scaled(build.arm, band),
          from: {
            part: null,
            offset: {
              x: scaled(sign, armX),
              y: difference(cupDiameter, band),
            },
          },
          to: { part: null, offset: { x: scaled(sign, armX), y: archY } },
        },
        color: painted.arm,
        surface: "steel",
      },
      {
        id: `cup${side}`,
        shape: {
          type: "tube",
          stations: build.shell.map((row) => ({
            y: scaled(row.at, cupDepth),
            outer: scaled(row.radius, cupRadius),
          })),
        },
        color: painted.cup,
      },
      {
        id: `cushion${side}`,
        shape:
          pads === "ring"
            ? { type: "torus", radius: difference(cupRadius, pad), tube: pad }
            : {
                type: "cylinder",
                radius: difference(cupRadius, pad),
                height: padThickness,
              },
        color: painted.pad,
        surface: "fabric",
        density: build.foam,
      },
    ]),
  ];
  const connections = SIDES.flatMap(
    ({ side, sign }): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { x: scaled(sign, outerX), y: cupRadius },
          turn: { z: scaled<never>(90, sign) },
        },
        child: { part: `cup${side}` },
      },
      {
        parent: {
          part: null,
          offset: { x: scaled(sign, padX), y: cupRadius },
          turn: { z: scaled<never>(90, sign) },
        },
        child: { part: `cushion${side}` },
      },
    ],
  );
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = [
    ...(springy
      ? SIDES.map(
          ({ side }): Node<IAutoMovieModelJoint<Affordance>> => ({
            id: side === "Left" ? "headbandStretch" : "headbandStretchRight",
            kind: "slider",
            at: {
              part: "band",
              station: { arc: 0, angle: side === "Left" ? 0 : 180 },
              axes: "model",
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
            },
            ...(side === "Left" ? { travel: stretch } : {}),
            carries: [`arm${side}`],
          }),
        )
      : [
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
          } as const,
        ]),
    ...SIDES.map(
      ({ side, sign }): Node<IAutoMovieModelJoint<Affordance>> => ({
        id: side === "Left" ? "cupSwivel" : "cupSwivelRight",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: scaled(sign, armX), y: cupDiameter },
          facing: {
            out: { x: 0, y: scaled<never>(-1, sign), z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        ...(side === "Left" ? { travel: quantity("swivel") } : {}),
        carries: [`cup${side}`, `cushion${side}`],
        rides: !springy
          ? null
          : side === "Left"
            ? "headbandStretch"
            : "headbandStretchRight",
      }),
    ),
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "headWear",
      at: {
        part: null,
        offset: { y: difference(top, crownPad) },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      rides: springy ? null : "headbandStretch",
    },
    {
      // The band lies behind the neck there, so the neck runs along the front.
      id: "neckWear",
      at: {
        part: null,
        offset: { y: cupDiameter },
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "headband",
      symmetry: "half",
      at: {
        part: null,
        offset: { y: top },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: scaled(2, crownPad),
      length: armX,
      rides: springy ? null : "headbandStretch",
    },
    ...SIDES.flatMap(
      ({ side, sign }): Node<IAutoMovieModelSite<Affordance>>[] => [
        {
          id: side === "Left" ? "leftCup" : "rightCup",
          symmetry: "half",
          at: {
            part: `cup${side}`,
            axes: "model",
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          aperture: cupDiameter,
          length: cupRadius,
        },
        {
          id: side === "Left" ? "leftEarSeat" : "rightEarSeat",
          at: {
            part: `cushion${side}`,
            axes: "model",
            offset: { x: scaled(scaled<never>(-1, sign), pad) },
            facing: {
              out: { x: scaled<never>(-1, sign), y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
        },
      ],
    ),
  ];
  const bent = bentByShare<Dimension>({
    name: "spread",
    part: "band",
    about: { x: 0, y: 0, z: 1 },
    stop: spread === undefined ? undefined : {
      point: { part: "cushionLeft", axes: "model", offset: { x: scaled(-1, pad) } },
      plane: {
        part: null,
        offset: { x: sum(scaled(0.5, width), spread) },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
    },
    length: scaled(2, bandHeight),
    held: 0.5,
    carries: ["crownPad", "sleeveLeft", "sleeveRight"],
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "headphones",
    name: "headphones",
    draw: {
      family: "headphones",
      units: HEADPHONES_UNITS,
      seed,
      fixed: sizes,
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
        ...authoredLimits<Dimension>(HEADPHONES_UNITS, {
          padThickness: "An ear pad has a thickness.",
          crownPad: "The band's padding has a radius.",
        }),
      },
      // Estimates, which stand until the author states the sizes.
      laws: {
        padThickness: scaled(0.25, cupDiameter),
        crownPad: scaled(1.5, band),
      },
      // Each row orders the widths of one stack or divides one height.
      constraints: [
        {
          terms: {
            cupDiameter: 1,
            padThickness: pads === "ring" ? -2 : -1,
          },
          minimum: 0,
          reason: "A pad lies round within its cup's edge.",
        },
        {
          terms: { bandHeight: 1, stretch: -2 },
          minimum: 0,
          open: "minimum",
          reason: "The arch rises above the arms.",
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
    fits: [
      {
        parts: ["band", "crownPad"],
        depth: { operator: "min", left: band, right: crownPad },
      },
      ...SIDES.flatMap(({ side }) => [
        { parts: [`sleeve${side}`, `arm${side}`], depth: scaled(build.arm, band) },
        { parts: [`arm${side}`, `cup${side}`], depth: band },
      ]),
    ],
    parts,
    connections,
    joints,
    ...bent,
    sites: touching(sites),
    stands: true,
    rig: {
      ...bent.rig,
      couplings: [
        geared<Dimension>("cupSwivelRight", "cupSwivel"),
        ...(springy ? [geared<Dimension>("headbandStretchRight", "headbandStretch")] : []),
      ],
      // The links of a band that spreads have no names here, so no map can pair them.
      ...(springy
        ? {}
        : {
            symmetries: sidesAlike([
              ["cupSwivel", "cupSwivelRight"],
              ["leftCup", "rightCup"],
              ["leftEarSeat", "rightEarSeat"],
            ]),
          }),
    },
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
