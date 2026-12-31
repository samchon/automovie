import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { CURTAIN_BUILD } from "./CURTAIN_BUILD";
import { WINDOW_COVERING_COLORS } from "./WINDOW_COVERING_COLORS";
import { drawWindowCovering } from "./drawWindowCovering";

type Affordance = AutoMovieArchetypeWindowCovering.Affordance;
type Dimension = AutoMovieArchetypeWindowCovering.Dimension;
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
  const rodRadius = scaled<Dimension>(0.5, rodDiameter);
  const rodEnd = scaled<Dimension>(0.5, { dimension: "width" });
  const wandRadius = scaled<Dimension>(0.5, wandDiameter);
  const { ring: ringRadius, tube, finial, bracket } = {
    ...CURTAIN_BUILD.fittings,
    ...params.fittings,
  };
  const spacings = params.spacings ?? CURTAIN_BUILD.spacings;
  // The rings hang from the rod's top; the hem and the cloth begin at their
  // lowest point.
  const ringY = difference<Dimension>(
    mountHeight,
    scaled(difference<Dimension>(difference<Dimension>(ringRadius, tube), 0.5), rodDiameter),
  );
  const hookY = difference<Dimension>(
    mountHeight,
    scaled(difference<Dimension>(scaled<Dimension>(2, ringRadius), 0.5), rodDiameter),
  );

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
      {
        id: `${name}-ring`,
        shape: {
          type: "torus",
          radius: scaled(ringRadius, rodDiameter),
          tube: scaled(tube, rodDiameter),
        },
        surface: "aluminium",
        color: colors.rings,
      },
      {
        id: `${name}-finial`,
        shape: { type: "sphere", radius: scaled(finial, rodDiameter) },
        surface: "aluminium",
        color: colors.rod,
      },
      {
        id: `${name}-bracket`,
        shape: {
          type: "strut",
          radius: scaled(bracket, rodDiameter),
          from: {
            part: null,
            offset: { x: scaled(way, rodEnd), y: mountHeight },
          },
          to: {
            part: null,
            offset: {
              x: scaled(way, rodEnd),
              y: mountHeight,
              z: scaled(-1, wallGap),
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
        { x: scaled(scaled<never>(0.5, way), hemWidth), y: hookY },
        { y: "max" },
      ),
      placeAt(`${name}-finial`, { x: scaled(way, rodEnd), y: mountHeight }),
      {
        parent: { part: null, turn: { z: 90 } },
        child: { part: `${name}-ring` },
      },
    ],
  );
  /** The leading ring of a side, whose frame runs outward. */
  const lead = (way: 1 | -1) => ({
    part: null,
    offset: { x: scaled<Dimension>(way, hemWidth), y: ringY },
    facing: { out: { x: 0, y: 1, z: 0 }, along: { x: way, y: 0, z: 0 } },
  });
  const joints = SIDES.map(
    ({ name, way }): Node<IAutoMovieModelJoint<Affordance>> => ({
      id: way === 1 ? "track" : "trackRight",
      kind: "slider",
      at: lead(way),
      ...(way === 1 && { travel: drawTravel }),
      carries: [`${name}-hem`, ...(way === 1 ? ["wand"] : [])],
      rides: null,
    }),
  );
  const rings = SIDES.map(
    ({ name, way }): Node<IAutoMovieModelRepeat> => ({
      parts: [`${name}-ring`],
      at: lead(way),
      course: {
        type: "line",
        along: "x",
        align: "min",
        length: difference<Dimension>({ dimension: "panelWidth" }, hemWidth),
      },
      count: sum<Dimension>({ dimension: "spacings" }, 1),
      joints: [
        {
          id: `${name}Ring`,
          kind: "slider",
          at: { part: null },
          carries: [`${name}-ring`],
          rides: null,
        },
      ],
      couplings: [
        {
          // The rings share the way of the leading one evenly, down to none for the last.
          type: "formula",
          id: `${name}Gather`,
          leader: { of: "track" },
          follower: { of: `${name}Ring` },
          value: {
            type: "*",
            left: "leader",
            right: {
              type: "-",
              left: 1,
              right: { type: "/", left: "copy", right: spacings },
            },
          },
        },
      ],
      sites: touching([
        {
          id: `${name}Hook`,
          at: {
            part: `${name}-ring`,
            axes: "model",
            offset: { y: difference(hookY, ringY) },
            facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
        },
      ]),
    }),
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
        things: SIDES.map(({ name }) => `${name}-ring`),
        normal: { x: 0, y: 0, z: 1 },
        offset: scaled(-1, wallGap),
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
            offset: { x: scaled(-1, rodEnd), y: mountHeight },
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
            offset: { y: scaled(-1, wandLength), z: wandRadius },
          },
        },
        surface: "plastic",
        color: colors.wand,
      },
    ],
    connections,
    joints,
    repeats: rings,
    rig: { couplings: [AutoMovieArchetypeCoupling.follow({ id: "trackRightGear", leader: "track", follower: "trackRight" })] },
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
