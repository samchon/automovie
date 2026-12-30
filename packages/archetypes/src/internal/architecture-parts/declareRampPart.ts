import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { RAMP_BANDS } from "../building-access/RAMP_BANDS";
import { RAMP_BUILD } from "../building-access/RAMP_BUILD";
import { RAMP_COLORS } from "../building-access/RAMP_COLORS";
import { RAMP_UNITS } from "../building-access/RAMP_UNITS";
import { STAIRS_BANDS } from "../building-access/STAIRS_BANDS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareRampPartParams } from "./IDeclareRampPartParams";
import { edgeSite } from "./edgeSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeRamp.Dimension;

const IDENTITY_FRAME = {
  xyz: [0, 0, 0] as const,
  xyzw: [0, 0, 0, 1] as const,
};

/**
 * Declare a straight inclined ramp rising along `+Z` with a level top landing,
 * optional side handrails (`leftRail`, `rightRail`, `leftHandrail`, `rightHandrail`),
 * `slope`, `top` and `landing` sites.
 */
export function declareRampPart(
  params: IDeclareRampPartParams = {},
): IAutoMoviePartAssembly {
  const rail: AutoMovieArchetypeRamp.Rail = params.rail ?? "both";
  const hasRails: boolean = rail !== "none";
  const build: AutoMovieArchetypeRamp.IBuild = {
    ...RAMP_BUILD,
    ...params.build,
  };
  const colors = { ...RAMP_COLORS, ...params.colors };

  return declareDrawnPart<Dimension>(
    {
      family: "ramp",
      units: RAMP_UNITS,
      bands: {
        ...RAMP_BANDS,
        ...(hasRails
          ? {
              railHeight: STAIRS_BANDS.railHeight,
              railDiameter: STAIRS_BANDS.railDiameter,
            }
          : {}),
      },
      limits: {
        width: authoredLimit("m", "The ramp is clear between its rails."),
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive ramp mass.",
        },
      },
      laws: {
        run: {
          operator: "/",
          left: { dimension: "rise" },
          right: { dimension: "slope" },
        },
        length: { type: "distance", offsets: ["run", "rise"] },
      },
    },
    {
      slope: params.slope,
      rise: params.rise,
      width: params.width ?? 1,
      mass: params.mass ?? 300,
      // A bare ramp has no rail defaults. Keep explicit sizes for the compiler's unused-input finding.
      railHeight: params.railHeight,
      railDiameter: params.railDiameter,
    },
    (q) => {
      const { run, length, rise, width, mass } = q;
      const halfW = M.times(0.5, width);
      const normal: IStandingBodies.Point = [0, run, M.times(-1, rise)];
      const section = (side: 1 | -1) => {
        const x = M.times(side, halfW);
        return [
          { x, y: 0, z: 0 },
          { x, y: 0, z: run },
          { x, y: rise, z: run },
        ] as const;
      };

      const solids: Record<string, IStandingBodies.Solid> = {
        incline: {
          shape: { type: "loft", outer: [section(-1), section(1)] },
          material: "concrete",
          color: colors.ramp,
          share: 4,
        },
        landing: {
          shape: {
            type: "box",
            width,
            height: rise,
            depth: build.landing,
          },
          at: [0, M.times(0.5, rise), M.plus(run, M.times(0.5, build.landing))],
          material: "concrete",
          color: colors.ramp,
          share: 4,
          drawing: dressOf(FIXTURE_DETAILS.ramp, "landing"),
        },
      };

      const sites: Record<string, IStandingBodies.ISite> = {
        slope: {
          ...padSite([width, length], [0, M.times(0.5, rise), M.times(0.5, run)]),
          turn: { out: normal },
        },
        top: edgeSite(width, [0, rise, run], facing("+y", "-x")),
        landing: padSite(
          [width, build.landing],
          [0, rise, M.plus(run, M.times(0.5, build.landing))],
        ),
      };

      if (!hasRails) {
        return declareStandingBodies({
          base: "ramp",
          totalKg: mass,
          bodies: { ramp: { solids, sites } },
        });
      }

      const radius = M.times(0.5, q.railDiameter);
      const levelY = M.less(q.railHeight, radius);
      const topLevelY = M.plus(rise, levelY);
      const startZ = M.times(-1, build.extension);
      const endZ = M.plus(run, build.extension);
      const railDrawing = dressOf(FIXTURE_DETAILS.ramp, "rail-left");
      const postDrawing = dressOf(FIXTURE_DETAILS.ramp, "post-low");

      const railUses: Record<string, IAutoMoviePartUse> = {};
      const railJoins: Record<string, IAutoMoviePartFixed> = {};
      const railMounts: Record<string, IAutoMoviePartPort> = {
        base: { frame: IDENTITY_FRAME, accepts: "both" },
        ramp: { frame: IDENTITY_FRAME, accepts: "support" },
      };
      const exportedPorts: Record<string, IAutoMoviePartRef> = {
        base: A.ref("frame", "base"),
        slope: A.ref("ramp", "slope"),
        top: A.ref("ramp", "top"),
        landing: A.ref("ramp", "landing"),
      };
      const exportedSites: Record<string, IAutoMoviePartRef> = {
        slope: A.ref("ramp", "slope"),
        top: A.ref("ramp", "top"),
        landing: A.ref("ramp", "landing"),
      };

      // The sloped handrail's top line sits at `railHeight` above the slope; its axis sits one
      // `radius` below that line in the slope's turned frame.
      const slopeRailPart: IAutoMoviePartAssembly = A.assemble({
        base: "mount",
        uses: {
          mount: A.use(
            A.frame(
              {
                base: { frame: IDENTITY_FRAME, accepts: "base" },
                bar: {
                  frame: { xyz: [0, M.times(-1, radius), 0], type: "facing", ...facing("+z") },
                  accepts: "support",
                },
                rail: Contact.of({
                  frame: {
                    xyz: [0, M.times(-1, radius), M.times(0.5, length)],
                    type: "facing", ...facing("+y", "+z"),
                  },
                  accepts: "support",
                },
              },
              {
                rail: {
                  frame: {
                    xyz: [0, M.times(-1, radius), M.times(0.5, length)],
                    type: "facing", ...facing("+y", "+z"),
                  },
                  shape: { type: "grip", length, radius },
                }),
              },
            ),
          ),
          bar: A.use(
            A.leaf({
              element: {
                shape: roundRod(length, radius),
                material: "steel",
                color: colors.rail,
                roughness: STOCK_ROUGHNESS,
                weight: { type: "allocated", share: 0.25 },
              },
              ports: { origin: { frame: IDENTITY_FRAME, accepts: "base" } },
              ...(railDrawing !== undefined ? { drawing: railDrawing } : {}),
            }),
          ),
        },
        joins: {
          bar: A.fixed(A.ref("mount", "bar"), A.ref("bar", "origin")),
        },
        ports: {
          base: A.ref("mount", "base"),
          rail: A.ref("mount", "rail"),
        },
        sites: {
          rail: A.ref("mount", "rail"),
        },
      });

      for (const { side, sign } of [
        { side: "left", sign: 1 as const },
        { side: "right", sign: -1 as const },
      ] as const) {
        if (rail !== "both" && rail !== side) continue;
        const x = M.times(sign, M.plus(halfW, radius));
        solids[`rail-foot-${side}`] = {
          shape: roundRod(build.extension, radius),
          at: [x, levelY, startZ],
          turn: facing("+z"),
          material: "steel",
          color: colors.rail,
          share: 0.25,
          drawing: railDrawing,
        };
        solids[`rail-top-${side}`] = {
          shape: roundRod(build.extension, radius),
          at: [x, topLevelY, run],
          turn: facing("+z"),
          material: "steel",
          color: colors.rail,
          share: 0.25,
          drawing: railDrawing,
        };
        solids[`post-low-${side}`] = {
          shape: roundRod(levelY, radius),
          at: [x, 0, startZ],
          material: "steel",
          color: colors.rail,
          share: 0.25,
          drawing: postDrawing,
        };
        solids[`post-mid-${side}`] = {
          shape: roundRod(levelY, radius),
          at: [x, M.times(0.5, rise), M.times(0.5, run)],
          material: "steel",
          color: colors.rail,
          share: 0.25,
          drawing: postDrawing,
        };
        solids[`post-high-${side}`] = {
          shape: roundRod(topLevelY, radius),
          at: [x, 0, endZ],
          material: "steel",
          color: colors.rail,
          share: 0.25,
          drawing: postDrawing,
        };
        const useKey = `rail-${side}`;
        railMounts[useKey] = {
          frame: {
            type: "facing",
            xyz: [x, q.railHeight, 0],
            out: normal,
          },
          accepts: "support",
        };
        railUses[useKey] = A.use(slopeRailPart);
        railJoins[useKey] = A.fixed(A.ref("frame", useKey), A.ref(useKey, "base"));
        exportedPorts[`${side}Rail`] = A.ref(useKey, "rail");
        exportedPorts[`${side}Handrail`] = A.ref(useKey, "rail");
        exportedSites[`${side}Rail`] = A.ref(useKey, "rail");
        exportedSites[`${side}Handrail`] = A.ref(useKey, "rail");
      }

      const rampBody = declareStandingBodies({
        base: "ramp",
        bodies: { ramp: { solids, sites } },
      });

      return A.assemble({
        base: "frame",
        ...(rail === "both" ? { rig: { symmetries: sidesAlike([["leftRail", "rightRail"], ["leftHandrail", "rightHandrail"]]) } } : {}),
        uses: {
          frame: A.use(A.frame(railMounts)),
          ramp: A.use(rampBody),
          ...railUses,
        },
        joins: {
          ramp: A.fixed(A.ref("frame", "ramp"), A.ref("ramp", "base")),
          ...railJoins,
        },
        ports: exportedPorts,
        sites: exportedSites,
        totalKg: mass,
      });
    },
  );
}
