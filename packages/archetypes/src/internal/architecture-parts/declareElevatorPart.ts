import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
import { withReference } from "../authored-measures/withReference";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { placedPort } from "../part-templates/placedPort";
import { ELEVATOR_BANDS } from "../passenger-conveyance/ELEVATOR_BANDS";
import { ELEVATOR_BUILD } from "../passenger-conveyance/ELEVATOR_BUILD";
import { elevatorCars } from "../passenger-conveyance/elevatorCars";
import { ELEVATOR_COLORS } from "../passenger-conveyance/ELEVATOR_COLORS";
import { ELEVATOR_REFERENCE } from "../passenger-conveyance/ELEVATOR_REFERENCE";
import { ELEVATOR_ROUGHNESS } from "../passenger-conveyance/ELEVATOR_ROUGHNESS";
import { ELEVATOR_UNITS } from "../passenger-conveyance/ELEVATOR_UNITS";
import { elevatorFit } from "../passenger-conveyance/elevatorFit";
import { elevatorLeaves } from "../passenger-conveyance/elevatorLeaves";
import { elevatorSizes } from "../passenger-conveyance/elevatorSizes";
import { rearElevatorLeaf } from "../passenger-conveyance/rearElevatorLeaf";
import { dressOf } from "../sport-parts/dressOf";
import type { IDeclareElevatorPartParams } from "./IDeclareElevatorPartParams";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeElevator.Dimension | "floors";

/**
 * Declare a passenger lift car at a landing with sliding front (and optional rear)
 * door leaves, landing `call` button, optional `floorButton1..N` panel, `entrance`,
 * optional `rearEntrance` and `inside` floor sites.
 */
export function declareElevatorPart(
  params: IDeclareElevatorPartParams = {},
): IAutoMoviePartAssembly {
  const wall: number = params.wall ?? ELEVATOR_BUILD.wall;
  const leaf: number = params.leaf ?? ELEVATOR_BUILD.leaf;
  const aside: number = params.aside ?? 0;
  const rear: boolean = params.rear ?? false;
  const colors = { ...ELEVATOR_COLORS, ...params.colors };
  const leafSpecs = elevatorLeaves(params.leaves);
  const layers = leafSpecs.reduce<PartMeasure>(
    (count, { layer }) => MEASURE.most(count, MEASURE.plus(layer, 1)), 0,
  );
  // Only the unlisted pair is free of the maker's figures. If a name is also
  // given, let the draw report any disagreement with the stated heights.
  const own = params.heights !== undefined &&
    params.car === undefined && params.doorway === undefined;

  const draw = withReference<Dimension>(
    {
      family: "elevator",
      units: { ...ELEVATOR_UNITS, floors: "" },
      bands: ELEVATOR_BANDS,
      ...(own ? {} : {
        choices: {
          car: {
            value: params.car ?? "2200",
            options: elevatorCars(params.doorway ?? "2100"),
          },
        },
      }),
      limits: {
        ...(params.panel === undefined ? {} : {
          floors: countLimit<Dimension>(1, "A panel serves at least one floor.", MOST_COPIES),
        }),
        ...authoredLimits<AutoMovieArchetypeElevator.Dimension>(ELEVATOR_UNITS, {
          mass: "The empty elevator car mass.",
          ...(own ? {
            height: "The elevator car interior height.",
            doorHeight: "The elevator doorway clear height.",
          } : {}),
        }),
      },
      constraints: elevatorFit(wall, aside, params.leaves),
    },
    elevatorSizes<number>(ELEVATOR_REFERENCE, params.panel),
  );
  return declareDrawnPart<Dimension>(
    draw,
    {
      ...draw.fixed,
      ...elevatorSizes<PartMeasure>(params, params.panel),
      // With no panel, retain only the author's explicit, unused measurements.
      ...(params.panel === undefined ? {
        panelPlate: params.panelPlate,
        panelMargin: params.panelMargin,
      } : {}),
      floors: params.panel?.floors,
      height: params.heights?.car,
      doorHeight: params.heights?.door,
      mass: params.mass ?? ELEVATOR_BUILD.mass,
    },
    (q) => {
      const {
        width,
        depth,
        returnDepth,
        door,
        height,
        doorHeight,
        callHeight,
        frame,
        buttonGap,
        leafGap,
        stationWidth,
        stationHeight,
        stationDepth,
        callButton,
        callTravel,
        panelPlate,
        panelMargin,
        mass,
      } = q;
      const outerW = MEASURE.plus(width, MEASURE.times(2, wall));
      const halfW = MEASURE.times(0.5, width);
      const halfH = MEASURE.times(0.5, height);
      const halfD = MEASURE.times(0.5, depth);
      const behind = MEASURE.times(-1, depth);
      const headerH = MEASURE.less(height, doorHeight);
      const headerY = MEASURE.plus(doorHeight, MEASURE.times(0.5, headerH));
      const landingFaceZ = MEASURE.times(layers, MEASURE.plus(leaf, leafGap));
      const gapAround = (button: PartMeasure) => MEASURE.plus(button, MEASURE.times(2, buttonGap));
      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);

      const carSolids: Record<string, IStandingBodies.Solid> = {
        floor: {
          shape: { type: "box", width: outerW, height: wall, depth },
          at: [0, MEASURE.times(-0.5, wall), MEASURE.times(-1, halfD)],
          material: "steel",
          color: colors.floor,
          roughness: ELEVATOR_ROUGHNESS.floor,
          share: 4,
          drawing: sheetDress("floor"),
        },
        roof: {
          shape: { type: "box", width: outerW, height: wall, depth },
          at: [0, MEASURE.plus(height, MEASURE.times(0.5, wall)), MEASURE.times(-1, halfD)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("roof"),
        },
        "side-left": {
          shape: { type: "box", width: wall, height, depth },
          at: [MEASURE.plus(halfW, MEASURE.times(0.5, wall)), halfH, MEASURE.times(-1, halfD)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("side-left"),
        },
        "side-right": {
          shape: { type: "box", width: wall, height, depth },
          at: [MEASURE.times(-1, MEASURE.plus(halfW, MEASURE.times(0.5, wall))), halfH, MEASURE.times(-1, halfD)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("side-right"),
        },
        header: {
          shape: { type: "box", width: door, height: headerH, depth: wall },
          at: [aside, headerY, MEASURE.plus(MEASURE.less(returnDepth, depth), MEASURE.times(0.5, wall))],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 1,
          drawing: sheetDress("header"),
        },
        "frame-head": {
          shape: { type: "box", width: door, height: frame, depth: wall },
          at: [aside, MEASURE.plus(doorHeight, MEASURE.times(0.5, frame)), MEASURE.plus(landingFaceZ, MEASURE.times(0.5, wall))],
          material: "steel",
          color: colors.doors,
          share: 0.1,
          drawing: sheetDress("landing-head"),
        },
        "landing-head": {
          shape: { type: "box", width: door, height: MEASURE.less(headerH, frame), depth: wall },
          at: [aside, MEASURE.plus(headerY, MEASURE.times(0.5, frame)), MEASURE.plus(landingFaceZ, MEASURE.times(0.5, wall))],
          material: "steel",
          color: colors.landing,
          roughness: ELEVATOR_ROUGHNESS.landing,
          share: 1,
          drawing: sheetDress("landing-head"),
        },
      };

      const returnZ = MEASURE.plus(MEASURE.less(returnDepth, depth), MEASURE.times(0.5, wall));
      const rearReturnZ = MEASURE.less(MEASURE.times(-1, returnDepth), MEASURE.times(0.5, wall));
      for (const [side, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const retW = MEASURE.less(MEASURE.times(0.5, MEASURE.less(width, door)), MEASURE.times(sign, aside));
        const retX = MEASURE.plus(
          MEASURE.plus(MEASURE.times(MEASURE.times(sign, 0.5), door), aside),
          MEASURE.times(MEASURE.times(sign, 0.5), retW),
        );
        carSolids[`return-${side}`] = {
          shape: { type: "box", width: retW, height, depth: wall },
          at: [retX, halfH, returnZ],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 1.5,
          drawing: sheetDress(`return-${side}`),
        };
        const landW = MEASURE.less(MEASURE.plus(retW, wall), frame);
        const jamb = MEASURE.plus(MEASURE.times(MEASURE.times(sign, 0.5), door), aside);
        carSolids[`frame-${side}`] = {
          shape: { type: "box", width: frame, height, depth: wall },
          at: [MEASURE.plus(jamb, MEASURE.times(MEASURE.times(sign, 0.5), frame)), halfH, MEASURE.plus(landingFaceZ, MEASURE.times(0.5, wall))],
          material: "steel",
          color: colors.doors,
          share: 0.2,
          drawing: sheetDress(`landing-${side}`),
        };
        const landX = MEASURE.plus(
          MEASURE.plus(jamb, MEASURE.times(sign, frame)),
          MEASURE.times(MEASURE.times(sign, 0.5), landW),
        );
        carSolids[`landing-${side}`] = {
          shape: { type: "box", width: landW, height, depth: wall },
          at: [landX, halfH, MEASURE.plus(landingFaceZ, MEASURE.times(0.5, wall))],
          material: "steel",
          color: colors.landing,
          roughness: ELEVATOR_ROUGHNESS.landing,
          share: 2,
          drawing: sheetDress(`landing-${side}`),
        };
        if (rear) {
          carSolids[`rear-return-${side}`] = {
            shape: { type: "box", width: retW, height, depth: wall },
            at: [retX, halfH, rearReturnZ],
            material: "steel",
            color: colors.walls,
            roughness: ELEVATOR_ROUGHNESS.walls,
            share: 1.5,
            drawing: sheetDress(`return-${side}`),
          };
        }
      }

      if (rear) {
        carSolids["rear-header"] = {
          shape: { type: "box", width: door, height: headerH, depth: wall },
          at: [aside, headerY, rearReturnZ],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 1,
          drawing: sheetDress("header"),
        };
      } else {
        carSolids["back"] = {
          shape: { type: "box", width: outerW, height, depth: wall },
          at: [0, halfH, MEASURE.less(behind, MEASURE.times(0.5, wall))],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("back"),
        };
      }

      // Landing call station on +X landing wall face.
      const leftRetW = MEASURE.less(MEASURE.times(0.5, MEASURE.less(width, door)), aside);
      const leftLandW = MEASURE.plus(leftRetW, wall);
      const callX = MEASURE.plus(MEASURE.plus(MEASURE.times(0.5, door), aside), MEASURE.times(0.5, leftLandW));
      const landingFrontZ = MEASURE.plus(landingFaceZ, wall);
      carSolids["call-station"] = {
        shape: {
          type: "extrusion",
          outer: rectangleOutline<string>(stationWidth, stationHeight),
          holes: [rectangleOutline<string>(gapAround(callButton), gapAround(callButton))],
          depth: stationDepth,
        },
        at: [callX, callHeight, MEASURE.plus(landingFrontZ, MEASURE.times(0.5, stationDepth))],
        material: "steel",
        color: colors.plates,
        share: 0.08,
      };

      const bodies: Record<string, IStandingBodies.IBody> = {
        car: {
          solids: carSolids,
          ports: {
            mount: { at: [0, 0, 0], accepts: "base" },
          },
          sites: {
            entrance: apertureSite([door, doorHeight, wall], [aside, 0, 0]),
            ...(rear
              ? {
                  rearEntrance: apertureSite(
                    [door, doorHeight, wall],
                    [aside, 0, behind],
                    facing("+y", "-x"),
                  ),
                }
              : {}),
            inside: padSite([width, depth], [0, 0, MEASURE.times(-1, halfD)]),
          },
        },
        call: {
          solids: {
            "call-key": {
              shape: {
                type: "box",
                width: callButton,
                height: callButton,
                depth: stationDepth,
              },
              at: [
                callX,
                callHeight,
                MEASURE.plus(landingFrontZ, MEASURE.plus(MEASURE.times(0.5, stationDepth), callTravel)),
              ],
              material: "steel",
              color: colors.buttons,
              share: 0.02,
              drawing: sheetDress("call-key"),
            },
          },
          sites: {
            call: padSite(
              [callButton, callButton],
              [
                callX,
                callHeight,
                MEASURE.plus(landingFrontZ, MEASURE.plus(stationDepth, callTravel)),
              ],
              facing("+z", "+x"),
            ),
          },
        },
      };

      const joints: Record<string, IStandingBodies.IJoint> = {
        call: {
          type: "slide",
          parent: "car",
          child: "call",
          at: [callX, callHeight, MEASURE.plus(landingFrontZ, stationDepth)],
          turn: facing("-z", "+x"),
          range: [0, callTravel],
        },
      };

      // Door leaves (front + optional rear).
      const addDoors = (zBase: PartMeasure, into: 1 | -1, out: 1 | -1): void => {
        for (const spec of leafSpecs) {
          const id = out === 1 ? spec.id : rearElevatorLeaf(spec.id);
          const leafW = MEASURE.times(spec.width, door);
          const leafX = MEASURE.plus(MEASURE.times(MEASURE.plus(spec.from, MEASURE.times(0.5, spec.width)), door), aside);
          const layerOffset = MEASURE.times(into, MEASURE.times(spec.layer, MEASURE.plus(leaf, leafGap)));
          const leafZ = MEASURE.plus(MEASURE.plus(zBase, layerOffset), MEASURE.times(into, MEASURE.times(0.5, leaf)));
          bodies[id] = {
            solids: {
              [`${id}-leaf`]: {
                shape: { type: "box", width: leafW, height: doorHeight, depth: leaf },
                at: [leafX, MEASURE.times(0.5, doorHeight), leafZ],
                material: "steel",
                color: colors.doors,
                roughness: ELEVATOR_ROUGHNESS.doors,
                share: 1.5,
                drawing: sheetDress(`${id}-leaf`),
              },
            },
          };
          joints[id] = {
            type: "slide",
            parent: "car",
            child: id,
            at: [leafX, MEASURE.times(0.5, doorHeight), leafZ],
            turn: facing(spec.sign > 0 ? "+x" : "-x", "+z"),
            range: [0, MEASURE.times(spec.travel, door)],
          };
        }
      };

      addDoors(0, 1, 1);
      if (rear) addDoors(behind, -1, -1);

      // Each section carries its own button, exposed under the floor's ordinal.
      const mounts: Record<string, IStandingBodies.IMount> = {};
      let exports: IStandingBodies["exports"];
      if (params.panel !== undefined) {
        const { lowest, pitch, button, travel } = params.panel;
        const panelX = MEASURE.plus(MEASURE.times(0.5, door), aside, MEASURE.times(0.5, leftRetW));
        const keyFace = MEASURE.times(-1, MEASURE.plus(panelPlate, travel));
        const key = declareStandingBodies({
          base: "plate",
          bodies: {
            plate: {
              solids: {
                panel: {
                  shape: {
                    type: "extrusion",
                    outer: rectangleOutline<string>(MEASURE.plus(button, MEASURE.times(2, panelMargin)), pitch),
                    holes: [rectangleOutline<string>(gapAround(button), gapAround(button))],
                    depth: panelPlate,
                  },
                  at: [0, 0, MEASURE.times(-0.5, panelPlate)],
                  material: "steel",
                  color: colors.plates,
                  share: { operator: "/", left: 0.1, right: q.floors },
                },
              },
            },
            cap: {
              solids: {
                key: {
                  shape: { type: "box", width: button, height: button, depth: panelPlate },
                  at: [0, 0, MEASURE.plus(keyFace, MEASURE.times(0.5, panelPlate))],
                  material: "steel",
                  color: colors.buttons,
                  share: 0.01,
                  drawing: sheetDress("call-key"),
                },
              },
              sites: {
                press: padSite([button, button], [0, 0, keyFace], facing("-z", "+x")),
              },
            },
          },
          joints: {
            press: {
              type: "slide", parent: "plate", child: "cap",
              at: [0, 0, MEASURE.times(-1, panelPlate)],
              turn: facing("+z", "+x"),
              range: [0, travel],
            },
          },
        });
        const presses = { press: { use: "key", name: "press", each: "copy" as const } };
        mounts.panel = {
          body: "car",
          at: [panelX, lowest, MEASURE.less(returnDepth, depth)],
          part: AutoMovieArchetypePart.assemble({
            base: "mount",
            uses: {
              mount: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({ base: placedPort({ accepts: "base" }) })),
              key: AutoMovieArchetypePart.use(key, {
                course: {
                  shape: { type: "line", along: "y", align: "min" },
                  count: q.floors, least: 0, first: 1, spacing: pitch,
                },
              }),
            },
            joins: {},
            ports: { base: AutoMovieArchetypePart.ref("mount", "base"), ...presses },
            sites: presses,
            controls: presses,
          }),
        };
        const buttons = { floorButton: { use: "panel", name: "press", each: "copy" as const } };
        exports = { sites: buttons, ports: buttons, controls: buttons };
      }
      return declareStandingBodies({
        base: "car",
        mounts,
        exports,
        totalKg: mass,
        bodies,
        joints,
      });
    },
  );
}
