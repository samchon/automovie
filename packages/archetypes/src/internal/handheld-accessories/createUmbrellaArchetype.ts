import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeUmbrella } from "../../models/props/household/AutoMovieArchetypeUmbrella";
import { scaled } from "../authored-measures/scaled";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { inclined } from "../authored-measures/inclined";
import { larger } from "../authored-measures/larger";
import { modelChoice } from "../authored-measures/modelChoice";
import { nonzero } from "../authored-measures/nonzero";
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
  const ferrule = nonzero<never>(build.ferrule);
  const socketDepth = larger(build.shaftRadius, scaled<never>(0.5, thickness));
  const panel = (next: string) => {
    const pair = ["rib-{rib}", next];
    return { type: "cover" as const, parts: pair, bones: pair };
  };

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
  const held = (k: string): Node<IAutoMovieModelCoupling> => {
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
      {
        id: "ferrule",
        enabled: ferrule,
        shape: { type: "cylinder", radius: build.ferruleRadius, height: build.ferrule },
        ...metal,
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
      {
        enabled: ferrule,
        parent: NOTCH,
        child: { part: "ferrule", align: { y: "min" } },
      },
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
    ]),
    groups: [{
      count: { name: "ribs", value: build.ribs, least: 3, reason: "Three or more ribs enclose the canopy." },
      index: "rib",
      atFirst: {
        parts: [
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
              tubes: [],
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
            count: { dimension: "{rib.count}" },
          },
        ],
        connections: [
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
            parent: { part: "lug-0", offset: { z: scaled<never>(-1, hub) } },
            child: { part: "runner" },
          },
        ],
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
            carries: ["runner"],
            rides: null,
            ...(open
              ? {
                  travel: {
                    point: { part: "runner" },
                    plane: {
                      ...NOTCH,
                      offset: { y: scaled<UmbrellaDimension>(-1, linkage) },
                    } satisfies IPlace,
                  },
                }
              : {}),
          },
        ],
        relations: [{ type: "apart", things: ["runner"], from: ["handle"] }],
        fits: [
          { parts: ["shaft", "runner"], depth: build.shaftRadius },
          { enabled: ferrule, parts: ["socket", "shaft", "ferrule"], depth: socketDepth },
          {
            enabled: { operator: "-", left: 1, right: ferrule },
            parts: ["socket", "shaft"],
            depth: socketDepth,
          },
          { parts: ["runner", "lug"], depth: scaled<never>(0.5, thickness) },
          { parts: ["socket", "rib"], depth: scaled<never>(0.5, thickness) },
        ],
        ...(open && {
          sites: touching([{ id: "canopy", at: NOTCH, width: canopy, depth: canopy }]),
        }),
      },
      each: {
        lines: [{
          id: "stretcher-{rib}",
          from: joined("rib-{rib}"),
          to: { part: "lug-{rib}" },
          radius: build.stretcherRadius,
          ...metal,
        }],
        carries: { runner: ["lug-{rib}"] },
        joints: [{
          id: "rib{rib}",
          kind: "hinge",
          at: {
            part: "socket-{rib}",
            align: { z: "max" },
            turn: { x: 90, z: 90 },
          },
          ...(open ? {} : { travel: opening }),
          carries: ["rib-{rib}"],
          rides: null,
        }],
        rig: { couplings: [held("{rib}")] },
      },
      beforeLast: { skinTubes: { canopy: [panel("rib-{rib.next}")] } },
      atLast: { skinTubes: { canopy: [panel("rib-{rib.first}")] } },
    }],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, UmbrellaDimension>;
type IPlace = Node<IAutoMovieModelAnchor>;
