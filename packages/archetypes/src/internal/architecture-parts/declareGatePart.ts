import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameFacing,
} from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { GATE_BANDS } from "../building-openings/GATE_BANDS";
import { GATE_REFERENCE } from "../building-openings/GATE_REFERENCE";
import { GATE_BUILD } from "../building-openings/GATE_BUILD";
import { GATE_COLORS } from "../building-openings/GATE_COLORS";
import { GATE_PASSAGES } from "../building-openings/GATE_PASSAGES";
import { GATE_UNITS } from "../building-openings/GATE_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { placedPort } from "../part-templates/placedPort";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { AutoMovieArchetypeDrive as Drive } from "../../templates/AutoMovieArchetypeDrive";
import { dressOf } from "../sport-parts/dressOf";
import { tieTripodArms } from "../turnstile/tieTripodArms";
import type { IDeclareGatePartParams } from "./IDeclareGatePartParams";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeGate.Dimension | "hubReach" | "shaft";

const IDENTITY_FRAME = {
  xyz: [0, 0, 0] as const,
  xyzw: [0, 0, 0, 1] as const,
};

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
  const useLaneChoice: boolean =
    params.lane !== undefined || params.passage === undefined;

  return declareDrawnPart<Dimension>(
    {
      family: "gate",
      units: { ...GATE_UNITS, hubReach: "m", shaft: "m" },
      ...(armed ? {
        laws: {
          shaft: { type: "distance", offsets: ["hubReach", "hubReach"] } as const,
        },
      } : {}),
      bands: specimen ? {} : GATE_BANDS[kind],
      ...(useLaneChoice
        ? {
            choices: {
              lane: {
                value: params.lane ?? defaultLane,
                options: GATE_PASSAGES[kind],
              },
            },
          }
        : {}),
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
      passage: params.passage,
      hubReach: armed ? hub.reach : undefined,
      width: params.width,
      height: params.height,
      length: params.length,
      barrier: params.barrier,
      mass: params.mass ?? (armed ? GATE_REFERENCE.turnstile.mass : GATE_REFERENCE.speedGate.mass),
      // Only an installed wing has a reference thickness. Keep unused inputs visible.
      reach: params.reach,
      arm: params.arm,
      wing: params.wing ?? (armed ? undefined : GATE_REFERENCE.speedGate.wing),
    },
    (q) => {
      const { passage, width, height, length, barrier, mass } = q;
      const halfP = M.times(0.5, passage);
      const halfW = M.times(0.5, width);
      const halfH = M.times(0.5, height);
      const cabCenter = M.plus(halfP, halfW);
      const cabinetDrawing = dressOf(FIXTURE_DETAILS.gate, "cabinet-right");

      if (armed) {
        const face = M.times(-1, halfP);
        const headX = M.plus(face, q.hubReach);
        const armLen = M.less(q.reach, q.hubReach);
        const armRadius = M.times(0.5, q.arm);
        // Hub shaft extends back along the 45° axis past the cabinet face so its rim leaves no gap.
        const hubLength = M.plus(q.shaft, hub.radius);
        const hubFrame: IAutoMovieModelDeclaration.IBind<
          IAutoMoviePartFrameFacing,
          string
        > = {
          type: "facing",
          xyz: [headX, barrier, 0],
          out: [1, -1, 0],
          along: [1, 1, 0],
        };
        const armBarFrame: IAutoMovieModelDeclaration.IBind<
          IAutoMoviePartFrameFacing,
          string
        > = {
          type: "facing",
          xyz: [0, M.times(0.25, armLen), 0],
          out: [1, 0, 0],
          along: [0, 1, 0],
        };
        const singleArm: IAutoMoviePartAssembly = A.assemble({
          base: "root",
          uses: {
            root: A.use(
              A.frame({
                base: { frame: IDENTITY_FRAME, accepts: "base" },
                mount: {
                  frame: {
                    type: "turns",
                    xyz: [0, 0, 0],
                    turns: [{ axis: "z", degrees: -45 }],
                  },
                  accepts: "support",
                },
              }),
            ),
            bar: A.use(
              A.leaf({
                element: {
                  shape: { type: "cylinder", radius: armRadius, height: armLen },
                  material: "steel",
                  color: colors.metal,
                  roughness: STOCK_ROUGHNESS,
                  weight: { type: "allocated", share: 0.3 },
                },
                ports: {
                  origin: {
                    frame: { xyz: [0, M.times(-0.5, armLen), 0], xyzw: [0, 0, 0, 1] },
                    accepts: "base",
                  },
                  armBar: { frame: armBarFrame, accepts: "support" },
                },
                sites: {
                  armBar: Contact.of({
                    frame: armBarFrame,
                    shape: { type: "grip", length: M.times(0.5, armLen), radius: armRadius },
                  }),
                },
                drawing: dressOf(FIXTURE_DETAILS.gate, "arm"),
              }),
            ),
          },
          joins: {
            bar: A.fixed(A.ref("root", "mount"), A.ref("bar", "origin")),
          },
          ports: {
            base: A.ref("root", "base"),
            armBar: A.ref("bar", "armBar"),
          },
          sites: {
            armBar: A.ref("bar", "armBar"),
          },
        });
        const rotor: IAutoMoviePartAssembly = A.assemble({
          base: "pivot",
          uses: {
            pivot: A.use(
              A.frame({
                base: { frame: IDENTITY_FRAME, accepts: "base" },
                shaft: {
                  frame: { xyz: [0, M.times(-0.5, hubLength), 0], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                head: { frame: IDENTITY_FRAME, accepts: "support" },
              }),
            ),
            hub: A.use(
              A.leaf({
                element: {
                  shape: { type: "cylinder", radius: hub.radius, height: hubLength },
                  material: "steel",
                  color: colors.metal,
                  roughness: STOCK_ROUGHNESS,
                  weight: { type: "allocated", share: 0.4 },
                },
                ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
                drawing: dressOf(FIXTURE_DETAILS.gate, "hub"),
              }),
            ),
            "hub-head": A.use(
              A.leaf({
                element: {
                  shape: { type: "sphere", radius: hub.radius },
                  material: "steel",
                  color: colors.metal,
                  roughness: STOCK_ROUGHNESS,
                  weight: { type: "allocated", share: 0.2 },
                },
                ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
              }),
            ),
            arms: A.use(singleArm, {
              course: {
                shape: { type: "circle" },
                count: 3,
                keys: ["arm", "arm-hanging-1", "arm-hanging-2"],
              },
            }),
          },
          joins: {
            hub: A.fixed(A.ref("pivot", "shaft"), A.ref("hub", "origin")),
            "hub-head": A.fixed(A.ref("pivot", "head"), A.ref("hub-head", "origin")),
          },
          ports: {
            base: A.ref("pivot", "base"),
            armBar: A.ref("arms", "armBar", "arm"),
          },
          sites: {
            armBar: A.ref("arms", "armBar", "arm"),
          },
        });
        const passageSite = apertureSite([passage, height, length], [0, 0, 0]);
        const topSite = padSite([width, length], [M.times(-1, cabCenter), height, 0]);
        const passagePort = placedPort({ at: passageSite.at, turn: passageSite.turn });
        const topPort = placedPort({ at: topSite.at, turn: topSite.turn });
        const { at: _pa, turn: _pt, ...passageSurface } = passageSite;
        const { at: _ta, turn: _tt, ...topSurface } = topSite;
        return A.assemble({
          base: "cabinets",
          uses: {
            cabinets: A.use(
              A.frame(
                {
                  base: placedPort({ accepts: "both" }),
                  mount: placedPort({ at: [0, 0, 0], accepts: "base" }),
                  "solid/cabinet-right": placedPort({
                    at: [M.times(-1, cabCenter), halfH, 0],
                  }),
                  "joint/barrierArm": { frame: hubFrame, accepts: "support" },
                  passage: passagePort,
                  top: topPort,
                },
                {
                  passage: { frame: passagePort.frame, ...passageSurface },
                  top: { frame: topPort.frame, ...topSurface },
                },
              ),
            ),
            "cabinets/cabinet-right": A.use(
              A.leaf({
                element: {
                  shape: { type: "box", width, height, depth: length },
                  material: "steel",
                  color: colors.cabinet,
                  roughness: STOCK_ROUGHNESS,
                  weight: { type: "allocated", share: 4 },
                },
                ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
                ...(cabinetDrawing !== undefined ? { drawing: cabinetDrawing } : {}),
              }),
            ),
            rotor: A.use(rotor),
          },
          joins: {
            "cabinets/cabinet-right": A.fixed(
              A.ref("cabinets", "solid/cabinet-right"),
              A.ref("cabinets/cabinet-right", "origin"),
            ),
            barrierArm: {
              type: "hinge",
              from: A.ref("cabinets", "joint/barrierArm"),
              to: A.ref("rotor", "base"),
              range: [0, hub.turn],
            },
          },
          ports: {
            base: A.ref("cabinets", "base"),
            mount: A.ref("cabinets", "mount"),
            passage: A.ref("cabinets", "passage"),
            top: A.ref("cabinets", "top"),
            armBar: A.ref("rotor", "armBar"),
          },
          sites: {
            passage: A.ref("cabinets", "passage"),
            top: A.ref("cabinets", "top"),
            armBar: A.ref("rotor", "armBar"),
          },
          controls: {
            barrierArm: { joint: "barrierArm" },
            release: { channel: "release" },
          },
          totalKg: mass,
          rig: tieTripodArms<string>("barrierArm", hub.turn),
        });
      }

      const cabinetSolids: Record<string, IStandingBodies.Solid> = {
        "cabinet-right": {
          shape: { type: "box", width, height, depth: length },
          at: [M.times(-1, cabCenter), halfH, 0],
          material: "steel",
          color: colors.cabinet,
          share: 4,
          drawing: cabinetDrawing,
        },
        "cabinet-left": {
          shape: { type: "box", width, height, depth: length },
          at: [cabCenter, halfH, 0],
          material: "steel",
          color: colors.cabinet,
          share: 4,
          drawing: cabinetDrawing,
        },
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

      // Speed gate with two counter-swinging wings on side posts.
      const axis = M.less(halfP, M.times(0.5, wing.post));
      const leafW = M.less(axis, M.times(0.5, wing.gap));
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
              shape: { type: "cylinder", radius: M.times(0.5, wing.post), height: tall },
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
          range: [M.times(-1, wing.swing), wing.swing],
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
            Drive.catchAtHome({ id: `${joint}Catch`, leader: "release", follower: joint }),
          ),
        },
      }, { leaves: wingDefs.map(({ joint }) => joint) });
    },
  );
}
