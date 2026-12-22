import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHeadphones } from "../../models/props/instrument/AutoMovieArchetypeHeadphones";
import type { WornAmount } from "../worn-shared/WornAmount";
import { wornAdd } from "../worn-shared/wornAdd";
import { wornLimit } from "../worn-shared/wornLimit";
import { wornScale } from "../worn-shared/wornScale";
import { wornSize } from "../worn-shared/wornSize";
import { wornSub } from "../worn-shared/wornSub";
import { HEADPHONES_UNITS } from "./HEADPHONES_UNITS";

type Dimension = AutoMovieArchetypeHeadphones.Dimension;
type Affordance = AutoMovieArchetypeHeadphones.Affordance;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
type Amount = WornAmount<Dimension>;

const BAND: string = "#1d1f22";
const CUP: string = "#2c2f36";
const PAD: string = "#14161a";

/**
 * Headphones standing on their cups, the band an arc above them; each side's
 * half band, yoke and cup slide out together and the cup turns about the
 * vertical through it.
 */
export function createHeadphonesArchetype(
  params: AutoMovieArchetypeHeadphones.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const width = wornSize("width");
  const cupDiameter = wornSize("cupDiameter");
  const cupDepth = wornSize("cupDepth");
  const bandHeight = wornSize("bandHeight");
  const band = wornSize("bandThickness");
  const stretch = wornSize("stretch");
  const cupRadius = wornScale(0.5, cupDiameter);
  const pad = wornScale(0.125, cupDiameter);
  const yokeX = wornSub(wornScale(0.5, width), band);
  const cupX = wornSub(wornSub(yokeX, band), wornScale(0.5, cupDepth));
  const inner = wornSub(cupX, wornScale(0.5, cupDepth));
  const padX = wornSub(inner, pad);
  const arcY = wornAdd(cupDiameter, band);
  const top = wornAdd(arcY, bandHeight);
  const sides = [
    { side: "Left", sign: 1, from: 0, to: 90, lead: true },
    { side: "Right", sign: -1, from: 90, to: 180, lead: false },
  ] as const;
  const mirrored = (sign: 1 | -1, value: Amount) => wornScale(sign, value);
  const parts: Node<IAutoMovieModelElement>[] = [
    ...sides.flatMap(
      ({ side, sign, from, to }): Node<IAutoMovieModelElement>[] => [
        {
          id: `band${side}`,
          shape: {
            type: "path",
            radius: band,
            points: [
              {
                center: { x: 0, y: arcY },
                radii: { x: yokeX, y: bandHeight },
                from,
                to,
                segments: 12,
              },
            ],
          },
          color: BAND,
        },
        {
          id: `yoke${side}`,
          shape: {
            type: "strut",
            radius: band,
            from: { part: null, offset: { x: mirrored(sign, yokeX), y: cupRadius } },
            to: { part: null, offset: { x: mirrored(sign, yokeX), y: arcY } },
          },
          color: BAND,
        },
        {
          id: `pin${side}`,
          shape: {
            type: "strut",
            radius: wornScale(0.5, band),
            from: { part: null, offset: { x: mirrored(sign, wornSub(yokeX, band)), y: cupRadius } },
            to: { part: null, offset: { x: mirrored(sign, yokeX), y: cupRadius } },
          },
          color: "#8a8d91",
        },
        {
          id: `cup${side}`,
          shape: { type: "cylinder", radius: cupRadius, height: cupDepth },
          color: CUP,
        },
        {
          id: `cushion${side}`,
          shape:
            kind === "overEar"
              ? { type: "torus", radius: wornSub(cupRadius, pad), tube: pad }
              : { type: "cylinder", radius: wornSub(cupRadius, pad), height: wornScale(2, pad) },
          color: PAD,
          surface: "fabric",
        },
      ],
    ),
    {
      id: "crownPad",
      shape: {
        type: "strut",
        radius: wornScale(1.25, band),
        from: { part: null, offset: { x: wornScale(-2, stretch), y: top } },
        to: { part: null, offset: { x: wornScale(2, stretch), y: top } },
      },
      color: PAD,
      surface: "fabric",
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = sides.flatMap(
    ({ side, sign }): Node<IAutoMovieModelConnection>[] => [
      {
        parent: {
          part: null,
          offset: { x: mirrored(sign, cupX), y: cupRadius },
          turn: { z: 90 },
        },
        child: { part: `cup${side}` },
      },
      {
        parent: {
          part: null,
          offset: { x: mirrored(sign, padX), y: cupRadius },
          turn: { z: 90 },
        },
        child: { part: `cushion${side}` },
      },
    ],
  );
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = sides.flatMap(
    ({ side, sign, lead }): Node<IAutoMovieModelJoint<Affordance>>[] => [
      {
        id: lead ? "headbandStretch" : "headbandStretchRight",
        kind: "slider",
        at: {
          part: null,
          offset: { x: mirrored(sign, yokeX), y: cupDiameter },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: sign, y: 0, z: 0 } },
        },
        ...(lead
          ? { travel: stretch }
          : { follows: { type: "ratio", id: "headbandStretch", ratio: 1 } }),
        carries: [`band${side}`, `yoke${side}`, `pin${side}`],
        rides: null,
      },
      {
        id: lead ? "cupSwivel" : "cupSwivelRight",
        kind: "hinge",
        at: {
          part: null,
          offset: { x: mirrored(sign, cupX), y: cupRadius },
          facing: { out: { x: 0, y: sign, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        ...(lead
          ? { travel: wornSize("swivel") }
          : { follows: { type: "ratio", id: "cupSwivel", ratio: 1 } }),
        carries: [`cup${side}`, `cushion${side}`],
        rides: lead ? "headbandStretch" : "headbandStretchRight",
      },
    ],
  );
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "headWear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: wornSub(top, band) },
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
    },
    {
      id: "neckWear",
      kind: "socket",
      at: {
        part: null,
        offset: { y: cupRadius },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
    },
    {
      id: "headband",
      kind: "handle",
      symmetry: "half",
      at: {
        part: "crownPad",
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: wornScale(2.5, band),
    },
    ...sides.flatMap(
      ({ side, sign, lead }): Node<IAutoMovieModelSite<Affordance>>[] => [
        {
          id: side === "Left" ? "leftCup" : "rightCup",
          kind: "handle",
          symmetry: "half",
          at: {
            part: `cup${side}`,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          grip: "precision",
          aperture: cupDepth,
          length: cupRadius,
        },
        {
          id: side === "Left" ? "leftEarSeat" : "rightEarSeat",
          kind: "socket",
          at: {
            part: null,
            offset: { x: mirrored(sign, wornSub(padX, pad)), y: cupRadius },
            facing: { out: { x: -sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          rides: lead ? "cupSwivel" : "cupSwivelRight",
        },
      ],
    ),
  ];
  return {
    type: "model",
    location,
    id: id ?? "headphones",
    name: "headphones",
    draw: {
      family: "headphones",
      units: HEADPHONES_UNITS,
      seed,
      fixed,
      limits: {
        width: wornLimit("m", "A band spans a head."),
        cupDiameter: wornLimit("m", "A cup has a diameter."),
        cupDepth: wornLimit("m", "A cup has a depth."),
        bandHeight: wornLimit("m", "A band rises over a head."),
        bandThickness: wornLimit("m", "A band has a thickness."),
        stretch: wornLimit("m", "Each side of the band slides out."),
        swivel: {
          required: true,
          minimum: 0,
          maximum: 180,
          open: "minimum",
          unit: "degrees",
          source: "A cup turns flat within a half turn.",
        },
        mass: wornLimit("kg", "Weighed headphones."),
      },
      constraints: [
        {
          terms: { width: 0.5, cupDepth: -1, cupDiameter: -0.25, bandThickness: -2 },
          minimum: 0,
          reason: "The cups and their pads do not meet in the middle.",
        },
        {
          terms: { bandHeight: 1, bandThickness: -2 },
          minimum: 0,
          reason: "The band rises above its own thickness.",
        },
      ],
    },
    parts,
    connections,
    joints,
    sites,
    stands: true,
    physics: { mass: wornSize("mass"), material: "composite", acoustic: "plastic" },
  };
}
