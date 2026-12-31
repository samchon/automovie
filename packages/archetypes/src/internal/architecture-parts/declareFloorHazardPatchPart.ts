import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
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
import { AutoMovieArchetypeChain } from "../../templates/mechanisms/AutoMovieArchetypeChain";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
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
  params: AutoMovieArchetypeFloorHazardPatch.IPartParams = { kind: "puddle" },
): IAutoMoviePartAssembly {
  return params.kind === "wetFloorSign" ? declareSignPart(params) : declareWaterPart(params);
}

function declareWaterPart(params: AutoMovieArchetypeFloorHazardPatch.IWaterPartParams): IAutoMoviePartAssembly {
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
      const half: Measure = MEASURE.times(0.5, thickness);
      const waterLeaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "extrusion",
            outer: footprint.map(({ x, z }) => ({ x, y: MEASURE.times(-1, z) })),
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
      const bodyFrame = AutoMovieArchetypePart.frame(
        {
          base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          waterMount: {
            frame: { xyz: [0, half, 0], type: "facing", ...facing("-z", "+x") },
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
      return AutoMovieArchetypePart.assemble({
        base: "body",
        uses: { body: AutoMovieArchetypePart.use(bodyFrame), water: AutoMovieArchetypePart.use(waterLeaf) },
        joins: { water: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "waterMount"), AutoMovieArchetypePart.ref("water", "origin")) },
        ports: {
          base: AutoMovieArchetypePart.ref("body", "base"),
          perimeter: AutoMovieArchetypePart.ref("body", "perimeter"),
          center: AutoMovieArchetypePart.ref("body", "center"),
        },
        sites: {
          perimeter: AutoMovieArchetypePart.ref("body", "perimeter"),
          center: AutoMovieArchetypePart.ref("body", "center"),
        },
      });
    },
  );
}

function declareSignPart(params: AutoMovieArchetypeFloorHazardPatch.ISignPartParams): IAutoMoviePartAssembly {
  const { kind: _kind, build, colors: chosen, ...stated } = params;
  const { bar, rod, rise, cap, capDepth, warning } = { ...WET_FLOOR_SIGN_BUILD, ...build };
  const colors = { ...WET_FLOOR_SIGN_COLORS, ...chosen };
  const headDrop = {
    operator: "+", left: { operator: "+", left: rise, right: rod }, right: cap,
  } as const;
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
        panelLength: { type: "distance", offsets: ["upperEdge", "halfSpan"] },
        lean: { type: "inclination", rise: "halfSpan", run: "upperEdge" },
      },
      constraints: [
        {
          terms: { upperEdge: 1 },
          minimum: 0,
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
    ({ width, panel, mass, upperEdge, panelLength, lean }) => {
      const capTop: Measure = MEASURE.plus(upperEdge, cap);
      const endX = (side: 1 | -1): Measure => MEASURE.times(MEASURE.times(side, 0.5), bar);
      const capCenterY: Measure = MEASURE.plus(upperEdge, MEASURE.times(0.5, cap));
      const handleY: Measure = MEASURE.plus(capTop, rise);
      // A thin printed layer on each outside face turns with its own panel.
      const ink = MEASURE.times(0.01, panel);
      const scale = ({ x, y }: AutoMovieArchetypeFloorHazardPatch.IMark) => ({ x: MEASURE.times(x, width), y: MEASURE.times(y, width) });
      const mark = {
        type: "extrusion",
        outer: warning.outline.map(scale),
        holes: [warning.hole.map(scale)],
        depth: ink,
      } as const;
      // Mould the upright edges and the top. The full lower edge bears on the floor.
      const panelFinish = edgedForm("y", "z", 0.15, [[0, 0], [1, 0, -0.15], [1, 0.15]]);
      const identity = { xyz: [0, 0, 0] as const, xyzw: [0, 0, 0, 1] as const };
      const makePanel = (side: 1 | -1): IAutoMoviePartAssembly => {
        const hingeAxis = facing(side === 1 ? "+x" : "-x");
        const panelOffsetZ: Measure = MEASURE.times(MEASURE.times(0.5, side), panel);
        const warningOffsetZ: Measure = MEASURE.times(side, MEASURE.plus(panel, MEASURE.times(0.5, ink)));
        return AutoMovieArchetypePart.assemble({
          base: "hinge",
          uses: {
            hinge: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.frame({
                base: { frame: { xyz: [0, 0, 0], type: "facing", ...hingeAxis }, accepts: "base" },
                lean: {
                  frame: {
                    type: "turns",
                    xyz: [0, 0, 0],
                    turns: [{ axis: "x", degrees: MEASURE.times(-side, lean) }],
                  },
                  accepts: "support",
                },
              }),
            ),
            mount: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.frame({
                base: { frame: identity, accepts: "base" },
                panel: {
                  frame: { xyz: [0, MEASURE.times(-0.5, panelLength), panelOffsetZ], xyzw: [0, 0, 0, 1] },
                  accepts: "support",
                },
                warning: {
                  frame:
                    side === 1
                      ? { xyz: [0, MEASURE.times(-0.5, panelLength), warningOffsetZ], xyzw: [0, 0, 0, 1] }
                      : {
                          type: "turns",
                          xyz: [0, MEASURE.times(-0.5, panelLength), warningOffsetZ],
                          turns: [{ axis: "y", degrees: 180 }],
                        },
                  accepts: "support",
                },
              }),
            ),
            panel: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.leaf({
                element: {
                  shape: { type: "box", width, height: panelLength, depth: panel },
                  material: "plastic",
                  color: colors.sign,
                  roughness: STOCK_ROUGHNESS,
                  weight: { type: "allocated" },
                },
                ports: { origin: { frame: identity, accepts: "base" } },
                drawing: panelFinish,
              }),
            ),
            warning: AutoMovieArchetypePart.use(
              AutoMovieArchetypePart.leaf({
                element: {
                  shape: mark,
                  material: "plastic",
                  color: colors.warning,
                  roughness: STOCK_ROUGHNESS,
                  weight: { type: "drawing" },
                },
                ports: { origin: { frame: identity, accepts: "base" } },
              }),
            ),
          },
          joins: {
            mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("hinge", "lean"), AutoMovieArchetypePart.ref("mount", "base")),
            panel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "panel"), AutoMovieArchetypePart.ref("panel", "origin")),
            warning: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("mount", "warning"), AutoMovieArchetypePart.ref("warning", "origin")),
          },
          ports: { base: AutoMovieArchetypePart.ref("hinge", "base") },
        });
      };
      const head = declareStandingBodies({
        base: "body",
        bodies: {
          body: {
            solids: {
              cap: {
                shape: { type: "box", width, height: cap, depth: MEASURE.times(capDepth, panel) },
                at: [0, capCenterY, 0],
                material: "plastic",
                color: colors.sign,
                weight: { type: "allocated" },
                drawing: FIXTURE_DRESSES.sheet,
              },
              "handle-post-left": {
                shape: roundRod(MEASURE.plus(rise, MEASURE.times(0.5, cap)), rod),
                at: [endX(1), capCenterY, 0],
                material: "plastic",
                color: colors.sign,
                weight: { type: "allocated" },
                drawing: FIXTURE_DRESSES.roseOnFace,
              },
              "handle-post-right": {
                shape: roundRod(MEASURE.plus(rise, MEASURE.times(0.5, cap)), rod),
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
            ports: {
              frontFold: { at: [0, upperEdge, 0], turn: facing("+x") },
              backFold: { at: [0, upperEdge, 0], turn: facing("-x") },
            },
            sites: {
              signGrip: gripSite(
                MEASURE.less(bar, MEASURE.times(2, rod)),
                rod,
                [0, handleY, 0],
                facing("+y", "+x"),
              ),
            },
          },
        },
      });
      const panels = AutoMovieArchetypeChain.growth(
        { base: "body", body: head },
        {
          front: {
            part: makePanel(1),
            at: AutoMovieArchetypePart.ref("body", "frontFold"),
            demand: { mount: "base" },
            joinName: "frontFold",
            joint: { type: "hinge", range: [0, lean] },
          },
          back: {
            part: makePanel(-1),
            at: AutoMovieArchetypePart.ref("body", "backFold"),
            demand: { mount: "base" },
            joinName: "backFold",
            joint: { type: "hinge", range: [0, lean], drive: "follower" },
          },
        },
      );
      return {
        ...panels,
        ports: {
          base: AutoMovieArchetypePart.ref("body", "base"),
          signGrip: AutoMovieArchetypePart.ref("body", "signGrip"),
        },
        sites: {
          signGrip: AutoMovieArchetypePart.ref("body", "signGrip"),
        },
        rig: {
          couplings: [
            AutoMovieArchetypeCoupling.follow({ id: "backFoldGear", leader: "frontFold", follower: "backFold" }),
          ],
        },
        totalKg: mass,
      };
    },
  );
}
