import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSectionalDoor } from "../../models/architecture/building/AutoMovieArchetypeSectionalDoor";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { SECTIONAL_DOOR_BUILD } from "../building-openings/SECTIONAL_DOOR_BUILD";
import { SECTIONAL_DOOR_COLORS } from "../building-openings/SECTIONAL_DOOR_COLORS";
import { SECTIONAL_DOOR_REFERENCE } from "../building-openings/SECTIONAL_DOOR_REFERENCE";
import { sectionalDoorDraw } from "../building-openings/sectionalDoorDraw";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { partPort } from "../part-templates/partPort";
import { facing } from "../part-templates/mechanism/facing";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareSectionalDoorPartParams } from "./IDeclareSectionalDoorPartParams";
import { apertureSite } from "./apertureSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeSectionalDoor.DrawDimension;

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
  const { radius, track, side, handle } = build;

  const { draw, handleTop } = sectionalDoorDraw(handle);
  return declareDrawnPart<Dimension>(
    draw,
    {
      panels: build.panels,
      width: params.width ?? SECTIONAL_DOOR_REFERENCE.width,
      height: params.height ?? SECTIONAL_DOOR_REFERENCE.height,
      thickness: params.thickness ?? SECTIONAL_DOOR_REFERENCE.thickness,
      mass: params.mass ?? SECTIONAL_DOOR_REFERENCE.mass,
    },
    ({ width, height, thickness, mass, panels }) => {
      const panelH = { operator: "/", left: height, right: panels } as const;
      const halfW = MEASURE.times(0.5, width);
      const halfT = MEASURE.times(0.5, thickness);
      const halfTrack = MEASURE.times(0.5, track);
      const inner = MEASURE.less(radius, halfTrack);
      const outerRadius = MEASURE.plus(radius, halfTrack);
      const near = MEASURE.less(thickness, halfTrack);
      const far = MEASURE.plus(thickness, halfTrack);
      const middle = MEASURE.plus(thickness, radius);
      const end = MEASURE.plus(middle, height);
      const bend = (size: IStandingBodies.Measure, from: number, to: number) => ({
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
          bend(inner, 180, 90),
          { x: end, y: MEASURE.plus(height, inner) },
          { x: end, y: MEASURE.plus(height, outerRadius) },
          bend(outerRadius, 90, 180),
        ],
        depth: track,
      };
      const trackX = MEASURE.plus(halfW, MEASURE.plus(side, halfTrack));
      const panelDrawing = dressOf(FITTING_DETAILS.sectionalDoor, "panel");
      const handleDrawing = dressOf(FITTING_DETAILS.sectionalDoor, "handle");

      // In the course frame +Z climbs the track, +X points inwards and +Y points right.
      const halfPanel = MEASURE.times(0.5, panelH);
      const outer = MEASURE.times(-1, thickness);
      const course = {
        shape: {
          type: "path",
          link: panelH,
          sharedEnds: true,
          pieces: [
            { length: MEASURE.less(height, halfPanel) },
            { radius, turn: 90 },
            { length: height },
          ],
        },
        travels: { by: "lift", step: "distance" },
      } as const;
      const panel = declareStandingBodies({
        base: "sheet",
        bodies: {
          sheet: {
            solids: {
              face: {
                shape: {
                  type: "box", width: thickness, height: width,
                  depth: MEASURE.less(panelH, build.joint),
                },
                at: [MEASURE.times(-1, halfT), 0, 0],
                material: "steel", color: colors.panel, share: 1, drawing: panelDrawing,
              },
            },
            sites: {
              panel: padSite([width, panelH], [outer, 0, 0], facing("-x", "-y")),
            },
          },
        },
      });
      const gripAt = [MEASURE.less(outer, MEASURE.times(0.5, handle.depth)), 0, MEASURE.less(handle.above, halfPanel)] as const;
      const pull = declareStandingBodies({
        base: "pull",
        bodies: {
          pull: {
            solids: {
              handle: {
                shape: { type: "box", width: handle.width, height: handle.height, depth: handle.depth },
                at: gripAt, turn: facing("+z", "-y"),
                material: "steel", color: colors.handle, share: 0.1, drawing: handleDrawing,
              },
            },
            sites: {
              grip: gripSite(handle.width, MEASURE.times(0.5, handle.height), gripAt, facing("-x", "-y")),
            },
          },
        },
      });
      const copies = {
        panel: { use: "panels", name: "panel", each: "copy" },
        grip: { use: "handle", name: "grip", each: "copy" },
      } as const;
      const door = AutoMovieArchetypePart.assemble({
        base: "origin",
        uses: {
          origin: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: partPort([0, 0, MEASURE.times(-1, halfPanel)], "base") })),
          panels: AutoMovieArchetypePart.use(panel, { course: { ...course, count: panels, least: 0 } }),
          handle: AutoMovieArchetypePart.use(pull, { course: { ...course, count: 1 } }),
        },
        joins: {},
        ports: { base: AutoMovieArchetypePart.ref("origin", "base"), ...copies },
        sites: copies,
        controls: { lift: { channel: "lift" } },
        rig: {
          channels: [{
            id: "lift", unit: "m", range: { least: 0, most: MEASURE.less(height, handleTop) }, rest: 0,
          }],
        },
      });
      const enabled = { operator: ">", left: panels, right: 0 } as const;
      const contacts = {
        panel: { use: "door", name: "panel", each: "copy", enabled },
        grip: { use: "door", name: "grip", each: "copy", enabled },
      } as const;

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
                at: [MEASURE.times(-1, trackX), 0, 0],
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
        },
        mounts: {
          door: {
            body: "tracks",
            part: AutoMovieArchetypePart.use(door, { enabled }),
            at: [0, 0, outer],
            turn: facing("-x", "-z"),
          },
        },
        exports: {
          ports: contacts,
          sites: contacts,
          controls: { lift: { ...AutoMovieArchetypePart.ref("door", "lift"), enabled } },
        },
      });
    },
  );
}
