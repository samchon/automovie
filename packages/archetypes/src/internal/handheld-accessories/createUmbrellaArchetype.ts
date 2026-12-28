import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { inclined } from "../authored-measures/inclined";
import { larger } from "../authored-measures/larger";
import { modelChoice } from "../authored-measures/modelChoice";
import { touching } from "../contact-surfaces/touching";
import { UMBRELLA_BUILD } from "./UMBRELLA_BUILD";
import { UMBRELLA_COLORS } from "./UMBRELLA_COLORS";
import { UMBRELLA_MODELS } from "./UMBRELLA_MODELS";
import { UMBRELLA_UNITS } from "./UMBRELLA_UNITS";

type UmbrellaDimension =
  | AutoMovieArchetypeUmbrella.Dimension
  | "opening"
  | "droop"
  | "ribRun"
  | "rib";

/** The notch below the ferrule, from which the ribs hang. */
const NOTCH = { part: "shaft", align: { y: "max" } } as const;

/** The start of a rib, at its hinge. */
const ROOT = { y: "min" } as const;

/**
 * A stick umbrella standing on its handle. Its parts are the same open and closed:
 * `open` chooses the angle at which the ribs stand at rest, and with it the
 * runner's place, since a stretcher keeps its length.
 *
 * The canopy is a skin over the ribs, a flat panel between each two of them. It
 * follows them without a sag, and its weight is theirs.
 */
export function createUmbrellaArchetype(
  params: AutoMovieArchetypeUmbrella.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeUmbrella.Affordance> {
  const { open, model } = params;
  const build: AutoMovieArchetypeUmbrella.IBuild = {
    ...UMBRELLA_BUILD,
    ...params.build,
  };
  const colors = { ...UMBRELLA_COLORS, ...params.colors };
  const metal = {
    color: colors.metal,
    roughness: SURFACE_ROUGHNESS.brushedSteel,
  };
  const { ribThickness: thickness, runnerRadius: hub } = build;
  const order: number[] = Array.from({ length: build.ribs }, (_, k) => k);

  const gripDiameter = { dimension: "gripDiameter" } as const;
  const canopy = { dimension: "canopy" } as const;
  const rib = { dimension: "rib" } as const;
  const opening = { dimension: "opening" } as const;
  const crank = { operator: "*", left: build.stretcherAt, right: rib } as const;
  const rod = { operator: "*", left: build.stretcher, right: rib } as const;
  const linkage = { operator: "+", left: crank, right: rod } as const;

  // Read in the frame of one rib, whose +Z is the way it opens.
  const hinge = { part: null, offset: { z: hub } } as const;
  const joined = (of: string) =>
    ({ part: of, align: ROOT, offset: { y: crank } }) as const;
  const held = (k: number): Node<IAutoMovieModelCoupling> => {
    const pair = {
      id: `stretcher-${k}`,
      leader: { of: "runner" },
      follower: { of: `rib${k}` },
    };
    return open
      ? { type: "line", ...pair, line: `stretcher-${k}` }
      : {
          type: "linkage",
          ...pair,
          point: joined(`rib-${k}`),
          against: { part: `lug-${k}` },
        };
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "umbrella",
    name: open ? "open umbrella" : "umbrella",
    draw: {
      family: "umbrella",
      units: {
        ...UMBRELLA_UNITS,
        opening: "degrees",
        droop: "degrees",
        ribRun: "m",
        rib: "m",
      },
      seed,
      fixed: {
        length: params.length,
        canopy: params.canopy,
        gripDiameter: params.gripDiameter,
        mass: params.mass,
        opening: build.opening,
      },
      limits: {
        ...authoredLimits<AutoMovieArchetypeUmbrella.Dimension>(UMBRELLA_UNITS, {
          gripDiameter: "Measured umbrella handle grip diameter",
        }),
        opening: {
          required: true,
          minimum: 0,
          maximum: 180,
          open: "both",
          unit: "degrees",
          source: "A rib opens from hanging and never stands straight up.",
        },
      },
      choices: {
        model: modelChoice<AutoMovieArchetypeUmbrella.Dimension>(
          model,
          UMBRELLA_MODELS,
          UMBRELLA_UNITS,
          {
            length: "The specimen reaches from its handle to its ferrule.",
            canopy: "The specimen has an open canopy.",
            mass: "The specimen has a mass.",
          },
        ),
      },
      laws: {
        droop: { operator: "-", left: 90, right: opening },
        ribRun: {
          operator: "-",
          left: { operator: "*", left: 0.5, right: canopy },
          right: hub,
        },
        rib: inclined("ribRun", "droop"),
      },
    },
    parts: [
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: gripDiameter },
          height: build.handle,
        },
        color: colors.handle,
        roughness: SURFACE_ROUGHNESS.smoothWood,
      },
      {
        id: "shaft",
        shape: {
          type: "cylinder",
          radius: build.shaftRadius,
          height: {
            operator: "-",
            left: { operator: "-", left: { dimension: "length" }, right: build.handle },
            right: build.ferrule,
          },
        },
        ...metal,
      },
      ...(build.ferrule > 0
        ? [
            {
              id: "ferrule",
              shape: {
                type: "cylinder" as const,
                radius: build.ferruleRadius,
                height: build.ferrule,
              },
              ...metal,
            },
          ]
        : []),
      {
        id: "runner",
        shape: { type: "cylinder", radius: hub, height: build.runner },
        ...metal,
      },
      // The spokes of the notch, which hold the ribs' hinges off the shaft.
      {
        id: "socket",
        shape: { type: "box", width: thickness, height: thickness, depth: hub },
        ...metal,
      },
      // The lugs of the runner, which hold the stretchers' lower ends.
      {
        id: "lug",
        shape: { type: "box", width: thickness, height: thickness, depth: thickness },
        ...metal,
      },
      {
        id: "rib",
        shape: {
          type: "strut",
          section: {
            width: thickness,
            depth: thickness,
            across: open ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 },
          },
          from: hinge,
          to: {
            ...hinge,
            ...(open
              ? { turn: { x: { operator: "*", left: -1, right: opening } } }
              : {}),
            reach: { y: { operator: "*", left: -1, right: rib } },
          },
        },
        color: colors.rib,
        roughness: SURFACE_ROUGHNESS.brushedSteel,
      },
      {
        id: "canopy",
        shape: {
          type: "skin",
          tubes: order.map((k) => {
            const pair = [`rib-${k}`, `rib-${(k + 1) % build.ribs}`];
            return { type: "cover", parts: pair, bones: pair };
          }),
        },
        color: colors.canopy,
        roughness: SURFACE_ROUGHNESS.tautNylon,
      },
    ],
    repeats: [
      {
        parts: ["socket", "lug", "rib"],
        at: NOTCH,
        course: { type: "circle" },
        count: build.ribs,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "handle", align: { y: "min" } },
      },
      {
        parent: { part: "handle", align: { y: "max" } },
        child: { part: "shaft", align: { y: "min" } },
      },
      ...(build.ferrule > 0
        ? [
            {
              parent: NOTCH,
              child: { part: "ferrule", align: { y: "min" as const } },
            },
          ]
        : []),
      { parent: hinge, child: { part: "socket", align: { z: "max" } } },
      // Up from below, the lug comes to rest where its stretcher reaches the rib.
      {
        parent: {
          part: null,
          cast: {
            from: {
              part: null,
              offset: {
                y: {
                  operator: "*",
                  left: -1,
                  right: { operator: "+", left: linkage, right: rod },
                },
                z: hub,
              },
            },
            stop: { distance: rod, from: joined("rib") },
          },
        },
        child: { part: "lug" },
      },
      {
        parent: { part: "lug-0", offset: { z: -hub } },
        child: { part: "runner" },
      },
    ],
    lines: order.map((k) => ({
      id: `stretcher-${k}`,
      from: joined(`rib-${k}`),
      to: { part: `lug-${k}` },
      radius: build.stretcherRadius,
      ...metal,
    })),
    joints: [
      {
        id: "runner",
        kind: "slider",
        at: {
          part: "runner",
          facing: {
            out: { x: 0, y: 0, z: -1 },
            along: { x: 0, y: open ? -1 : 1, z: 0 },
          },
        },
        carries: ["runner", ...order.map((k) => `lug-${k}`)],
        rides: null,
        ...(open
          ? {
              travel: {
                point: { part: "runner" },
                plane: {
                  ...NOTCH,
                  offset: { y: { operator: "-", left: LINED_UP, right: linkage } },
                } satisfies IPlace,
              },
            }
          : {}),
      },
      ...order.map((k) => ({
        id: `rib${k}` as const,
        kind: "hinge" as const,
        at: {
          part: `socket-${k}`,
          align: { z: "max" as const },
          turn: { x: 90, z: 90 },
        },
        ...(open ? {} : { travel: opening }),
        carries: [`rib-${k}`],
        rides: null,
      })),
    ],
    // Each stretcher keeps its length, so the runner lays its rib in or out.
    rig: { couplings: order.map(held) },
    relations: [{ type: "apart", things: ["runner"], from: ["handle"] }],
    fits: [
      { parts: ["shaft", "runner"], depth: build.shaftRadius },
      {
        parts: ["socket", "shaft", ...(build.ferrule > 0 ? ["ferrule"] : [])],
        depth: larger(build.shaftRadius, thickness / 2),
      },
      { parts: ["runner", "lug"], depth: thickness / 2 },
      { parts: ["socket", "rib"], depth: thickness / 2 },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: gripDiameter,
        length: build.handle,
      },
      ...(open
        ? [
            {
              id: "canopy" as const,
              at: NOTCH,
              width: canopy,
              depth: canopy,
            },
          ]
        : []),
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}

/**
 * How much of its way a closing runner leaves, metres. With rib and stretcher in
 * one line the ribs could turn either way, so they stop just before.
 */
const LINED_UP: number = 1e-5;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, UmbrellaDimension>;
type IPlace = Node<IAutoMovieModelAnchor>;
