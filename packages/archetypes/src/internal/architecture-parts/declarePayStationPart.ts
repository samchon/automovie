import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePayStation } from "../../models/architecture/structure/AutoMovieArchetypePayStation";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { PAY_STATION_BUILD } from "../cabinet-and-appliance/PAY_STATION_BUILD";
import { PAY_STATION_COLORS } from "../cabinet-and-appliance/PAY_STATION_COLORS";
import { SERVICE_CABINET_BANDS } from "../cabinet-and-appliance/SERVICE_CABINET_BANDS";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";
import { roundSite } from "./roundSite";

type Dimension = AutoMovieArchetypePayStation.Dimension;
type Measure = IStandingBodies.Measure;

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};

const BUTTONS = ["keyPlus", "keyMinus", "keyCancel", "keyOk"] as const;
const SLOTS = ["coinSlot", "cardReader", "ticket"] as const;

/** Declare a parking pay station with raised head, display, buttons and slots as a reusable part. */
export function declarePayStationPart(
  params: AutoMovieArchetypePayStation.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    sizes = "published",
    build: buildOverrides,
    colors: chosen,
    ...stated
  } = params;
  const build = { ...PAY_STATION_BUILD, ...buildOverrides };
  const { spacer, head, pocket, display, button } = build;
  const colors = { ...PAY_STATION_COLORS, ...chosen };
  return declareDrawnPart<Dimension>(
    {
      family: "payStation",
      units: UNITS,
      bands: sizes === "published" ? SERVICE_CABINET_BANDS.payStation : {},
      limits: {
        width: authoredLimit("m", "The pay station cabinet has a width."),
        height: authoredLimit("m", "The pay station cabinet has a height."),
        depth: authoredLimit("m", "The pay station cabinet has a depth."),
        mass: authoredLimit("kg", "Weigh the pay station in kilograms."),
      },
    },
    sized<Dimension>({ mass: 75 }, stated),
    ({ width, height, depth, mass }) => {
      const halfWidth: Measure = MEASURE.times(0.5, width);
      const halfHeight: Measure = MEASURE.times(0.5, height);
      const halfDepth: Measure = MEASURE.times(0.5, depth);
      const headFaceZ = MEASURE.times(0.5, head.depth);
      const headBackDepth = MEASURE.less(head.depth, pocket);
      const middleY = (dy: number): Measure => MEASURE.plus(height, spacer, MEASURE.times(0.5, head.height), dy);
      const displayDepth = MEASURE.less(pocket, display.recess);
      const displayFrontZ = MEASURE.less(headFaceZ, display.recess);
      const bodySolids: Record<string, IStandingBodies.Solid> = {
        cabinet: {
          shape: { type: "box", width, height, depth },
          at: [0, halfHeight, 0],
          material: "composite",
          color: colors.cabinet,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "cabinet"),
        },
        spacer: {
          shape: { type: "box", width, height: spacer, depth },
          at: [0, MEASURE.plus(height, MEASURE.times(0.5, spacer)), 0],
          material: "composite",
          color: colors.cabinet,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "spacer"),
        },
        head: {
          shape: { type: "box", width: head.width, height: head.height, depth: headBackDepth },
          at: [0, middleY(0), MEASURE.less(MEASURE.times(0.5, headBackDepth), headFaceZ)],
          material: "composite",
          color: colors.cabinet,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "head"),
        },
        "head-front": {
          shape: {
            type: "extrusion",
            outer: rectangleOutline<string>(head.width, head.height),
            holes: [display, ...SLOTS.map((id) => build.slots[id])].map(
              ({ x, y, width: w, height: h }) => rectangleOutline<string>(w, h, { x, y }),
            ),
            depth: pocket,
          },
          at: [0, middleY(0), MEASURE.less(headFaceZ, MEASURE.times(0.5, pocket))],
          material: "composite",
          color: colors.cabinet,
          weight: { type: "allocated" },
        },
        display: {
          shape: {
            type: "box",
            width: display.width,
            height: display.height,
            depth: displayDepth,
          },
          at: [display.x, middleY(display.y), MEASURE.less(displayFrontZ, MEASURE.times(0.5, displayDepth))],
          material: "glass",
          color: colors.display,
          weight: { type: "allocated" },
          drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, "display"),
        },
      };
      const bodySites: Record<string, IStandingBodies.ISite> = {
        front: padSite([width, height], [0, halfHeight, halfDepth], facing("+z", "+x")),
        side: padSite([depth, height], [halfWidth, halfHeight, 0], facing("+x", "-z")),
        face: padSite(
          [display.width, display.height],
          [display.x, middleY(display.y), displayFrontZ],
          facing("+z", "+x"),
        ),
      };
      for (const id of SLOTS) {
        const slot = build.slots[id];
        bodySites[id] = pointSite([slot.x, middleY(slot.y), headFaceZ], facing("+z"));
      }
      const bodies: Record<string, IStandingBodies.IBody> = {
        body: { solids: bodySolids, sites: bodySites },
      };
      const joints: Record<string, IStandingBodies.IJoint> = {};
      for (const id of BUTTONS) {
        const place = build.buttons[id];
        const y: Measure = middleY(place.y);
        const frontZ = MEASURE.plus(headFaceZ, button.proud);
        bodies[id] = {
          solids: {
            cap: {
              shape: roundRod(button.proud, button.radius),
              at: [place.x, y, headFaceZ],
              turn: facing("+z"),
              material: "composite",
              color: colors.button,
              weight: { type: "allocated" },
              drawing: dressOf(FIXTURE_DETAILS.serviceCabinet, `${id}-cap`),
            },
          },
          sites: {
            [`${id}Face`]: roundSite(button.radius, [place.x, y, frontZ], facing("+z")),
          },
        };
        joints[id] = {
          type: "slide",
          parent: "body",
          child: id,
          at: [place.x, y, frontZ],
          turn: facing("-z"),
          range: [0, button.travel],
        };
      }
      return declareStandingBodies({
        base: "body",
        bodies,
        joints,
        totalKg: mass,
      });
    },
  );
}
