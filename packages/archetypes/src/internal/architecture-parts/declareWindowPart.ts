import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeWindow } from "../../models/architecture/building/AutoMovieArchetypeWindow";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { WINDOW_BANDS } from "../building-openings/WINDOW_BANDS";
import { WINDOW_BUILD } from "../building-openings/WINDOW_BUILD";
import { WINDOW_COLORS } from "../building-openings/WINDOW_COLORS";
import { WINDOW_SASHES } from "../building-openings/WINDOW_SASHES";
import { WINDOW_UNITS } from "../building-openings/WINDOW_UNITS";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { dressOf } from "../sport-parts/dressOf";
import { apertureSite } from "./apertureSite";
import { edgeSite } from "./edgeSite";
import { gripSite } from "./gripSite";

type Dimension = AutoMovieArchetypeWindow.Dimension;

/** Parameters for declaring a casement, hung or sliding window as a reusable part. */
export interface IDeclareWindowPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Sash kind (`"casement"`, `"hung"`, `"sliding"`). Default `"casement"`. */
  readonly kind?: AutoMovieArchetypeWindow.Kind;

  /** Build dimensions over {@link WINDOW_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeWindow.IBuild>;

  /** Color overrides over {@link WINDOW_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeWindow.Colored, string>>
  >;
}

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
  const railsW: number = (shared === "width" ? 3 : 2) * rail;
  const railsH: number = (shared === "height" ? 3 : 2) * rail;

  const units: Partial<Record<Dimension, typeof WINDOW_UNITS[Dimension]>> = {
    width: WINDOW_UNITS.width,
    height: WINDOW_UNITS.height,
    mass: WINDOW_UNITS.mass,
    ...(walled ? { sillHeight: WINDOW_UNITS.sillHeight } : {}),
    ...(rises ? {} : { handleHeight: WINDOW_UNITS.handleHeight }),
    ...(paired ? { travel: WINDOW_UNITS.travel } : { swing: WINDOW_UNITS.swing }),
    ...(params.fractureEnergy !== undefined
      ? { fractureEnergy: WINDOW_UNITS.fractureEnergy }
      : {}),
  };

  const activeBands = walled
    ? Object.fromEntries(
        Object.entries(WINDOW_BANDS[kind]).filter(([key]) => key in units),
      )
    : {};

  const assembled = declareDrawnPart<Dimension>(
    {
      family: "window",
      units: units as Readonly<Record<Dimension, typeof WINDOW_UNITS[Dimension]>>,
      bands: activeBands,
      limits: {
        width: {
          minimum: railsW,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Opening width must exceed the sashes' stiles.",
        },
        height: {
          minimum: railsH,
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
        ...(params.fractureEnergy !== undefined
          ? {
              fractureEnergy: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "J",
                source: "Positive pane fracture calibration.",
              },
            }
          : {}),
      },
      ...(walled || rises
        ? {}
        : {
            laws: {
              handleHeight: {
                operator: "*",
                left: 0.5,
                right: { dimension: "height" },
              },
            },
          }),
    },
    {
      width: params.width ?? 0.9,
      height: params.height ?? 1.05,
      mass: params.mass ?? 40,
      ...(walled ? { sillHeight: params.sillHeight } : {}),
      ...(rises ? {} : { handleHeight: params.handleHeight }),
      ...(paired
        ? { travel: params.travel ?? (rises ? 0.4 : 0.25) }
        : { swing: params.swing ?? 90 }),
      ...(params.fractureEnergy !== undefined
        ? { fractureEnergy: params.fractureEnergy }
        : {}),
    },
    (q) => {
      const { width, height, mass } = q;
      const sillY: PartMeasure = walled ? q.sillHeight : 0;
      const halfW = M.times(0.5, width);
      const headY = M.plus(sillY, height);
      const jambH = M.plus(height, frame);
      const sashW: PartMeasure =
        shared === "width" ? M.plus(halfW, rail / 2) : width;
      const sashH: PartMeasure =
        shared === "height" ? M.plus(M.times(0.5, height), rail / 2) : height;
      const trackZ: number = paired ? depth / 2 : 0;

      const makeSashSolids = (
        prefix: string,
        glassId: string,
        minX: PartMeasure,
        minY: PartMeasure,
        z: number,
      ): Record<string, IStandingBodies.Solid> => {
        const clearW = M.less(sashW, 2 * rail);
        const clearH = M.less(sashH, 2 * rail);
        const cx = M.plus(minX, M.times(0.5, sashW));
        const cy = M.plus(minY, M.times(0.5, sashH));
        return {
          [`${prefix}-left`]: {
            shape: { type: "box", width: rail, height: sashH, depth },
            at: [M.plus(minX, rail / 2), cy, z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-left`),
          },
          [`${prefix}-right`]: {
            shape: { type: "box", width: rail, height: sashH, depth },
            at: [M.less(M.plus(minX, sashW), rail / 2), cy, z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-right`),
          },
          [`${prefix}-bottom`]: {
            shape: { type: "box", width: clearW, height: rail, depth },
            at: [cx, M.plus(minY, rail / 2), z],
            material: "wood",
            color: colors.frame,
            share: 0.4,
            drawing: dressOf(FIXTURE_DETAILS.window, `${prefix}-bottom`),
          },
          [`${prefix}-top`]: {
            shape: { type: "box", width: clearW, height: rail, depth },
            at: [cx, M.less(M.plus(minY, sashH), rail / 2), z],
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
                  width: M.plus(width, 2 * frame),
                  height: sillY,
                  depth: wall,
                },
                at: [0, M.times(0.5, sillY), 0],
                material: "wood",
                color: colors.frame,
                share: 2,
                drawing: dressOf(FIXTURE_DETAILS.window, "wall"),
              },
            }
          : {}),
        "jamb-left": {
          shape: { type: "box", width: frame, height: jambH, depth: wall },
          at: [M.plus(halfW, frame / 2), M.plus(sillY, M.times(0.5, jambH)), 0],
          material: "wood",
          color: colors.frame,
          share: 0.8,
          drawing: dressOf(FIXTURE_DETAILS.window, "jamb-left"),
        },
        "jamb-right": {
          shape: { type: "box", width: frame, height: jambH, depth: wall },
          at: [M.times(-1, M.plus(halfW, frame / 2)), M.plus(sillY, M.times(0.5, jambH)), 0],
          material: "wood",
          color: colors.frame,
          share: 0.8,
          drawing: dressOf(FIXTURE_DETAILS.window, "jamb-right"),
        },
        head: {
          shape: { type: "box", width, height: frame, depth: wall },
          at: [0, M.plus(headY, frame / 2), 0],
          material: "wood",
          color: colors.frame,
          share: 0.8,
          drawing: dressOf(FIXTURE_DETAILS.window, "head"),
        },
        ...(paired
          ? makeSashSolids(
              "fixed-sash",
              "fixed-pane",
              M.times(-1, halfW),
              M.less(headY, sashH),
              -trackZ,
            )
          : {}),
      };

      const movingMinX = M.less(halfW, sashW);
      const handleX: PartMeasure = rises
        ? 0
        : paired
          ? M.less(halfW, handle.inset)
          : M.plus(M.times(-1, halfW), handle.inset);
      const handleY: PartMeasure = rises
        ? M.plus(sillY, handle.rise)
        : q.handleHeight;
      const handleZ: number = trackZ + depth / 2 + handle.stand;
      const mountZ: number = trackZ + depth / 2 + handle.stand / 2;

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
          at: [M.plus(handleX, handle.radius - handle.length / 2), handleY, mountZ],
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
          at: [M.plus(handleX, handle.length / 2 - handle.radius), handleY, mountZ],
          turn: facing("+z", "+x"),
          material: "steel",
          color: colors.handle,
          share: 0.05,
          drawing: dressOf(FIXTURE_DETAILS.window, "handle-mount-left"),
        },
      };

      return declareStandingBodies({
        base: "frame",
        totalKg: mass,
        bodies: {
          frame: {
            solids: frameSolids,
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites: {
              sillEdge: edgeSite(width, [0, sillY, wall / 2]),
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
                at: [halfW, M.plus(sillY, M.times(0.5, sashH)), trackZ],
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
      });
    },
  );

  return assembled;
}
