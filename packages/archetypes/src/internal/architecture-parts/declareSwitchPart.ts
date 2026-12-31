import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOutlinePoint,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeSwitch } from "../../models/architecture/structure/AutoMovieArchetypeSwitch";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { circleOutline } from "../device-parts/circleOutline";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import { FIXTURE_COLORS } from "../mounted-fixtures/FIXTURE_COLORS";
import { SWITCH_BANDS } from "../mounted-fixtures/SWITCH_BANDS";
import { SWITCH_UNITS } from "../mounted-fixtures/SWITCH_UNITS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { dressOf } from "../sport-parts/dressOf";
import { padSite } from "./padSite";
import { roundSite } from "./roundSite";

type Dimension = AutoMovieArchetypeSwitch.AuthoredDimension;
type Measure = IStandingBodies.Measure;

const UNITS = {
  height: SWITCH_UNITS.height,
  size: SWITCH_UNITS.size,
  width: SWITCH_UNITS.width,
  travel: SWITCH_UNITS.travel,
  tilt: SWITCH_UNITS.tilt,
  faceDepth: SWITCH_UNITS.faceDepth,
  plateDepth: SWITCH_UNITS.plateDepth,
  margin: SWITCH_UNITS.margin,
  mass: SWITCH_UNITS.mass,
} as const;

/** Declare a wall-mounted rocker switch or round call button as a reusable part. */
export function declareSwitchPart(
  params: AutoMovieArchetypeSwitch.IPartParams = { kind: "rocker" },
): IAutoMoviePartAssembly {
  const { kind = "rocker", colors: chosen, ...stated } = params;
  const colors = { ...FIXTURE_COLORS[kind], ...chosen };
  const limits: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    height: authoredLimit("m", "The switch has a mounting height."),
    size: authoredLimit("m", "The switch face has a size."),
    width: authoredLimit("m", "The switch face has a width."),
    faceDepth: authoredLimit("m", "The switch face stands off its plate."),
    plateDepth: authoredLimit("m", "The wall plate has a depth."),
    margin: authoredLimit("m", "The wall plate surrounds the face."),
    mass: authoredLimit("kg", "The switch has a mass."),
    ...(kind === "button"
      ? { travel: authoredLimit("m", "The button moves into the plate.") }
      : { tilt: authoredLimit("degrees", "The rocker tilts either way.") }),
  };
  return declareDrawnPart<Dimension>(
    {
      family: "switch",
      units: UNITS,
      bands: SWITCH_BANDS[kind],
      limits,
      constraints:
        kind === "button"
          ? [
              {
                terms: { faceDepth: 1, travel: -1 },
                minimum: 0,
                reason: "The button stops before disappearing behind its plate.",
              },
            ]
          : [],
    },
    sized<Dimension>(AutoMovieArchetypeSwitch.REFERENCE[kind], stated),
    ({ height, size, width, travel, tilt, faceDepth, plateDepth, margin, mass }) => {
      const beside: Measure = MEASURE.times(2, margin);
      const plateWidth: Measure = MEASURE.plus(width, beside);
      const plateHeight: Measure = MEASURE.plus(size, beside);
      const frontZ: Measure = MEASURE.plus(plateDepth, faceDepth);
      const plateSolid = (
        opening: readonly (readonly IAutoMovieModelDeclaration.IBind<
          IAutoMovieModelOutlinePoint,
          string
        >[])[],
      ): IStandingBodies.Solid => ({
        shape: {
          type: "extrusion",
          outer: rectangleOutline<string>(plateWidth, plateHeight),
          holes: opening,
          depth: plateDepth,
        },
        at: [0, height, MEASURE.times(0.5, plateDepth)],
        material: "composite",
        color: colors.plate,
        weight: { type: "allocated" },
      });
      if (kind === "button") {
        const radius: Measure = MEASURE.times(0.5, size);
        return declareStandingBodies({
          base: "body",
          bodies: {
            body: {
              solids: {
                plate: plateSolid([circleOutline<string>(radius)]),
              },
            },
            press: {
              solids: {
                face: {
                  shape: roundRod(faceDepth, radius),
                  at: [0, height, plateDepth],
                  turn: facing("+z"),
                  material: "composite",
                  color: colors.face,
                  weight: { type: "allocated" },
                  drawing: dressOf(FIXTURE_DETAILS.callButton, "face"),
                },
              },
              sites: {
                press: roundSite(radius, [0, height, frontZ], facing("+z")),
              },
            },
          },
          joints: {
            press: {
              type: "slide",
              parent: "body",
              child: "press",
              at: [0, height, frontZ],
              turn: facing("-z"),
              range: [0, travel],
            },
          },
          totalKg: mass,
        });
      }
      const quarter: Measure = MEASURE.times(0.25, size);
      const halfSize: Measure = MEASURE.times(0.5, size);
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              plate: plateSolid([rectangleOutline<string>(width, size)]),
            },
          },
          press: {
            solids: {
              face: {
                shape: { type: "box", width, height: size, depth: faceDepth },
                at: [0, height, MEASURE.plus(plateDepth, MEASURE.times(0.5, faceDepth))],
                material: "composite",
                color: colors.face,
                weight: { type: "allocated" },
                drawing: dressOf(FIXTURE_DETAILS.rocker, "face"),
              },
            },
            sites: {
              upper: padSite([width, halfSize], [0, MEASURE.plus(height, quarter), frontZ], facing("+z", "+x")),
              lower: padSite([width, halfSize], [0, MEASURE.less(height, quarter), frontZ], facing("+z", "+x")),
            },
          },
        },
        joints: {
          press: {
            type: "hinge",
            parent: "body",
            child: "press",
            at: [0, height, plateDepth],
            turn: facing("-x", "+y"),
            range: [MEASURE.times(-1, tilt), tilt],
            stops: [
              { point: [0, MEASURE.plus(height, halfSize), plateDepth], plane: { turn: facing("+z") } },
              { point: [0, MEASURE.less(height, halfSize), plateDepth], plane: { turn: facing("+z") } },
            ],
          },
        },
        totalKg: mass,
      });
    },
  );
}
