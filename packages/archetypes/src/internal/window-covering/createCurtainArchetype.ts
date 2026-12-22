import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { difference as sub } from "../authored-measures/difference";
import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { placeAt } from "../device-parts/placeAt";
import { CURTAIN_PLEATS } from "./CURTAIN_PLEATS";
import { drawWindowCovering } from "./drawWindowCovering";

type Affordance = AutoMovieArchetypeWindowCovering.Affordance;
type Dimension = AutoMovieArchetypeWindowCovering.Dimension;
type Quantity = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** One of the two panels: its name and the way it draws along X. */
const SIDES = [
  { name: "left", way: 1 },
  { name: "right", way: -1 },
] as const;

/** Every ring from the leading one, 0, to the one fixed at the rod's end. */
const RINGS: readonly number[] = Array.from(
  { length: CURTAIN_PLEATS + 1 },
  (_, ring) => ring,
);

/** Colour of the pleated cloth. */
const CLOTH = "#a83a32";

/**
 * Two pleated panels on a rod, each hung from sliding rings.
 *
 * Every ring carries the flat face of a pleat, which turns about the ring's
 * vertical. Neighbouring faces meet in a fold, alternately in front of and
 * behind the rod, and keep their width, so the pleats deepen as the rings close
 * up. The cord in the heading of the outermost left pleat states that kept
 * width, and the compiler turns the pleats from it.
 */
export function createCurtainArchetype(
  params: AutoMovieArchetypeWindowCovering.ICurtainParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const drop = { dimension: "drop" } as const;
  const mountHeight = { dimension: "mountHeight" } as const;
  const rodDiameter = { dimension: "rodDiameter" } as const;
  const wallGap = { dimension: "wallGap" } as const;
  const hemWidth = { dimension: "hemWidth" } as const;
  const panelThickness = { dimension: "panelThickness" } as const;
  const drawTravel = { dimension: "drawTravel" } as const;
  const wandLength = { dimension: "wandLength" } as const;
  const wandDiameter = { dimension: "wandDiameter" } as const;
  const rodRadius = mul<Dimension>(0.5, rodDiameter);
  const rodEnd = mul<Dimension>(0.5, { dimension: "width" });
  const halfDrop = mul<Dimension>(0.5, drop);
  const halfCloth = mul<Dimension>(0.5, panelThickness);
  const wandRadius = mul<Dimension>(0.5, wandDiameter);
  // The rings are twice as wide as the rod and hang from its top; the cloth
  // begins at their lowest point.
  const ringBar = mul<Dimension>(0.1, rodDiameter);
  const ringY = add(sub<Dimension>(mountHeight, rodRadius), ringBar);
  const clothTop = sub<Dimension>(mountHeight, mul(1.5, rodDiameter));
  const clothY = sub(clothTop, halfDrop);
  const spacing = mul<Dimension>(
    1 / CURTAIN_PLEATS,
    sub<Dimension>({ dimension: "panelWidth" }, hemWidth),
  );
  const halfSpacing = mul(0.5, spacing);
  const halfDepth = mul<Dimension>(0.5, { dimension: "pleatDepth" });

  /** Distance of a ring from the middle of the rod, the panels closed. */
  const ringX = (ring: number): Quantity =>
    add<Dimension>(hemWidth, mul(ring, spacing));
  /** Whether the fold inside a ring's face lies in front (1) or behind (-1). */
  const fold = (ring: number): number =>
    (CURTAIN_PLEATS - ring) % 2 === 0 ? 1 : -1;

  const ring = (
    name: string,
    index: number,
  ): Node<IAutoMovieModelElement> => ({
    id: `${name}-ring-${index}`,
    shape: {
      type: "torus",
      radius: rodDiameter,
      tube: ringBar,
      segments: 24,
    },
    surface: "aluminium",
    color: "#c0c4ca",
  });
  const pleat = (
    name: string,
    way: number,
    index: number,
  ): Node<IAutoMovieModelElement> => {
    // The first and the last ring carry half a face.
    const from =
      index === 0
        ? { x: 0, y: 0 }
        : {
            x: mul(-way, halfSpacing),
            y: mul(fold(index), halfDepth),
          };
    const to =
      index === CURTAIN_PLEATS
        ? { x: 0, y: 0 }
        : {
            x: mul(way, halfSpacing),
            y: mul(-fold(index), halfDepth),
          };
    return {
      id: `${name}-pleat-${index}`,
      shape: {
        type: "extrusion",
        outer: [
          { x: from.x, y: sub(from.y, halfCloth) },
          { x: to.x, y: sub(to.y, halfCloth) },
          { x: to.x, y: add(to.y, halfCloth) },
          { x: from.x, y: add(from.y, halfCloth) },
        ],
        depth: drop,
      },
      color: CLOTH,
    };
  };
  const parts = SIDES.flatMap(
    ({ name, way }): readonly Node<IAutoMovieModelElement>[] => [
      {
        id: `${name}-hem`,
        shape: {
          type: "box",
          width: hemWidth,
          height: drop,
          depth: panelThickness,
        },
        color: CLOTH,
      },
      ...RINGS.flatMap((index) => [
        ring(name, index),
        pleat(name, way, index),
      ]),
      {
        id: `${name}-finial`,
        shape: { type: "sphere", radius: mul(0.9, rodDiameter) },
        surface: "aluminium",
        color: "#8a8f96",
      },
      {
        id: `${name}-bracket`,
        shape: {
          type: "strut",
          radius: mul(0.35, rodDiameter),
          from: {
            part: null,
            offset: { x: mul(way, rodEnd), y: mountHeight },
          },
          to: {
            part: null,
            offset: {
              x: mul(way, rodEnd),
              y: mountHeight,
              z: mul(-1, wallGap),
            },
          },
        },
        surface: "aluminium",
        color: "#8a8f96",
      },
    ],
  );
  const connections = SIDES.flatMap(
    ({
      name,
      way,
    }): readonly IAutoMovieModelDeclaration.INode<
      IAutoMovieModelConnection,
      Dimension
    >[] => [
      placeAt(`${name}-hem`, { x: mul(0.5 * way, hemWidth), y: clothY }),
      placeAt(`${name}-finial`, { x: mul(way, rodEnd), y: mountHeight }),
      ...RINGS.flatMap((index) => [
        placeAt(
          `${name}-ring-${index}`,
          { x: mul(way, ringX(index)), y: ringY },
          undefined,
          { z: 90 },
        ),
        // The outline's Y lies along the model's Z.
        placeAt(
          `${name}-pleat-${index}`,
          { x: mul(way, ringX(index)), y: clothY },
          undefined,
          { x: 90 },
        ),
      ]),
    ],
  );
  /** The slider that carries a ring; the outermost ring is fixed. */
  const carrier = (name: "left" | "right", index: number): Affordance | null =>
    index === CURTAIN_PLEATS
      ? null
      : index === 0
        ? name === "left"
          ? "track"
          : "trackRight"
        : `${name}Ring${index}`;
  const joints = SIDES.flatMap(
    ({ name, way }): readonly Node<IAutoMovieModelJoint<Affordance>>[] => [
      ...RINGS.slice(0, -1).map(
        (index): Node<IAutoMovieModelJoint<Affordance>> => ({
          id: carrier(name, index)!,
          kind: "slider",
          at: {
            part: null,
            offset: { x: mul(way, ringX(index)), y: ringY },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: way, y: 0, z: 0 },
            },
          },
          // The rings share the way of the leading one evenly.
          travel: mul(1 - index / CURTAIN_PLEATS, drawTravel),
          ...(name === "left" && index === 0
            ? {}
            : { follows: { type: "stroke" as const, id: "track" as const } }),
          carries:
            index === 0
              ? [
                  `${name}-hem`,
                  `${name}-ring-0`,
                  ...(name === "left" ? ["wand"] : []),
                ]
              : [`${name}-ring-${index}`],
          rides: null,
        }),
      ),
      ...RINGS.map(
        (index): Node<IAutoMovieModelJoint<Affordance>> => ({
          id: `${name}Pleat${index}`,
          kind: "hinge",
          at: {
            part: null,
            offset: { x: mul(way, ringX(index)), y: clothTop },
          },
          follows:
            name === "left" && index === CURTAIN_PLEATS
              ? {
                  type: "line",
                  id: `leftRing${CURTAIN_PLEATS - 1}`,
                  line: "heading-cord",
                }
              : {
                  type: "ratio",
                  id: `leftPleat${CURTAIN_PLEATS}`,
                  ratio: way * fold(index),
                },
          carries: [`${name}-pleat-${index}`],
          rides: carrier(name, index),
        }),
      ),
    ],
  );
  const drawEdge = (
    id: "leftDrawEdge" | "rightDrawEdge",
    part: string,
    way: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id,
    kind: "handle",
    symmetry: "none",
    at: {
      part,
      align: { x: way === 1 ? "min" : "max", y: "center", z: "center" },
      axes: "model",
      facing: { out: { x: -way, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    grip: "precision",
    aperture: panelThickness,
    length: drop,
  });
  const wandEnd = {
    part: "left-hem",
    align: { x: "center", y: "max", z: "max" },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "curtain",
    draw: drawWindowCovering(params, seed),
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius: rodRadius,
          from: {
            part: null,
            offset: { x: mul(-1, rodEnd), y: mountHeight },
          },
          to: { part: null, offset: { x: rodEnd, y: mountHeight } },
        },
        surface: "aluminium",
        color: "#8a8f96",
      },
      ...parts,
      {
        id: "wand",
        shape: {
          type: "strut",
          radius: wandRadius,
          from: { ...wandEnd, offset: { z: wandRadius } },
          to: {
            ...wandEnd,
            offset: { y: mul(-1, wandLength), z: wandRadius },
          },
        },
        surface: "plastic",
        color: "#e9edf2",
      },
    ],
    lines: [
      {
        id: "heading-cord",
        radius: halfCloth,
        color: CLOTH,
        from: {
          part: `left-pleat-${CURTAIN_PLEATS}`,
          axes: "model",
          offset: { x: mul(-1, halfSpacing), y: halfDrop, z: halfDepth },
        },
        to: {
          part: `left-ring-${CURTAIN_PLEATS - 1}`,
          axes: "model",
          offset: { y: sub(clothTop, ringY) },
        },
      },
    ],
    connections,
    joints,
    sites: [
      drawEdge("leftDrawEdge", "left-hem", 1),
      drawEdge("rightDrawEdge", "right-hem", -1),
      {
        id: "wand",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "wand",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: wandDiameter,
        length: wandLength,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "fabric" },
  };
}
