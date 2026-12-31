import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import { MEASURE } from "../authored-measures/MEASURE";
import { larger } from "../authored-measures/larger";
import { DOOR_BANDS } from "../building-openings/DOOR_BANDS";
import { DOOR_BUILD } from "../building-openings/DOOR_BUILD";
import { DOOR_COLORS } from "../building-openings/DOOR_COLORS";
import { DOOR_DRAW_UNITS } from "../building-openings/DOOR_DRAW_UNITS";
import { DOOR_DRESSES } from "../building-openings/DOOR_DRESSES";
import { DOOR_SIZES } from "../building-openings/DOOR_SIZES";
import type { DoorDrawDimension } from "../building-openings/DoorDrawDimension";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { facing } from "../part-templates/mechanism/facing";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { shutUntil } from "../rig-ties/shutUntil";
import { stroked } from "../rig-ties/stroked";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareDoorPartParams } from "./IDeclareDoorPartParams";
import { apertureSite } from "./apertureSite";
import { gripSite } from "./gripSite";
import { padSite } from "./padSite";
import { pointSite } from "./pointSite";
import { roundSite } from "./roundSite";

/**
 * Declare a framed hinged or sliding door with its moving leaf, latch/deadbolt
 * couplings, raised-panel/turned-hardware high-detail surfaces, and hand sites.
 */
export function declareDoorPart(
  params: IDeclareDoorPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeDoor.Kind = params.kind ?? "hinged";
  const sliding: boolean = kind === "sliding";
  const hinge: "left" | "right" = params.hinge ?? "right";
  const hardware: AutoMovieArchetypeDoor.Hardware | undefined = sliding
    ? undefined
    : (params.hardware ?? "lever");
  const deadbolt: AutoMovieArchetypeDoor.IDeadbolt | undefined = sliding
    ? undefined
    : params.deadbolt;
  const build: AutoMovieArchetypeDoor.IBuild = {
    ...DOOR_BUILD,
    ...params.build,
    plate: { ...DOOR_BUILD.plate, ...params.build?.plate },
    pull: { ...DOOR_BUILD.pull, ...params.build?.pull },
    latchBolt: { ...DOOR_BUILD.latchBolt, ...params.build?.latchBolt },
    deadbolt: { ...DOOR_BUILD.deadbolt, ...params.build?.deadbolt },
  };
  const colors = { ...DOOR_COLORS, ...params.colors };
  const turns: boolean = hardware === "lever" || hardware === "knob";
  const kit: keyof typeof DOOR_BANDS = sliding ? "sliding" : hardware!;
  const sign: 1 | -1 = hinge === "right" ? 1 : -1;

  const { jamb: JAMB, bar: BAR, plate, pull, latchBolt, strike } = build;
  const {
    rose: ROSE_DEPTH,
    thumbturnDepth: THUMBTURN_DEPTH,
    ...bolt
  } = build.deadbolt;

  const sizes: Partial<Record<DoorDrawDimension, PartMeasure>> = {
    width:
      params.width ?? DOOR_SIZES.width[params.nominalWidth ?? "3ft0in"].figures.width,
    height:
      params.height ?? DOOR_SIZES.height[params.nominalHeight ?? "6ft8in"].figures.height,
    thickness:
      params.thickness ??
      DOOR_SIZES.thickness[params.nominalThickness ?? "1-3/4in"].figures.thickness,
    backset:
      params.backset ??
      (hardware === "plate"
        ? 0.08
        : DOOR_SIZES.backset[params.latchBackset ?? "2-3/4in"].figures.backset),
    mass: params.mass,
    force: params.force,
    // Explicit dimensions of absent hardware reach the unused-input diagnostic.
    swing: params.swing,
    hardwareHeight: params.hardwareHeight,
    grip: params.grip ?? (hardware === "lever"
      ? DOOR_SIZES.lever[params.lever ?? "ATH"].figures.grip
      : hardware === "knob" ? 0.055 : undefined),
    projection: params.projection ?? (hardware === "lever"
      ? DOOR_SIZES.lever[params.lever ?? "ATH"].figures.projection
      : hardware === "knob" ? 0.06 : undefined),
    latchTurn: params.latchTurn ?? (hardware === "knob" ? 45 : undefined),
    deadboltRise: params.deadbolt?.rise,
    deadboltCylinderDiameter: params.deadbolt?.cylinderDiameter,
    deadboltCylinderProjection: params.deadbolt?.cylinderProjection,
    deadboltThumbturnLength: params.deadbolt?.thumbturnLength,
    deadboltTurn: params.deadbolt?.turn,
  };

  const assembled = declareDrawnPart<DoorDrawDimension | "leafSpace">(
    {
      family: "door",
      units: { ...DOOR_DRAW_UNITS, leafSpace: "m" },
      laws: {
        leafSpace: {
          operator: "-", left: build.frame, right: { operator: "*", left: 2, right: strike },
        },
      },
      bands: DOOR_BANDS[kit],
      limits: {
        width: {
          minimum: sliding ? build.rest : 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive door leaf width exceeding any pocket rest.",
        },
        height: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "A positive door leaf height.",
        },
        thickness: {
          minimum: 0,
          maximum: "leafSpace",
          open: "both",
          unit: "m",
          source: "A positive leaf thickness that fits inside the door frame.",
        },
        backset: {
          minimum: 0,
          maximum: "width",
          open: "both",
          unit: "m",
          source: "A positive backset inside the leaf width.",
        },
        mass: {
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "A positive mass of the framed door assembly.",
        },
        force: {
          minimum: 0,
          maximum: null,
          unit: "N",
          source: "A door opens freely or under a positive force.",
        },
        ...(sliding
          ? {}
          : {
              swing: {
                minimum: 0,
                maximum: 180,
                open: "minimum",
                unit: "degrees",
                source: "A hinged leaf opens up to 180 degrees.",
              },
            }),
        ...(hardware === "plate"
          ? {}
          : {
              hardwareHeight: {
                minimum: 0,
                maximum: "height",
                open: "both",
                unit: "m",
                source: "Hardware stands inside the leaf height.",
              },
            }),
        ...(turns
          ? {
              grip: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Positive lever length or knob diameter.",
              },
              projection: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Positive handle projection off the leaf face.",
              },
              latchTurn: {
                minimum: 0,
                maximum: 180,
                open: "minimum",
                unit: "degrees",
                source: "Positive latch spindle travel.",
              },
            }
          : {}),
        ...(deadbolt === undefined
          ? {}
          : {
              deadboltRise: {
                minimum: 0,
                maximum: "height",
                open: "both",
                unit: "m",
                source: "Deadbolt stands above hardware inside the leaf.",
              },
              deadboltCylinderDiameter: {
                minimum: 0,
                maximum: "width",
                open: "both",
                unit: "m",
                source: "Positive deadbolt cylinder diameter.",
              },
              deadboltCylinderProjection: {
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Positive deadbolt cylinder projection.",
              },
              deadboltThumbturnLength: {
                minimum: 0,
                maximum: "width",
                open: "both",
                unit: "m",
                source: "Positive deadbolt thumbturn length.",
              },
              deadboltTurn: {
                minimum: 0,
                maximum: 360,
                open: "both",
                unit: "degrees",
                source: "Positive deadbolt thumbturn rotation.",
              },
            }),
      },
    },
    sizes,
    (q) => {
      const { width, height, thickness, backset, mass } = q;
      const halfW = MEASURE.times(0.5, width);
      const halfH = MEASURE.times(0.5, height);
      const halfT = MEASURE.times(0.5, thickness);
      const tall = MEASURE.plus(height, JAMB);
      const grasp: PartMeasure = hardware === "plate" ? pull.y : q.hardwareHeight;
      const above: PartMeasure =
        deadbolt === undefined ? grasp : MEASURE.plus(grasp, q.deadboltRise);
      const hingeX = MEASURE.times(sign, halfW);
      const latchX = MEASURE.times(-sign, halfW);
      const axisX = MEASURE.plus(latchX, MEASURE.times(sign, backset));
      const slidingOpening = MEASURE.less(width, build.rest);

      // Frame solids
      const strikes = [
        ...(turns
          ? [{ y: grasp, depth: latchBolt.thickness, height: latchBolt.height }]
          : []),
        ...(deadbolt === undefined
          ? []
          : [{ y: above, depth: bolt.diameter, height: bolt.diameter }]),
      ];

      const frameSolids: Record<string, IStandingBodies.Solid> = {
        head: {
          shape: { type: "box", width, height: JAMB, depth: build.frame },
          at: [0, MEASURE.plus(height, MEASURE.times(0.5, JAMB)), 0],
          material: "wood",
          color: colors.frame,
          share: 1,
          drawing: dressOf(DOOR_DRESSES, "head"),
        },
      };

      const jambDefs = (
        [
          { id: "jamb-left", side: "right", xSign: 1 },
          { id: "jamb-right", side: "left", xSign: -1 },
        ] as const
      ).filter((j) => !sliding || j.side !== hinge);

      for (const jamb of jambDefs) {
        const isStruck: boolean = strikes.length > 0 && jamb.xSign === -sign;
        const cx = MEASURE.times(jamb.xSign, MEASURE.plus(halfW, MEASURE.times(0.5, JAMB)));
        if (isStruck) {
          // Struck jamb keeps its cut bolt mortises as a holed extrusion without workedEdge.
          frameSolids[jamb.id] = {
            shape: {
              type: "extrusion",
              outer: rectangleOutline<string>(build.frame, tall, {
                x: 0,
                y: MEASURE.times(0.5, tall),
              }),
              holes: strikes.map((hole) =>
                rectangleOutline<string>(
                  MEASURE.plus(hole.depth, MEASURE.times(2, strike)),
                  MEASURE.plus(hole.height, MEASURE.times(2, strike)),
                  { x: 0, y: hole.y },
                ),
              ),
              depth: JAMB,
            },
            at: [cx, 0, 0],
            turn: facing("+y", "-z"),
            material: "wood",
            color: colors.frame,
            share: 1,
          };
        } else {
          frameSolids[jamb.id] = {
            shape: { type: "box", width: JAMB, height: tall, depth: build.frame },
            at: [cx, MEASURE.times(0.5, tall), 0],
            material: "wood",
            color: colors.frame,
            share: 1,
            drawing: dressOf(DOOR_DRESSES, "head"),
          };
        }
      }

      if (sliding) {
        const pocketDepth = MEASURE.less(MEASURE.less(MEASURE.times(0.5, build.frame), strike), halfT);
        const pocketX = MEASURE.times(sign, MEASURE.plus(halfW, MEASURE.times(0.5, JAMB)));
        for (const [id, out] of [
          ["jamb-pocket-front", 1],
          ["jamb-pocket-back", -1],
        ] as const) {
          frameSolids[id] = {
            shape: { type: "box", width: JAMB, height: tall, depth: pocketDepth },
            at: [
              pocketX,
              MEASURE.times(0.5, tall),
              MEASURE.times(out, MEASURE.plus(halfT, MEASURE.plus(strike, MEASURE.times(0.5, pocketDepth)))),
            ],
            material: "wood",
            color: colors.frame,
            share: 1,
            drawing: dressOf(DOOR_DRESSES, "head"),
          };
        }
      }

      // Leaf solids and sites
      const leafSolids: Record<string, IStandingBodies.Solid> = {
        leaf: {
          shape: { type: "box", width, height, depth: thickness },
          at: [0, halfH, 0],
          material: "wood",
          color: colors.leaf,
          share: 4,
          drawing: dressOf(DOOR_DRESSES, "leaf"),
        },
      };
      const leafSites: Record<string, IStandingBodies.ISite> = {};

      if (!turns) {
        const barOff = MEASURE.plus(pull.clearance, BAR);
        const barZ = MEASURE.plus(halfT, barOff);
        leafSolids["pull-bar"] = {
          shape: { type: "cylinder", radius: BAR, height: pull.length },
          at: [axisX, grasp, barZ],
          material: "steel",
          color: colors.metal,
          share: 0.2,
          drawing: dressOf(DOOR_DRESSES, "pull-bar"),
        };
        leafSites["pull"] = gripSite(
          pull.length,
          BAR,
          [axisX, grasp, barZ],
          facing("+z", "+y"),
        );
        if (sliding) {
          const pushZ = MEASURE.times(-1, barZ);
          leafSolids["push-bar"] = {
            shape: { type: "cylinder", radius: BAR, height: pull.length },
            at: [axisX, grasp, pushZ],
            material: "steel",
            color: colors.metal,
            share: 0.2,
            drawing: dressOf(DOOR_DRESSES, "push-bar"),
          };
          leafSites["push"] = gripSite(
            pull.length,
            BAR,
            [axisX, grasp, pushZ],
            facing("-z", "+y"),
          );
        } else {
          const plateZ = MEASURE.times(-1, MEASURE.plus(halfT, MEASURE.times(0.5, plate.thickness)));
          leafSolids["push-plate"] = {
            shape: {
              type: "box",
              width: plate.width,
              height: plate.height,
              depth: plate.thickness,
            },
            at: [axisX, plate.y, plateZ],
            material: "steel",
            color: colors.metal,
            share: 0.2,
            drawing: dressOf(DOOR_DRESSES, "push-plate"),
          };
          leafSites["push"] = padSite(
            [plate.width, plate.height],
            [axisX, plate.y, MEASURE.times(-1, MEASURE.plus(halfT, plate.thickness))],
            facing("-z", "+x"),
          );
        }
      }

      if (deadbolt !== undefined) {
        const cylRadius = MEASURE.times(0.5, q.deadboltCylinderDiameter);
        const cylZ = MEASURE.plus(halfT, MEASURE.times(0.5, q.deadboltCylinderProjection));
        const cylFaceZ = MEASURE.plus(halfT, q.deadboltCylinderProjection);
        leafSolids["deadbolt-cylinder"] = {
          shape: {
            type: "cylinder",
            radius: cylRadius,
            height: q.deadboltCylinderProjection,
          },
          at: [axisX, above, cylZ],
          turn: facing("+z", "+x"),
          material: "steel",
          color: colors.bolt,
          share: 0.1,
          drawing: dressOf(DOOR_DRESSES, "deadbolt-cylinder"),
        };
        leafSolids["deadbolt-keyway"] = {
          shape: {
            type: "box",
            width: MEASURE.times(bolt.keywayWidth, q.deadboltCylinderDiameter),
            height: MEASURE.times(bolt.keywayHeight, q.deadboltCylinderDiameter),
            depth: bolt.keywayDepth,
          },
          at: [axisX, above, cylFaceZ],
          material: "steel",
          color: colors.keyway,
          share: 0.02,
        };
        leafSolids["deadbolt-rose"] = {
          shape: { type: "cylinder", radius: cylRadius, height: ROSE_DEPTH },
          at: [axisX, above, MEASURE.times(-1, MEASURE.plus(halfT, MEASURE.times(0.5, ROSE_DEPTH)))],
          turn: facing("-z", "+x"),
          material: "steel",
          color: colors.bolt,
          share: 0.1,
          drawing: dressOf(DOOR_DRESSES, "deadbolt-rose"),
        };
        leafSites["keyhole"] = pointSite(
          [axisX, above, cylFaceZ],
          facing("+z", "+x"),
        );
      }

      const hardwareReach: PartMeasure = (() => {
        const mainReach: PartMeasure =
          hardware === "lever"
            ? MEASURE.plus(q.grip, BAR)
            : hardware === "knob"
              ? MEASURE.times(0.5, q.grip)
              : BAR;
        return deadbolt === undefined
          ? mainReach
          : larger(mainReach, MEASURE.times(0.5, q.deadboltCylinderDiameter));
      })();
      const knockWidth = MEASURE.less(width, MEASURE.plus(backset, hardwareReach));
      const knockCenterX = MEASURE.less(hingeX, MEASURE.times(MEASURE.times(sign, 0.5), knockWidth));
      leafSites["knockPanel"] = padSite(
        [knockWidth, height],
        [knockCenterX, halfH, halfT],
        facing("+z", "+x"),
      );

      const bodies: Record<string, IStandingBodies.IBody> = {
        frame: {
          solids: frameSolids,
          ports: {
            mount: { at: [0, 0, 0], accepts: "base" },
          },
          sites: {
            aperture: apertureSite(
              [sliding ? slidingOpening : width, height, build.frame],
              [sliding ? MEASURE.times(MEASURE.times(-sign, 0.5), build.rest) : 0, 0, 0],
            ),
          },
        },
        leaf: {
          solids: leafSolids,
          sites: leafSites,
        },
      };

      const joints: Record<string, IStandingBodies.IJoint> = {
        [sliding ? "slide" : "hinge"]: sliding
          ? {
              type: "slide",
              parent: "frame",
              child: "leaf",
              at: [axisX, grasp, halfT],
              turn: facing(sign > 0 ? "+x" : "-x", "+z"),
              range: [0, slidingOpening],
            }
          : {
              type: "hinge",
              parent: "frame",
              child: "leaf",
              at: [hingeX, grasp, halfT],
              turn: facing(sign > 0 ? "+y" : "-y", sign > 0 ? "-x" : "+x"),
              range: [0, q.swing],
            },
      };

      if (turns) {
        const latchSolids: Record<string, IStandingBodies.Solid> = {};
        const latchSites: Record<string, IStandingBodies.ISite> = {};
        for (const [face, out] of [
          ["pull", 1],
          ["push", -1],
        ] as const) {
          const stemZ = MEASURE.times(out, MEASURE.plus(halfT, MEASURE.times(0.5, q.projection)));
          const gripZ = MEASURE.times(out, MEASURE.plus(halfT, q.projection));
          latchSolids[`${face}-stem`] = {
            shape: { type: "cylinder", radius: BAR, height: q.projection },
            at: [axisX, grasp, stemZ],
            turn: facing(out > 0 ? "+z" : "-z", "+x"),
            material: "steel",
            color: colors.metal,
            share: 0.1,
            drawing: dressOf(DOOR_DRESSES, `${face}-stem`),
          };
          if (hardware === "lever") {
            const gripX = MEASURE.plus(axisX, MEASURE.times(MEASURE.times(sign, 0.5), q.grip));
            latchSolids[`${face}-grip`] = {
              shape: { type: "cylinder", radius: BAR, height: q.grip },
              at: [gripX, grasp, gripZ],
              turn: facing(sign > 0 ? "+x" : "-x", "+y"),
              material: "steel",
              color: colors.metal,
              share: 0.15,
            };
            latchSites[face] = gripSite(
              q.grip,
              BAR,
              [gripX, grasp, gripZ],
              facing("+y", sign > 0 ? "+x" : "-x"),
            );
          } else {
            const knobR = MEASURE.times(0.5, q.grip);
            latchSolids[`${face}-grip`] = {
              shape: { type: "sphere", radius: knobR },
              at: [axisX, grasp, gripZ],
              material: "steel",
              color: colors.metal,
              share: 0.15,
            };
            latchSites[face] = roundSite(
              knobR,
              [axisX, grasp, gripZ],
              facing(out > 0 ? "+z" : "-z", "+y"),
            );
          }
        }
        bodies["latch"] = { solids: latchSolids, sites: latchSites };
        bodies["latchBolt"] = {
          solids: {
            "latch-bolt": {
              shape: {
                type: "box",
                width: latchBolt.throw,
                height: latchBolt.height,
                depth: latchBolt.thickness,
              },
              at: [MEASURE.less(latchX, MEASURE.times(sign, MEASURE.times(0.5, latchBolt.throw))), grasp, 0],
              material: "steel",
              color: colors.bolt,
              share: 0.08,
              drawing: dressOf(DOOR_DRESSES, "latch-bolt"),
            },
          },
        };
        joints["latch"] = {
          type: "hinge",
          parent: "leaf",
          child: "latch",
          at: [axisX, grasp, MEASURE.times(-sign, halfT)],
          turn: facing(sign > 0 ? "-z" : "+z", sign > 0 ? "+x" : "-x"),
          range: [0, q.latchTurn],
        };
        joints["latchBolt"] = {
          type: "slide",
          parent: "leaf",
          child: "latchBolt",
          at: [latchX, grasp, 0],
          turn: facing(sign > 0 ? "+x" : "-x", "+y"),
          range: [0, latchBolt.throw],
          drive: "follower",
        };
      }

      if (deadbolt !== undefined) {
        const thumbZ = MEASURE.times(-1, MEASURE.plus(halfT, MEASURE.plus(ROSE_DEPTH, MEASURE.times(0.5, THUMBTURN_DEPTH))));
        bodies["deadboltThumbturn"] = {
          solids: {
            "deadbolt-thumbturn": {
              shape: {
                type: "box",
                width: q.deadboltThumbturnLength,
                height: bolt.thumbturnHeight,
                depth: THUMBTURN_DEPTH,
              },
              at: [axisX, above, thumbZ],
              material: "steel",
              color: colors.bolt,
              share: 0.06,
              drawing: dressOf(DOOR_DRESSES, "deadbolt-thumbturn"),
            },
          },
        };
        bodies["deadbolt"] = {
          solids: {
            "deadbolt-bolt": {
              shape: {
                type: "cylinder",
                radius: MEASURE.times(0.5, bolt.diameter),
                height: bolt.throw,
              },
              at: [
                MEASURE.plus(latchX, MEASURE.times(sign, MEASURE.plus(bolt.sunk, MEASURE.times(0.5, bolt.throw)))),
                above,
                0,
              ],
              turn: facing(sign > 0 ? "+x" : "-x", "+y"),
              material: "steel",
              color: colors.bolt,
              share: 0.08,
              drawing: dressOf(DOOR_DRESSES, "deadbolt-bolt"),
            },
          },
        };
        joints["deadboltThumbturn"] = {
          type: "hinge",
          parent: "leaf",
          child: "deadboltThumbturn",
          at: [axisX, above, thumbZ],
          turn: facing("-z", sign > 0 ? "+x" : "-x"),
          range: [0, q.deadboltTurn],
        };
        joints["deadbolt"] = {
          type: "slide",
          parent: "leaf",
          child: "deadbolt",
          at: [latchX, above, 0],
          turn: facing(sign > 0 ? "-x" : "+x", "+y"),
          range: [0, bolt.throw],
          drive: "follower",
        };
      }

      const mainJoint = sliding ? "slide" : "hinge";
      const couplings: IAutoMovieModelDeclaration.IBind<
        NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["couplings"]>,
        string
      > = [
        ...(turns
          ? [
              stroked<string>("latchBolt", "latch"),
              shutUntil<string>(
                mainJoint,
                "latch",
                MEASURE.times(latchBolt.release, q.latchTurn),
              ),
            ]
          : []),
        ...(deadbolt === undefined
          ? []
          : [
              stroked<string>("deadbolt", "deadboltThumbturn"),
              {
                type: "sum" as const,
                id: "deadboltCatch",
                terms: [{ coordinate: { of: mainJoint }, factor: 1 }],
                range: { least: 0, most: 0 },
                while: [
                  {
                    coordinate: { of: mainJoint },
                    range: { least: 0, most: 0 },
                  },
                  {
                    coordinate: { of: "deadboltThumbturn" },
                    range: {
                      least: MEASURE.times(bolt.holds, q.deadboltTurn),
                      most: q.deadboltTurn,
                    },
                  },
                ],
              },
            ]),
      ];

      // Record opening resistance on the leaf joint: N on a slide, N·m (force × pull lever arm) on a hinge.
      const pullArm: PartMeasure =
        hardware === "lever"
          ? MEASURE.less(width, MEASURE.plus(backset, MEASURE.times(0.5, q.grip)))
          : MEASURE.less(width, backset);
      const coordinates: IAutoMovieModelDeclaration.IBind<
        NonNullable<NonNullable<IAutoMoviePartAssembly["rig"]>["coordinates"]>,
        string
      > = [
        {
          coordinate: { of: mainJoint },
          friction: sliding ? q.force : MEASURE.times(q.force, pullArm),
        },
      ];

      return declareStandingBodies({
        base: "frame",
        totalKg: mass,
        bodies,
        joints,
        rig: {
          ...(couplings.length > 0 ? { couplings } : {}),
          coordinates,
        },
      }, { leaves: ["leaf"] });
    },
  );

  return assembled;
}
