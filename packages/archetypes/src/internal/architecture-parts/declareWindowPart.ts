import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { MEASURE } from "../authored-measures/MEASURE";
import { WINDOW_BANDS } from "../building-openings/WINDOW_BANDS";
import { WINDOW_BUILD } from "../building-openings/WINDOW_BUILD";
import { WINDOW_COLORS } from "../building-openings/WINDOW_COLORS";
import { WINDOW_SASHES } from "../building-openings/WINDOW_SASHES";
import { WINDOW_UNITS } from "../building-openings/WINDOW_UNITS";
import { windowHandleConstraints } from "../building-openings/windowHandleConstraints";
import { windowRailLaws } from "../building-openings/windowRailLaws";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareWindowPartParams } from "./IDeclareWindowPartParams";
import { apertureSite } from "./apertureSite";
import { edgeSite } from "./edgeSite";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeWindow.DrawDimension;

/**
 * Declare a casement, hung or sliding window above its floor-level sill wall
 * or fitted directly into a wall opening (`sillHeight` omitted).
 */
export function declareWindowPart(
  params: IDeclareWindowPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeWindow.Kind = params.kind ?? "casement";
  const build: AutoMovieArchetypeWindow.IBuild = {
    ...WINDOW_BUILD,
    ...params.build,
    handle: { ...WINDOW_BUILD.handle, ...params.build?.handle },
  };
  const colors = { ...WINDOW_COLORS, ...params.colors };
  const { rail, depth, pane, wall, frame, handle } = build;
  const shared = WINDOW_SASHES[kind];
  const paired: boolean = shared !== null;
  const rises: boolean = shared === "height";
  const walled: boolean = params.sillHeight !== undefined;
  const breaks: boolean = params.fractureEnergy !== undefined;

  const assembled = declareDrawnPart<Dimension>(
    {
      family: "window",
      units: { ...WINDOW_UNITS, stilesWidth: "m", railsHeight: "m" },
      bands: walled ? WINDOW_BANDS[kind] : {},
      constraints: rises ? [] : windowHandleConstraints(walled, handle.radius),
      limits: {
        width: {
          minimum: "stilesWidth",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Opening width must exceed the sashes' stiles.",
        },
        height: {
          minimum: "railsHeight",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Opening height must exceed the sashes' rails.",
        },
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive window mass.",
        },
        ...(walled
          ? {
              sillHeight: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "A positive sill height above the floor.",
              },
            }
          : {}),
        ...(paired
          ? {
              travel: {
                minimum: 0,
                maximum: rises ? ("height" as const) : ("width" as const),
                open: "minimum",
                unit: "m",
                source: "Positive sash travel within the opening.",
              },
            }
          : {
              swing: {
                minimum: 0,
                maximum: 180,
                open: "minimum",
                unit: "degrees",
                source: "Positive outward casement swing angle.",
              },
            }),
      },
      // Bind the rail spans before comparing either opening dimension. A hung
      // sash carries the handle on its bottom rail. Other unwalled sashes use
      // the middle of the opening when the caller gives no handle height.
      laws: {
        ...windowRailLaws(shared, rail),
        ...(walled || rises ? {} : {
          handleHeight: { operator: "*", left: 0.5, right: { dimension: "height" } },
        }),
      },
    },
    {
      width: params.width ?? 0.9,
      height: params.height ?? 1.05,
      mass: params.mass ?? 40,
      sillHeight: params.sillHeight,
      handleHeight: params.handleHeight,
      travel: params.travel ?? (paired ? (rises ? 0.4 : 0.25) : undefined),
      swing: params.swing ?? (paired ? undefined : 90),
    },
    (q) => {
      const { width, height, mass } = q;
      const sillY: PartMeasure = walled ? q.sillHeight : 0;
      const halfW = MEASURE.times(0.5, width);
      const headY = MEASURE.plus(sillY, height);
      const jambH = MEASURE.plus(height, frame);
      const sashW: PartMeasure =
        shared === "width" ? MEASURE.plus(halfW, MEASURE.times(0.5, rail)) : width;
      const sashH: PartMeasure =
        shared === "height" ? MEASURE.plus(MEASURE.times(0.5, height), MEASURE.times(0.5, rail)) : height;
      const trackZ = paired ? MEASURE.times(0.5, depth) : 0;

      const makeSashSolids = (
        prefix: string,
        glassId: string,
        minX: PartMeasure,
        minY: PartMeasure,
        z: PartMeasure,
      ): Record<string, IStandingBodies.Solid> => {
        const clearW = MEASURE.less(sashW, MEASURE.times(2, rail));
        const clearH = MEASURE.less(sashH, MEASURE.times(2, rail));
        const cx = MEASURE.plus(minX, MEASURE.times(0.5, sashW));
        const cy = MEASURE.plus(minY, MEASURE.times(0.5, sashH));
        return {
          [`${prefix}-left`]: {
            shape: { type: "box", width: rail, height: sashH, depth },
            at: [MEASURE.plus(minX, MEASURE.times(0.5, rail)), cy, z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-left`),
          },
          [`${prefix}-right`]: {
            shape: { type: "box", width: rail, height: sashH, depth },
            at: [MEASURE.less(MEASURE.plus(minX, sashW), MEASURE.times(0.5, rail)), cy, z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-right`),
          },
          [`${prefix}-bottom`]: {
            shape: { type: "box", width: clearW, height: rail, depth },
            at: [cx, MEASURE.plus(minY, MEASURE.times(0.5, rail)), z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-bottom`),
          },
          [`${prefix}-top`]: {
            shape: { type: "box", width: clearW, height: rail, depth },
            at: [cx, MEASURE.less(MEASURE.plus(minY, sashH), MEASURE.times(0.5, rail)), z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-top`),
          },
          [glassId]: {
            shape: { type: "box", width: clearW, height: clearH, depth: pane },
            at: [cx, cy, z],
            material: "glass",
            color: colors.glass,
            share: 0.8,
          },
        };
      };

      const frameSolids: Record<string, IStandingBodies.Solid> = {
        ...(walled
          ? {
              wall: {
                shape: {
                  type: "box",
                  width: MEASURE.plus(width, MEASURE.times(2, frame)),
                  height: sillY,
                  depth: wall,
                },
                at: [0, MEASURE.times(0.5, sillY), 0],
                material: "wood",
                color: colors.frame,
                share: 2,
                drawing: dressOf(FIXTURE_DETAILS.window, "wall"),
              },
            }
          : {}),
        "jamb-left": {
          shape: { type: "box", width: frame, height: jambH, depth: wall },
          at: [MEASURE.plus(halfW, MEASURE.times(0.5, frame)), MEASURE.plus(sillY, MEASURE.times(0.5, jambH)), 0],
          material: "wood",
          color: colors.frame,
          share: 0.8,
          drawing: dressOf(FIXTURE_DETAILS.window, "jamb-left"),
        },
        "jamb-right": {
          shape: { type: "box", width: frame, height: jambH, depth: wall },
          at: [MEASURE.times(-1, MEASURE.plus(halfW, MEASURE.times(0.5, frame))), MEASURE.plus(sillY, MEASURE.times(0.5, jambH)), 0],
          material: "wood",
          color: colors.frame,
          share: 0.8,
          drawing: dressOf(FIXTURE_DETAILS.window, "jamb-right"),
        },
        head: {
          shape: { type: "box", width, height: frame, depth: wall },
          at: [0, MEASURE.plus(headY, MEASURE.times(0.5, frame)), 0],
          material: "wood",
          color: colors.frame,
          share: 0.8,
          drawing: dressOf(FIXTURE_DETAILS.window, "head"),
        },
        ...(paired
          ? makeSashSolids(
              "fixed-sash",
              "fixed-pane",
              MEASURE.times(-1, halfW),
              MEASURE.less(headY, sashH),
              MEASURE.times(-1, trackZ),
            )
          : {}),
      };

      const movingMinX = MEASURE.less(halfW, sashW);
      const handleX: PartMeasure = rises
        ? 0
        : paired
          ? MEASURE.less(halfW, handle.inset)
          : MEASURE.plus(MEASURE.times(-1, halfW), handle.inset);
      const handleY: PartMeasure = rises
        ? MEASURE.plus(sillY, handle.rise)
        : q.handleHeight;
      const handleZ = MEASURE.plus(trackZ, MEASURE.times(0.5, depth), handle.stand);
      const mountZ = MEASURE.plus(trackZ, MEASURE.times(0.5, depth), MEASURE.times(0.5, handle.stand));

      const sashSolids: Record<string, IStandingBodies.Solid> = {
        ...makeSashSolids("sash", "pane", movingMinX, sillY, trackZ),
        handle: {
          shape: {
            type: "cylinder",
            radius: handle.radius,
            height: handle.length,
          },
          at: [handleX, handleY, handleZ],
          turn: facing("+x", "+y"),
          material: "steel",
          color: colors.handle,
          share: 0.1,
          drawing: dressOf(FIXTURE_DETAILS.window, "handle"),
        },
        "handle-mount-right": {
          shape: {
            type: "cylinder",
            radius: handle.mount,
            height: handle.stand,
          },
          at: [MEASURE.plus(handleX, MEASURE.less(handle.radius, MEASURE.times(0.5, handle.length))), handleY, mountZ],
          turn: facing("+z", "+x"),
          material: "steel",
          color: colors.handle,
          share: 0.05,
          drawing: dressOf(FIXTURE_DETAILS.window, "handle-mount-right"),
        },
        "handle-mount-left": {
          shape: {
            type: "cylinder",
            radius: handle.mount,
            height: handle.stand,
          },
          at: [MEASURE.plus(handleX, MEASURE.less(MEASURE.times(0.5, handle.length), handle.radius)), handleY, mountZ],
          turn: facing("+z", "+x"),
          material: "steel",
          color: colors.handle,
          share: 0.05,
          drawing: dressOf(FIXTURE_DETAILS.window, "handle-mount-left"),
        },
      };

      const assembly = declareStandingBodies({
        base: "frame",
        totalKg: mass,
        bodies: {
          frame: {
            solids: frameSolids,
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites: {
              sillEdge: edgeSite(width, [0, sillY, MEASURE.times(0.5, wall)]),
              aperture: apertureSite(
                [width, height, wall],
                [0, sillY, 0],
                facing("+y", "-x"),
              ),
            },
          },
          sash: {
            solids: sashSolids,
            sites: {
              grip: gripSite(
                handle.length,
                handle.radius,
                [handleX, handleY, handleZ],
                facing("+z", "+x"),
              ),
            },
          },
        },
        joints: {
          sash: !paired
            ? {
                type: "hinge",
                parent: "frame",
                child: "sash",
                at: [halfW, MEASURE.plus(sillY, MEASURE.times(0.5, sashH)), trackZ],
                turn: facing("-y", "-x"),
                range: [0, q.swing],
              }
            : {
                type: "slide",
                parent: "frame",
                child: "sash",
                at: [handleX, handleY, handleZ],
                turn: rises ? facing("+y", "+z") : facing("-x", "+z"),
                range: [0, q.travel],
              },
        },
      }, { leaves: ["sash"] });
      return breaks
        ? { ...assembly, fragments: [{ id: SHARDS, uses: ["sash/pane"] }] }
        : assembly;
    },
  );

  // The pane alone leaves the sash when a hit reaches the stated energy.
  return params.fractureEnergy === undefined ? assembled : {
    ...assembled,
    flight: { outcome: { fracture: params.fractureEnergy } },
    fragments: [{ id: SHARDS, uses: [{ use: "drawn", fragment: SHARDS }] }],
  };
}

/** What leaves a broken window. */
const SHARDS: string = "shards";
