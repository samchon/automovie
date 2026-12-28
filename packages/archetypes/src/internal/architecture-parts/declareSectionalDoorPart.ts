import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { SECTIONAL_DOOR_BUILD } from "../building-openings/SECTIONAL_DOOR_BUILD";
import { SECTIONAL_DOOR_COLORS } from "../building-openings/SECTIONAL_DOOR_COLORS";
import { SECTIONAL_DOOR_REFERENCE } from "../building-openings/SECTIONAL_DOOR_REFERENCE";
import { SECTIONAL_DOOR_UNITS } from "../building-openings/SECTIONAL_DOOR_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { facing } from "../part-templates/mechanism/facing";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import { apertureSite } from "./apertureSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeSectionalDoor.Dimension;

/** Parameters for declaring a multi-panel sectional door as a reusable part. */
export interface IDeclareSectionalDoorPartParams
  extends Partial<Record<Dimension, PartMeasure>> {
  /** Panel count, track bend, side clearance and handle overrides over {@link SECTIONAL_DOOR_BUILD}. */
  readonly build?: Partial<AutoMovieArchetypeSectionalDoor.IBuild>;

  /** Color overrides over {@link SECTIONAL_DOOR_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeSectionalDoor.Colored, string>>
  >;
}

/**
 * Declare a sectional door with stacked ribbed panels, low exterior handle,
 * curved overhead tracks, `lift` travel control, `panel0..N`, `grip0` and `passage`.
 */
export function declareSectionalDoorPart(
  params: IDeclareSectionalDoorPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeSectionalDoor.IBuild = {
    ...SECTIONAL_DOOR_BUILD,
    ...params.build,
    handle: { ...SECTIONAL_DOOR_BUILD.handle, ...params.build?.handle },
  };
  const colors = { ...SECTIONAL_DOOR_COLORS, ...params.colors };
  const { panels, radius, track, side, handle } = build;
  const lowest: number = handle.above + handle.height / 2;

  return declareDrawnPart<Dimension>(
    {
      family: "sectionalDoor",
      units: SECTIONAL_DOOR_UNITS,
      limits: authoredLimits(SECTIONAL_DOOR_UNITS, {
        width: "The sectional door closes an opening.",
        height: "The sectional door closes an opening.",
        thickness: "A sectional door panel is solid.",
        mass: "Weigh the panels and their tracks.",
      }),
      constraints: [
        {
          terms: { height: 1 / panels },
          minimum: lowest,
          reason: "The handle stands on the lowest panel.",
        },
      ],
    },
    {
      width: params.width ?? SECTIONAL_DOOR_REFERENCE.width,
      height: params.height ?? SECTIONAL_DOOR_REFERENCE.height,
      thickness: params.thickness ?? SECTIONAL_DOOR_REFERENCE.thickness,
      mass: params.mass ?? SECTIONAL_DOOR_REFERENCE.mass,
    },
    ({ width, height, thickness, mass }) => {
      const panelH = M.times(1 / panels, height);
      const halfW = M.times(0.5, width);
      const halfT = M.times(0.5, thickness);
      const near = M.less(thickness, track / 2);
      const far = M.plus(thickness, track / 2);
      const middle = M.plus(thickness, radius);
      const end = M.plus(middle, height);
      const bend = (size: number, from: number, to: number) => ({
        center: { x: middle, y: height },
        radii: { x: size, y: size },
        from,
        to,
      });
      const trackShape: IStandingBodies.ISolid["shape"] = {
        type: "extrusion",
        outer: [
          { x: near, y: 0 },
          { x: far, y: 0 },
          bend(radius - track / 2, 180, 90),
          { x: end, y: M.plus(height, radius - track / 2) },
          { x: end, y: M.plus(height, radius + track / 2) },
          bend(radius + track / 2, 90, 180),
        ],
        depth: track,
      };
      const trackX = M.plus(halfW, side + track / 2);
      const panelDrawing = dressOf(FITTING_DETAILS.sectionalDoor, "panel");
      const handleDrawing = dressOf(FITTING_DETAILS.sectionalDoor, "handle");

      const doorSolids: Record<string, IStandingBodies.Solid> = {
        handle: {
          shape: {
            type: "box",
            width: handle.width,
            height: handle.height,
            depth: handle.depth,
          },
          at: [0, handle.above, handle.depth / 2],
          material: "steel",
          color: colors.handle,
          share: 0.1,
          drawing: handleDrawing,
        },
      };
      const doorSites: Record<string, IStandingBodies.ISite> = {
        grip0: gripSite(
          handle.width,
          handle.height / 2,
          [0, handle.above, handle.depth / 2],
          facing("+z", "+x"),
        ),
      };

      for (let i = 0; i < panels; i += 1) {
        const cy = M.times(i + 0.5, panelH);
        doorSolids[`panel${i}`] = {
          shape: {
            type: "box",
            width: thickness,
            height: width,
            depth: M.less(panelH, build.joint),
          },
          at: [0, cy, M.times(-1, halfT)],
          turn: facing("-x", "-z"),
          material: "steel",
          color: colors.panel,
          share: 1,
          drawing: panelDrawing,
        };
        doorSites[`panel${i}`] = padSite(
          [width, panelH],
          [0, cy, 0],
          facing("+z", "+x"),
        );
      }

      return declareStandingBodies({
        base: "tracks",
        totalKg: mass,
        bodies: {
          tracks: {
            solids: {
              "track-left": {
                shape: trackShape,
                at: [trackX, 0, 0],
                turn: facing("+y", "-z"),
                material: "steel",
                color: colors.track,
                share: 0.4,
              },
              "track-right": {
                shape: trackShape,
                at: [M.times(-1, trackX), 0, 0],
                turn: facing("+y", "-z"),
                material: "steel",
                color: colors.track,
                share: 0.4,
              },
            },
            ports: {
              mount: { at: [0, 0, 0], accepts: "base" },
            },
            sites: {
              passage: apertureSite([width, height, thickness], [0, 0, 0]),
            },
          },
          door: {
            solids: doorSolids,
            sites: doorSites,
          },
        },
        joints: {
          lift: {
            type: "slide",
            parent: "tracks",
            child: "door",
            at: [0, 0, 0],
            range: [0, M.less(height, lowest)],
          },
        },
      });
    },
  );
}
