import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeFloorHazardPatch as FloorHazard } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { edgedForm } from "../detail-forms/edgedForm";
import { FIXTURE_DRESSES } from "../fixture-detail/FIXTURE_DRESSES";
import { FLOOR_HAZARD_REFERENCE } from "../floor-hazard-patch/FLOOR_HAZARD_REFERENCE";
import { FLOOR_WATER_LOOKS } from "../floor-hazard-patch/FLOOR_WATER_LOOKS";
import { WET_FLOOR_SIGN_BUILD } from "../floor-hazard-patch/WET_FLOOR_SIGN_BUILD";
import { WET_FLOOR_SIGN_COLORS } from "../floor-hazard-patch/WET_FLOOR_SIGN_COLORS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { sized } from "../part-templates/mechanism/sized";
import { roundRod } from "../part-templates/roundRod";
import { geared } from "../rig-ties/geared";
import { gripSite } from "./gripSite";

type Measure = IStandingBodies.Measure;

/** Fresh water density, kilograms per cubic metre. */
const WATER_DENSITY: number = 1000;

type SignDimension =
  | "width"
  | "height"
  | "spread"
  | "panel"
  | "mass"
  | "upperEdge"
  | "halfSpan"
  | "panelLength"
  | "lean";

const SIGN_UNITS: Readonly<Record<SignDimension, AutoMovieModelUnit>> = {
  width: "m",
  height: "m",
  spread: "m",
  panel: "m",
  mass: "kg",
  upperEdge: "m",
  halfSpan: "m",
  panelLength: "m",
  lean: "degrees",
};

/**
 * Declare a puddle, wet floor patch or folding wet floor sign as a reusable part.
 *
 * A thin flat sheet of floor water has no additional geometry to show in high detail; the
 * folding wet floor sign carries moulded panels, cap and carrying bar in high detail.
 */
export function declareFloorHazardPatchPart(
  params: FloorHazard.IPartParams = { kind: "puddle" },
): IAutoMoviePartAssembly {
  return params.kind === "wetFloorSign" ? declareSignPart(params) : declareWaterPart(params);
}

function declareWaterPart(params: FloorHazard.IWaterPartParams): IAutoMoviePartAssembly {
  const reference = FLOOR_HAZARD_REFERENCE[params.kind];
  const footprint = params.footprint ?? reference.footprint;
  const look = { ...FLOOR_WATER_LOOKS[params.kind], ...params.look };
  return declareDrawnPart<"thickness">(
    {
      family: "floorHazardPatch",
      units: { thickness: "m" },
      limits: {
        thickness: authoredLimit("m", "The water stands on the floor."),
      },
    },
    { thickness: params.thickness ?? reference.thickness },
    ({ thickness }) => {
      const half: Measure = M.times(0.5, thickness);
      const waterLeaf = A.leaf({
        element: {
          shape: {
            type: "extrusion",
            outer: footprint.map(({ x, z }) => ({ x, y: -z })),
            depth: thickness,
          },
          material: "composite",
          color: look.color,
          opacity: look.opacity,
          roughness: look.roughness,
          weight: { type: "density", kgPerM3: WATER_DENSITY },
        },
        ports: {
          origin: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" },
        },
      });
      const bodyFrame = A.frame(
        {
          base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          waterMount: {
            frame: { xyz: [0, half, 0], xyzw: facing("-z", "+x") },
            accepts: "support",
          },
          perimeter: { frame: { xyz: [0, thickness, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
          center: { frame: { xyz: [0, thickness, 0], xyzw: [0, 0, 0, 1] }, accepts: "support" },
        },
        {
          perimeter: {
            frame: { xyz: [0, thickness, 0], xyzw: [0, 0, 0, 1] },
            surface: {
              type: "patch",
              outline: footprint.map(({ x, z }) => ({ x, z })),
            },
          },
          center: {
            frame: { xyz: [0, thickness, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "point" },
          },
        },
      );
      return A.assemble({
        base: "body",
        uses: { body: A.use(bodyFrame), water: A.use(waterLeaf) },
        joins: { water: A.fixed(A.ref("body", "waterMount"), A.ref("water", "origin")) },
        ports: {
          base: A.ref("body", "base"),
          perimeter: A.ref("body", "perimeter"),
          center: A.ref("body", "center"),
        },
        sites: {
          perimeter: A.ref("body", "perimeter"),
          center: A.ref("body", "center"),
        },
      });
    },
  );
}

function declareSignPart(params: FloorHazard.ISignPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, build, colors: chosen, ...stated } = params;
  const { bar, rod, rise, cap, capDepth, warning } = { ...WET_FLOOR_SIGN_BUILD, ...build };
  const colors = { ...WET_FLOOR_SIGN_COLORS, ...chosen };
  const headDrop: number = rise + rod + cap;
  return declareDrawnPart<SignDimension>(
    {
      family: "floorHazardPatch",
      units: SIGN_UNITS,
      limits: {
        width: authoredLimit("m", "The panels show the warning."),
        height: authoredLimit("m", "The sign stands on the floor."),
        spread: authoredLimit("m", "The panels lean against each other."),
        panel: authoredLimit("m", "A panel is a solid sheet."),
        mass: authoredLimit("kg", "Weigh the sign."),
      },
      laws: {
        upperEdge: { operator: "-", left: quantity<SignDimension>("height"), right: headDrop },
        halfSpan: {
          operator: "*",
          left: 0.5,
          right: {
            operator: "-",
            left: quantity<SignDimension>("spread"),
            right: quantity<SignDimension>("panel"),
          },
        },
        panelLength: {
          function: "sqrt",
          of: {
            operator: "+",
            left: {
              operator: "*",
              left: quantity<SignDimension>("upperEdge"),
              right: quantity<SignDimension>("upperEdge"),
            },
            right: {
              operator: "*",
              left: quantity<SignDimension>("halfSpan"),
              right: quantity<SignDimension>("halfSpan"),
            },
          },
        },
        lean: {
          function: "atan",
          of: {
            operator: "/",
            left: quantity<SignDimension>("halfSpan"),
            right: quantity<SignDimension>("upperEdge"),
          },
        },
      },
      constraints: [
        {
          terms: { height: 1 },
          minimum: headDrop,
          open: "minimum",
          reason: "The cap stays over the floor.",
        },
        {
          terms: { spread: 1, panel: -1 },
          minimum: 0,
          open: "minimum",
          reason: "The panels stand apart at the floor.",
        },
      ],
    },
    sized<SignDimension>(FLOOR_HAZARD_REFERENCE.wetFloorSign, stated),
    ({ width, panel, mass, upperEdge, halfSpan, panelLength, lean }) => {
      const capTop: Measure = M.plus(upperEdge, cap);
      const halfLean: Measure = M.times(0.5, lean);
      const sinLean: Measure = M.sine(lean);
      const sinHalf: Measure = M.sine(halfLean);
      const cosHalf: Measure = M.cosine(halfLean);
      const panelCenterY: Measure = M.plus(M.times(0.5, upperEdge), M.times(0.5, M.times(panel, sinLean)));
      const panelCenterZ: Measure = M.times(0.5, halfSpan);
      const endX = (side: 1 | -1): number => side * 0.5 * bar;
      const capCenterY: Measure = M.plus(upperEdge, 0.5 * cap);
      const handleY: Measure = M.plus(capTop, rise);
      // A thin printed layer on each outside face turns with its own panel.
      const ink = M.times(0.01, panel);
      const offset = M.times(0.5, M.plus(panel, ink));
      const scale = ({ x, y }: FloorHazard.IMark) => ({ x: M.times(x, width), y: M.times(y, width) });
      const mark = {
        type: "extrusion",
        outer: warning.outline.map(scale),
        holes: [warning.hole.map(scale)],
        depth: ink,
      } as const;
      // Mould the upright edges and the top. The full lower edge bears on the floor.
      const panelFinish = edgedForm("y", "z", 0.15, [[0, 0], [1, 0, -0.15], [1, 0.15]]);
      const makePanel = (side: 1 | -1): IStandingBodies.IBody => ({
        solids: {
          panel: {
            shape: { type: "box", width, height: panelLength, depth: panel },
            at: [0, panelCenterY, M.times(side, panelCenterZ)],
            turn: [M.times(-side, sinHalf), 0, 0, cosHalf],
            material: "plastic",
            color: colors.sign,
            weight: { type: "allocated" },
            drawing: panelFinish,
          },
          warning: {
            shape: mark,
            at: [
              0,
              M.plus(panelCenterY, M.times(offset, sinLean)),
              M.times(side, M.plus(panelCenterZ, M.times(offset, M.cosine(lean)))),
            ],
            turn: side === 1 ? [M.times(-1, sinHalf), 0, 0, cosHalf] : [0, cosHalf, sinHalf, 0],
            material: "plastic",
            color: colors.warning,
            weight: { type: "drawing" },
          },
        },
      });
      return declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              cap: {
                shape: { type: "box", width, height: cap, depth: M.times(capDepth, panel) },
                at: [0, capCenterY, 0],
                material: "plastic",
                color: colors.sign,
                weight: { type: "allocated" },
                drawing: FIXTURE_DRESSES.sheet,
              },
              "handle-post-left": {
                shape: roundRod(rise + 0.5 * cap, rod),
                at: [endX(1), capCenterY, 0],
                material: "plastic",
                color: colors.sign,
                weight: { type: "allocated" },
                drawing: FIXTURE_DRESSES.roseOnFace,
              },
              "handle-post-right": {
                shape: roundRod(rise + 0.5 * cap, rod),
                at: [endX(-1), capCenterY, 0],
                material: "plastic",
                color: colors.sign,
                weight: { type: "allocated" },
                drawing: FIXTURE_DRESSES.roseOnFace,
              },
              handle: {
                shape: roundRod(bar, rod),
                at: [endX(-1), handleY, 0],
                turn: facing("+x"),
                material: "plastic",
                color: colors.sign,
                weight: { type: "allocated" },
                drawing: JOINERY_DRESSES.pull,
              },
            },
            sites: {
              signGrip: gripSite(
                bar - 2 * rod,
                rod,
                [0, handleY, 0],
                facing("+y", "+x"),
              ),
            },
          },
          front: makePanel(1),
          back: makePanel(-1),
        },
        joints: {
          frontFold: {
            type: "hinge",
            parent: "body",
            child: "front",
            at: [0, upperEdge, 0],
            turn: facing("+x"),
            range: [0, lean],
          },
          backFold: {
            type: "hinge",
            parent: "body",
            child: "back",
            at: [0, upperEdge, 0],
            turn: facing("-x"),
            range: [0, lean],
            drive: "follower",
          },
        },
        rig: {
          couplings: [geared<string>("backFold", "frontFold")],
        },
        totalKg: mass,
      });
    },
  );
}
