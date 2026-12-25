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
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { stroked } from "../rig-ties/stroked";
import { CURTAIN_BUILD } from "./CURTAIN_BUILD";
import { WINDOW_COVERING_COLORS } from "./WINDOW_COVERING_COLORS";
import { drawWindowCovering } from "./drawWindowCovering";

type Affordance = AutoMovieArchetypeWindowCovering.Affordance;
type Dimension = AutoMovieArchetypeWindowCovering.Dimension;
type Quantity = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** One of the two sides: its name and the way it draws along X. */
const SIDES = [
  { name: "left", way: 1 },
  { name: "right", way: -1 },
] as const;

/**
 * A curtain rod with two rows of sliding rings, each led by a stiff hem.
 *
 * The rigid half of a curtain. It declares a hook on every ring, and the cloth
 * is a prop of its own that hangs from them, since one prop lays one panel.
 */
export function createCurtainArchetype(
  params: AutoMovieArchetypeWindowCovering.ICurtainParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...WINDOW_COVERING_COLORS.curtain, ...params.colors };
  const drop = { dimension: "drop" } as const;
  const mountHeight = { dimension: "mountHeight" } as const;
  const rodDiameter = { dimension: "rodDiameter" } as const;
  const wallGap = { dimension: "wallGap" } as const;
  const hemWidth = { dimension: "hemWidth" } as const;
  const hemThickness = { dimension: "hemThickness" } as const;
  const drawTravel = { dimension: "drawTravel" } as const;
  const wandLength = { dimension: "wandLength" } as const;
  const wandDiameter = { dimension: "wandDiameter" } as const;
  const rodRadius = mul<Dimension>(0.5, rodDiameter);
  const rodEnd = mul<Dimension>(0.5, { dimension: "width" });
  const wandRadius = mul<Dimension>(0.5, wandDiameter);
  const { ring: ringRadius, tube, finial, bracket } = {
    ...CURTAIN_BUILD.fittings,
    ...params.fittings,
  };
  const spacings = params.spacings ?? CURTAIN_BUILD.spacings;
  /** Every ring from the leading one, 0, to the one fixed at the rod's end. */
  const rings = Array.from({ length: spacings + 1 }, (_, index) => index);
  // The rings hang from the rod's top; the hem and the cloth begin at their
  // lowest point.
  const ringY = sub<Dimension>(
    mountHeight,
    mul(ringRadius - tube - 0.5, rodDiameter),
  );
  const hookY = sub<Dimension>(
    mountHeight,
    mul(2 * ringRadius - 0.5, rodDiameter),
  );
  const spacing = mul<Dimension>(
    1 / spacings,
    sub<Dimension>({ dimension: "panelWidth" }, hemWidth),
  );

  /** Distance of a ring from the middle of the rod, the curtain closed. */
  const ringX = (ring: number): Quantity =>
    add<Dimension>(hemWidth, mul(ring, spacing));

  const parts = SIDES.flatMap(
    ({ name, way }): readonly Node<IAutoMovieModelElement>[] => [
      {
        id: `${name}-hem`,
        shape: {
          type: "box",
          width: hemWidth,
          height: drop,
          depth: hemThickness,
        },
        surface: "plastic",
        color: colors.hems,
      },
      ...rings.map(
        (index): Node<IAutoMovieModelElement> => ({
          id: `${name}-ring-${index}`,
          shape: {
            type: "torus",
            radius: mul(ringRadius, rodDiameter),
            tube: mul(tube, rodDiameter),
          },
          surface: "aluminium",
          color: colors.rings,
        }),
      ),
      {
        id: `${name}-finial`,
        shape: { type: "sphere", radius: mul(finial, rodDiameter) },
        surface: "aluminium",
        color: colors.rod,
      },
      {
        id: `${name}-bracket`,
        shape: {
          type: "strut",
          radius: mul(bracket, rodDiameter),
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
        color: colors.rod,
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
      placeAt(
        `${name}-hem`,
        { x: mul(0.5 * way, hemWidth), y: hookY },
        { y: "max" },
      ),
      placeAt(`${name}-finial`, { x: mul(way, rodEnd), y: mountHeight }),
      ...rings.map((index) =>
        placeAt<Dimension>(
          `${name}-ring-${index}`,
          { x: mul(way, ringX(index)), y: ringY },
          undefined,
          { z: 90 },
        ),
      ),
    ],
  );
  const joints = SIDES.flatMap(
    ({ name, way }): readonly Node<IAutoMovieModelJoint<Affordance>>[] =>
      rings.slice(0, -1).map(
        (index): Node<IAutoMovieModelJoint<Affordance>> => ({
          id:
            index > 0
              ? `${name}Ring${index}`
              : name === "left"
                ? "track"
                : "trackRight",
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
          travel: mul(1 - index / spacings, drawTravel),
          carries: [
            `${name}-ring-${index}`,
            ...(index === 0 ? [`${name}-hem`] : []),
            ...(index === 0 && name === "left" ? ["wand"] : []),
          ],
          rides: null,
        }),
      ),
  );
  const sites = SIDES.flatMap(
    ({ name, way }): readonly Node<IAutoMovieModelSite<Affordance>>[] => [
      {
        id: `${name}DrawEdge`,
        symmetry: "none",
        at: {
          part: `${name}-hem`,
          align: { x: way === 1 ? "min" : "max", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: -way, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: hemThickness,
        length: drop,
      },
      {
        id: `${name}HemFoot`,
        at: {
          part: `${name}-hem`,
          align: { x: way === 1 ? "max" : "min", y: "min", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      ...rings.map(
        (index): Node<IAutoMovieModelSite<Affordance>> => ({
          id: `${name}Hook${index}`,
          at: {
            part: `${name}-ring-${index}`,
            axes: "model",
            offset: { y: sub(hookY, ringY) },
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
        }),
      ),
    ],
  );
  const wandEnd = {
    part: "left-hem",
    align: { x: "center", y: "max", z: "max" },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "windowCovering",
    name: "curtain rod",
    draw: drawWindowCovering(params, seed),
    relations: [
      { type: "above", things: SIDES.map(({ name }) => `${name}-hem`) },
      {
        type: "clear",
        things: SIDES.flatMap(({ name }) =>
          rings.map((index) => `${name}-ring-${index}`),
        ),
        normal: { x: 0, y: 0, z: 1 },
        offset: mul(-1, wallGap),
      },
    ],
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
        color: colors.rod,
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
        color: colors.wand,
      },
    ],
    connections,
    joints,
    rig: {
      couplings: joints
        .filter(({ id }) => id !== "track")
        .map(({ id }) => stroked<Dimension>(id, "track")),
    },
    sites: touching([
      ...sites,
      {
        id: "wand",
        symmetry: "round",
        at: {
          part: "wand",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: wandDiameter,
        length: wandLength,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "aluminium" },
  };
}
