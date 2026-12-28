import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { FIXTURE_DETAILS } from "../fixture-detail/FIXTURE_DETAILS";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import type { PartMeasure } from "../part-templates/mechanism/PartMeasure";
import { declareDrawnPart } from "../part-templates/mechanism/declareDrawnPart";
import { facing } from "../part-templates/mechanism/facing";
import { ELEVATOR_BANDS } from "../passenger-conveyance/ELEVATOR_BANDS";
import { ELEVATOR_CARS } from "../passenger-conveyance/ELEVATOR_CARS";
import { ELEVATOR_COLORS } from "../passenger-conveyance/ELEVATOR_COLORS";
import { ELEVATOR_DOORS } from "../passenger-conveyance/ELEVATOR_DOORS";
import { ELEVATOR_REFERENCE } from "../passenger-conveyance/ELEVATOR_REFERENCE";
import { ELEVATOR_ROUGHNESS } from "../passenger-conveyance/ELEVATOR_ROUGHNESS";
import { ELEVATOR_UNITS } from "../passenger-conveyance/ELEVATOR_UNITS";
import { elevatorLeaves } from "../passenger-conveyance/elevatorLeaves";
import { rearElevatorLeaf } from "../passenger-conveyance/rearElevatorLeaf";
import { dressOf } from "../sport-parts/dressOf";
import { apertureSite } from "./apertureSite";
import { padSite } from "./padSite";

type Dimension = AutoMovieArchetypeElevator.Dimension;

/** Parameters for declaring a passenger elevator car and landing doors as a part. */
export interface IDeclareElevatorPartParams
  extends Partial<Record<Exclude<Dimension, "height" | "doorHeight">, PartMeasure>> {
  /** Wall, floor and roof thickness in metres. Default `0.05`. */
  readonly wall?: number;

  /** Door panel thickness in metres. Default `0.03`. */
  readonly leaf?: number;

  /** KONE nominal car height in mm (`"2100"`..`"2400"`). Default `"2200"`. */
  readonly car?: keyof typeof ELEVATOR_CARS;

  /** KONE nominal doorway height in mm (`"2000"`..`"2300"`). Default `"2100"`. */
  readonly doorway?: keyof typeof ELEVATOR_DOORS;

  /** Custom car and doorway clear heights in metres. */
  readonly heights?: { readonly car: number; readonly door: number };

  /** Door leaf arrangement from `-X` to `+X`. Default centre-opening pair. */
  readonly leaves?: readonly AutoMovieArchetypeElevator.ILeaf[];

  /** Lateral offset of the doorway centre toward `+X` in metres. Default `0`. */
  readonly aside?: number;

  /** Whether the car also has a matching rear door in place of the back wall. Default `false`. */
  readonly rear?: boolean;

  /** Optional interior riders' floor-button panel. */
  readonly panel?: AutoMovieArchetypeElevator.IPanel;

  /** Color overrides over {@link ELEVATOR_COLORS}. */
  readonly colors?: Readonly<
    Partial<Record<AutoMovieArchetypeElevator.Colored, string>>
  >;
}

/**
 * Declare a passenger lift car at a landing with sliding front (and optional rear)
 * door leaves, landing `call` button, optional `floorButton1..N` panel, `entrance`,
 * optional `rearEntrance` and `inside` floor sites.
 */
export function declareElevatorPart(
  params: IDeclareElevatorPartParams = {},
): IAutoMoviePartAssembly {
  const wall: number = params.wall ?? 0.05;
  const leaf: number = params.leaf ?? 0.03;
  const aside: number = params.aside ?? 0;
  const rear: boolean = params.rear ?? false;
  const colors = { ...ELEVATOR_COLORS, ...params.colors };
  const leafSpecs = elevatorLeaves(params.leaves);
  const layers: number = 1 + Math.max(...leafSpecs.map(({ layer }) => layer));
  const carHeight: number =
    params.heights?.car ?? ELEVATOR_CARS[params.car ?? "2200"].height!;
  const doorHeightVal: number =
    params.heights?.door ?? ELEVATOR_DOORS[params.doorway ?? "2100"].doorHeight!;

  return declareDrawnPart<Dimension>(
    {
      family: "elevator",
      units: ELEVATOR_UNITS,
      bands: ELEVATOR_BANDS,
      limits: {
        ...authoredLimits<Dimension>(ELEVATOR_UNITS, {
          mass: "The empty elevator car mass.",
          height: "The elevator car interior height.",
          doorHeight: "The elevator doorway clear height.",
        }),
      },
      constraints: [
        {
          terms: { height: 1, doorHeight: -1 },
          minimum: 0,
          open: "minimum",
          reason: "A header closes the car over the door.",
        },
        {
          terms: { width: 1, door: -1 },
          minimum: 2 * Math.abs(aside),
          open: "minimum",
          reason: "A front return stands on each side of the door.",
        },
        {
          terms: { depth: 1, returnDepth: -1 },
          minimum: wall,
          reason: "The leaves slide in front of the front returns.",
        },
      ],
    },
    {
      width: params.width ?? ELEVATOR_REFERENCE.width,
      depth: params.depth ?? ELEVATOR_REFERENCE.depth,
      returnDepth: params.returnDepth ?? ELEVATOR_REFERENCE.returnDepth,
      door: params.door,
      height: carHeight,
      doorHeight: doorHeightVal,
      callHeight: params.callHeight,
      frame: params.frame ?? ELEVATOR_REFERENCE.frame,
      leafGap: params.leafGap ?? ELEVATOR_REFERENCE.leafGap,
      stationWidth: params.stationWidth ?? ELEVATOR_REFERENCE.stationWidth,
      stationHeight: params.stationHeight ?? ELEVATOR_REFERENCE.stationHeight,
      stationDepth: params.stationDepth ?? ELEVATOR_REFERENCE.stationDepth,
      callButton: params.callButton ?? ELEVATOR_REFERENCE.callButton,
      callTravel: params.callTravel ?? ELEVATOR_REFERENCE.callTravel,
      buttonGap: params.buttonGap ?? ELEVATOR_REFERENCE.buttonGap,
      panelPlate: params.panelPlate ?? ELEVATOR_REFERENCE.panelPlate,
      panelMargin: params.panelMargin ?? ELEVATOR_REFERENCE.panelMargin,
      mass: params.mass ?? 750,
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
      const outerW = M.plus(width, 2 * wall);
      const halfW = M.times(0.5, width);
      const halfH = M.times(0.5, height);
      const halfD = M.times(0.5, depth);
      const behind = M.times(-1, depth);
      const headerH = M.less(height, doorHeight);
      const headerY = M.plus(doorHeight, M.times(0.5, headerH));
      const landingFaceZ = M.times(layers, M.plus(leaf, leafGap));
      const sheetDress = (name: string) => dressOf(FIXTURE_DETAILS.conveyance, name);

      const carSolids: Record<string, IStandingBodies.Solid> = {
        floor: {
          shape: { type: "box", width: outerW, height: wall, depth },
          at: [0, -wall / 2, M.times(-1, halfD)],
          material: "steel",
          color: colors.floor,
          roughness: ELEVATOR_ROUGHNESS.floor,
          share: 4,
          drawing: sheetDress("floor"),
        },
        roof: {
          shape: { type: "box", width: outerW, height: wall, depth },
          at: [0, M.plus(height, wall / 2), M.times(-1, halfD)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("roof"),
        },
        "side-left": {
          shape: { type: "box", width: wall, height, depth },
          at: [M.plus(halfW, wall / 2), halfH, M.times(-1, halfD)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("side-left"),
        },
        "side-right": {
          shape: { type: "box", width: wall, height, depth },
          at: [M.times(-1, M.plus(halfW, wall / 2)), halfH, M.times(-1, halfD)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("side-right"),
        },
        header: {
          shape: { type: "box", width: door, height: headerH, depth: wall },
          at: [aside, headerY, M.plus(M.less(returnDepth, depth), wall / 2)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 1,
          drawing: sheetDress("header"),
        },
        "landing-head": {
          shape: { type: "box", width: door, height: headerH, depth: wall },
          at: [aside, headerY, M.plus(landingFaceZ, wall / 2)],
          material: "steel",
          color: colors.landing,
          roughness: ELEVATOR_ROUGHNESS.landing,
          share: 1,
          drawing: sheetDress("landing-head"),
        },
      };

      const returnZ = M.plus(M.less(returnDepth, depth), wall / 2);
      const rearReturnZ = M.less(M.times(-1, returnDepth), wall / 2);
      for (const [side, sign] of [
        ["left", 1 as const],
        ["right", -1 as const],
      ] as const) {
        const retW = M.less(M.times(0.5, M.less(width, door)), sign * aside);
        const retX = M.plus(
          M.plus(M.times(sign * 0.5, door), aside),
          M.times(sign * 0.5, retW),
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
        const landW = M.plus(retW, wall);
        const landX = M.plus(
          M.plus(M.times(sign * 0.5, door), aside),
          M.times(sign * 0.5, landW),
        );
        carSolids[`landing-${side}`] = {
          shape: { type: "box", width: landW, height, depth: wall },
          at: [landX, halfH, M.plus(landingFaceZ, wall / 2)],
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
          at: [0, halfH, M.less(behind, wall / 2)],
          material: "steel",
          color: colors.walls,
          roughness: ELEVATOR_ROUGHNESS.walls,
          share: 3,
          drawing: sheetDress("back"),
        };
      }

      // Landing call station on +X landing wall face.
      const leftRetW = M.less(M.times(0.5, M.less(width, door)), aside);
      const leftLandW = M.plus(leftRetW, wall);
      const callX = M.plus(M.plus(M.times(0.5, door), aside), M.times(0.5, leftLandW));
      const landingFrontZ = M.plus(landingFaceZ, wall);
      carSolids["call-station"] = {
        shape: {
          type: "box",
          width: stationWidth,
          height: stationHeight,
          depth: stationDepth,
        },
        at: [callX, callHeight, M.plus(landingFrontZ, M.times(0.5, stationDepth))],
        material: "steel",
        color: colors.plates,
        share: 0.08,
        drawing: sheetDress("header"),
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
            inside: padSite([width, depth], [0, 0, M.times(-1, halfD)]),
          },
        },
        call: {
          solids: {
            "call-key": {
              shape: {
                type: "box",
                width: callButton,
                height: callButton,
                depth: callTravel,
              },
              at: [
                callX,
                callHeight,
                M.plus(landingFrontZ, M.plus(stationDepth, M.times(0.5, callTravel))),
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
                M.plus(landingFrontZ, M.plus(stationDepth, callTravel)),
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
          at: [callX, callHeight, M.plus(landingFrontZ, stationDepth)],
          turn: facing("-z", "+x"),
          range: [0, callTravel],
        },
      };

      // Door leaves (front + optional rear).
      const addDoors = (zBase: PartMeasure, into: 1 | -1, out: 1 | -1): void => {
        for (const spec of leafSpecs) {
          const id = out === 1 ? spec.id : rearElevatorLeaf(spec.id);
          const leafW = M.times(spec.width, door);
          const leafX = M.plus(M.times(spec.from + spec.width / 2, door), aside);
          const layerOffset = M.times(spec.layer * into, M.plus(leaf, leafGap));
          const leafZ = M.plus(M.plus(zBase, layerOffset), into * (leaf / 2));
          bodies[id] = {
            solids: {
              [`${id}-leaf`]: {
                shape: { type: "box", width: leafW, height: doorHeight, depth: leaf },
                at: [leafX, M.times(0.5, doorHeight), leafZ],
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
            at: [leafX, M.times(0.5, doorHeight), leafZ],
            turn: facing(spec.sign > 0 ? "+x" : "-x", "+z"),
            range: [0, M.times(spec.travel, door)],
          };
        }
      };

      addDoors(0, 1, 1);
      if (rear) addDoors(behind, -1, -1);

      // Optional interior floor-button panel on +X front return inner (-Z) face.
      if (params.panel !== undefined) {
        const { floors, lowest, pitch, button, travel } = params.panel;
        const panelX = M.plus(M.plus(M.times(0.5, door), aside), M.times(0.5, leftRetW));
        const innerReturnZ = M.less(returnDepth, depth);
        const plateW = M.plus(button, M.times(2, panelMargin));
        const plateH = floors * pitch;
        carSolids["car-panel"] = {
          shape: { type: "box", width: plateW, height: plateH, depth: panelPlate },
          at: [
            panelX,
            lowest + ((floors - 1) * pitch) / 2,
            M.less(innerReturnZ, M.times(0.5, panelPlate)),
          ],
          material: "steel",
          color: colors.plates,
          share: 0.1,
          drawing: sheetDress("header"),
        };
        for (let i = 1; i <= floors; i += 1) {
          const btnId = `floorButton${i}`;
          const by = lowest + (i - 1) * pitch;
          const btnZ = M.less(innerReturnZ, M.plus(panelPlate, travel / 2));
          bodies[btnId] = {
            solids: {
              [`car-key-${i}`]: {
                shape: { type: "box", width: button, height: button, depth: travel },
                at: [panelX, by, btnZ],
                material: "steel",
                color: colors.buttons,
                share: 0.01,
                drawing: sheetDress("call-key"),
              },
            },
            sites: {
              [btnId]: padSite(
                [button, button],
                [panelX, by, M.less(innerReturnZ, M.plus(panelPlate, travel))],
                facing("-z", "+x"),
              ),
            },
          };
          joints[btnId] = {
            type: "slide",
            parent: "car",
            child: btnId,
            at: [panelX, by, M.less(innerReturnZ, panelPlate)],
            turn: facing("+z", "+x"),
            range: [0, travel],
          };
        }
      }

      return declareStandingBodies({
        base: "car",
        totalKg: mass,
        bodies,
        joints,
      });
    },
  );
}
