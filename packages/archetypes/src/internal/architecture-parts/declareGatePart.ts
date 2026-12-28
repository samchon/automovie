import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { GATE_BANDS } from "../building-openings/GATE_BANDS";
import { GATE_BUILD } from "../building-openings/GATE_BUILD";
import { GATE_COLORS } from "../building-openings/GATE_COLORS";
import { GATE_PASSAGES } from "../building-openings/GATE_PASSAGES";
import { GATE_UNITS } from "../building-openings/GATE_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import { dressOf } from "../sport-parts/dressOf";
import { tieTripodArms } from "../turnstile/tieTripodArms";
import { apertureSite } from "./apertureSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeGate.Dimension;

/** Unit quaternion mapping `+Y` to `(√½, -√½, 0)` and `+X` to `(√½, √½, 0)`. */
const HUB_TURN: IStandingBodies.Turn = [
  Math.cos(Math.PI / 8),
  Math.sin(Math.PI / 8),
  0,
  0,
];

/** Exact unit directions of the 3 tripod arms (0°, 120°, 240° about the 45° hub axis). */
const TRIPOD_ARMS = [
  { id: "arm", dir: [1, 0, 0] as const },
  {
    id: "arm-hanging-1",
    dir: [0.25, -0.75, (Math.SQRT1_2 * Math.sqrt(3)) / 2] as const,
  },
  {
    id: "arm-hanging-2",
    dir: [0.25, -0.75, (-Math.SQRT1_2 * Math.sqrt(3)) / 2] as const,
  },
] as const;

/** Parameters for declaring a turnstile or speed gate as a reusable part. */
export interface IDeclareGatePartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Gate arrangement (`"turnstile"` or `"speedGate"`). Default `"turnstile"`. */
  readonly kind?: AutoMovieArchetypeGate.Kind;

  /** Catalogue nominal lane width in mm (`"457"`..`"559"` or `"615"`/`"915"`). */
  readonly lane?: AutoMovieArchetypeGate.Passage;

  /** Whether dimensions follow published specs or author specimen figures. Default `"published"`. */
  readonly sizes?: "published" | "specimen";

  /** Hub and wing build dimensions over {@link GATE_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeGate.IBuild>;

  /** Color overrides over {@link GATE_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeGate.Colored, string>>
  >;
}

/**
 * Declare a tripod turnstile (`barrierArm`, `armBar`, `release`) or a two-cabinet
 * speed gate (`leftWing`, `rightWing`, `release`) with `passage` and `top` sites.
 */
export function declareGatePart(
  params: IDeclareGatePartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeGate.Kind = params.kind ?? "turnstile";
  const armed: boolean = kind === "turnstile";
  const specimen: boolean = params.sizes === "specimen";
  const build: AutoMovieArchetypeGate.IBuild = {
    ...GATE_BUILD,
    ...params.build,
    hub: { ...GATE_BUILD.hub, ...params.build?.hub },
    wing: { ...GATE_BUILD.wing, ...params.build?.wing },
  };
  const colors = { ...GATE_COLORS, ...params.colors };
  const { hub, wing } = build;
  const defaultLane = armed ? "508" : "615";
  const laneTable = GATE_PASSAGES[kind] as Readonly<
    Record<string, { readonly figures: { readonly passage?: number } }>
  >;
  const laneKey =
    params.lane !== undefined && params.lane in laneTable
      ? params.lane
      : defaultLane;
  const defaultPassage: number = laneTable[laneKey]!.figures.passage!;

  const units: Partial<Record<Dimension, typeof GATE_UNITS[Dimension]>> = {
    passage: GATE_UNITS.passage,
    width: GATE_UNITS.width,
    height: GATE_UNITS.height,
    length: GATE_UNITS.length,
    barrier: GATE_UNITS.barrier,
    mass: GATE_UNITS.mass,
    ...(armed
      ? { reach: GATE_UNITS.reach, arm: GATE_UNITS.arm }
      : { wing: GATE_UNITS.wing }),
  };

  const stockBands = GATE_BANDS[kind];
  const activeBands = specimen
    ? {}
    : Object.fromEntries(
        Object.entries(stockBands).filter(([key]) => key in units),
      );

  return declareDrawnPart<Dimension>(
    {
      family: "gate",
      units: units as Readonly<Record<Dimension, typeof GATE_UNITS[Dimension]>>,
      bands: activeBands,
      limits: {
        passage: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive gate lane passage width.",
        },
        width: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive gate cabinet width.",
        },
        height: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive gate cabinet height.",
        },
        length: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive gate cabinet length.",
        },
        barrier: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive gate barrier height.",
        },
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive gate mass.",
        },
        ...(armed
          ? {
              reach: {
                minimum: hub.reach,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Turnstile arm reach exceeds the hub standoff.",
              },
              arm: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "A positive turnstile arm diameter.",
              },
            }
          : {
              wing: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "A positive speed-gate wing thickness.",
              },
            }),
      },
    },
    {
      passage: params.passage ?? defaultPassage,
      width: params.width,
      height: params.height,
      length: params.length,
      barrier: params.barrier,
      mass: params.mass ?? (armed ? 60 : 150),
      ...(armed
        ? { reach: params.reach, arm: params.arm }
        : { wing: params.wing ?? 0.02 }),
    },
    (q) => {
      const { passage, width, height, length, barrier, mass } = q;
      const halfP = M.times(0.5, passage);
      const halfW = M.times(0.5, width);
      const halfH = M.times(0.5, height);
      const cabCenter = M.plus(halfP, halfW);
      const cabinetDrawing = dressOf(FIXTURE_DETAILS.gate, "cabinet-right");

      const cabinetSolids: Record<string, IStandingBodies.Solid> = {
        "cabinet-right": {
          shape: { type: "box", width, height, depth: length },
          at: [M.times(-1, cabCenter), halfH, 0],
          material: "steel",
          color: colors.cabinet,
          share: 4,
          drawing: cabinetDrawing,
        },
        ...(armed
          ? {}
          : {
              "cabinet-left": {
                shape: { type: "box", width, height, depth: length },
                at: [cabCenter, halfH, 0],
                material: "steel",
                color: colors.cabinet,
                share: 4,
                drawing: cabinetDrawing,
              },
            }),
      };

      const bodies: Record<string, IStandingBodies.IBody> = {
        cabinets: {
          solids: cabinetSolids,
          ports: {
            mount: { at: [0, 0, 0], accepts: "base" },
          },
          sites: {
            passage: apertureSite([passage, height, length], [0, 0, 0]),
            top: padSite([width, length], [M.times(-1, cabCenter), height, 0]),
          },
        },
      };

      if (armed) {
        const face = M.times(-1, halfP);
        const rim: number = hub.radius * Math.SQRT1_2;
        const headX = M.plus(face, hub.reach);
        const armLen = M.less(q.reach, hub.reach);
        const armRadius = M.times(0.5, q.arm);
        const rotorSolids: Record<string, IStandingBodies.Solid> = {
          hub: {
            shape: {
              type: "strut",
              radius: hub.radius,
              from: {
                part: null,
                offset: {
                  x: M.less(face, rim),
                  y: M.plus(barrier, hub.reach + rim),
                  z: 0,
                },
              },
              to: {
                part: null,
                offset: { x: headX, y: barrier, z: 0 },
              },
            },
            material: "steel",
            color: colors.metal,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.gate, "hub"),
          },
          "hub-head": {
            shape: { type: "sphere", radius: hub.radius },
            at: [headX, barrier, 0],
            material: "steel",
            color: colors.metal,
            share: 0.2,
          },
        };
        for (const { id: armId, dir } of TRIPOD_ARMS) {
          rotorSolids[armId] = {
            shape: {
              type: "strut",
              radius: armRadius,
              from: { part: null, offset: { x: headX, y: barrier, z: 0 } },
              to: {
                part: null,
                offset: {
                  x: M.plus(headX, M.times(dir[0], armLen)),
                  y: M.plus(barrier, M.times(dir[1], armLen)),
                  z: M.times(dir[2], armLen),
                },
              },
            },
            material: "steel",
            color: colors.metal,
            share: 0.3,
            drawing: dressOf(FIXTURE_DETAILS.gate, armId),
          };
        }
        bodies["rotor"] = {
          solids: rotorSolids,
          sites: {
            armBar: gripSite(
              M.times(0.5, armLen),
              armRadius,
              [M.plus(headX, M.times(0.75, armLen)), barrier, 0],
              facing("+y", "+x"),
            ),
          },
        };

        return declareStandingBodies({
          base: "cabinets",
          totalKg: mass,
          bodies,
          joints: {
            barrierArm: {
              type: "hinge",
              parent: "cabinets",
              child: "rotor",
              at: [headX, barrier, 0],
              turn: HUB_TURN,
              range: [0, hub.turn],
            },
          },
          exports: {
            controls: {
              release: { channel: "release" },
            },
          },
          rig: tieTripodArms<string>("barrierArm", hub.turn),
        });
      }

      // Speed gate with two counter-swinging wings on side posts.
      const axis = M.less(halfP, wing.post / 2);
      const leafW = M.less(axis, wing.gap / 2);
      const tall = M.less(barrier, wing.foot);
      const wingY = M.plus(wing.foot, M.times(0.5, tall));
      const postDrawing = dressOf(FIXTURE_DETAILS.gate, "post-left");
      const wingDrawing = dressOf(FIXTURE_DETAILS.gate, "wing-left");

      const wingDefs = [
        { name: "left", joint: "leftWing", sign: 1 as const },
        { name: "right", joint: "rightWing", sign: -1 as const },
      ] as const;

      const joints: Record<string, IStandingBodies.IJoint> = {};
      for (const { name, joint, sign } of wingDefs) {
        const postX = M.times(sign, axis);
        const wingCenterX = M.times(sign, M.less(axis, M.times(0.5, leafW)));
        bodies[joint] = {
          solids: {
            [`post-${name}`]: {
              shape: { type: "cylinder", radius: wing.post / 2, height: tall },
              at: [postX, wingY, 0],
              material: "steel",
              color: colors.metal,
              share: 0.3,
              drawing: postDrawing,
            },
            [`wing-${name}`]: {
              shape: {
                type: "box",
                width: leafW,
                height: tall,
                depth: q.wing,
              },
              at: [wingCenterX, wingY, 0],
              material: "glass",
              color: colors.wing,
              share: 0.8,
              drawing: wingDrawing,
            },
          },
        };
        joints[joint] = {
          type: "hinge",
          parent: "cabinets",
          child: joint,
          at: [postX, wingY, 0],
          turn: facing(sign > 0 ? "+y" : "-y", sign > 0 ? "-x" : "+x"),
          range: [-wing.swing, wing.swing],
        };
      }

      return declareStandingBodies({
        base: "cabinets",
        totalKg: mass,
        bodies,
        joints,
        exports: {
          controls: {
            release: { channel: "release" },
          },
        },
        rig: {
          channels: [releaseChannel("release")],
          couplings: wingDefs.map(({ joint }) =>
            shutUntilAny<string>(joint, [{ by: "release" }]),
          ),
        },
      });
    },
  );
}
