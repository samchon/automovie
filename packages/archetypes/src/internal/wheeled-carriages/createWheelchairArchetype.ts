import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
} from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareCastors } from "../vehicle-structures/declareCastors";
import type { IWheelchairFittings } from "./IWheelchairFittings";
import { WHEELCHAIR_SIDES } from "./WHEELCHAIR_SIDES";
import { WHEELCHAIR_VEHICLE } from "./WHEELCHAIR_VEHICLE";
import { declareArmMounts } from "./declareArmMounts";
import { declareWheelLocks } from "./declareWheelLocks";
import { declareWheelchairFrame } from "./declareWheelchairFrame";
import { declareWheelchairWheels } from "./declareWheelchairWheels";
import { drawWheelchair } from "./drawWheelchair";
import { measureWheelchair } from "./measureWheelchair";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Affordance = AutoMovieArchetypeWheelchair.Affordance;
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

const CLOTH = {
  color: "#2f3a48",
  density: MATERIAL_DENSITIES.foamRubber,
} as const;

/**
 * A chair on two spoked rear wheels and two casters that turn to follow it, with
 * handrims when self-propelled.
 *
 * @todo The running gear rolls the two rear wheels. The compiler has none whose
 *   casters turn and roll to follow the way it goes, nor a lock that holds a wheel:
 *   the casters' four joints and the locked wheels are left to a performance.
 */
export function createWheelchairArchetype(
  params: AutoMovieArchetypeWheelchair.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const rims: boolean = params.kind === "selfPropelled";
  const mounted: boolean = params.removableArmrests === true;
  const at = measureWheelchair(rims);
  const seatWidth = quantity<Dimension>("seatWidth");
  const seatDepth = quantity<Dimension>("seatDepth");
  const seatHeight = quantity<Dimension>("seatHeight");
  const backHeight = quantity<Dimension>("backHeight");
  const thickness = quantity<Dimension>("seatThickness");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const armThickness = quantity<Dimension>("armThickness");

  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "back",
      size: [seatWidth, backHeight, quantity<Dimension>("backThickness")],
      on: {
        part: "seat",
        align: { z: "min" },
        axes: "model",
        turn: { x: scaled(-1, quantity<Dimension>("backAngle")) },
      },
      by: { y: "min" },
      ...CLOTH,
    },
    ...WHEELCHAIR_SIDES.map(
      ({ side, inner }): Bind<IBoxRow> => ({
        id: `footplate-${side}`,
        size: [
          at.halfSeat,
          quantity<Dimension>("plateThickness"),
          quantity<Dimension>("plateDepth"),
        ],
        on: {
          part: null,
          offset: {
            x: 0,
            y: difference(seatHeight, quantity<Dimension>("footDrop")),
            z: difference(quantity<Dimension>("length"), at.wheel),
          },
        },
        by: { x: inner, z: "max" },
        color: "#22262b",
        density: MATERIAL_DENSITIES.polypropylene,
      }),
    ),
  ]);
  const casters = declareCastors<Dimension, Affordance>(
    WHEELCHAIR_SIDES.map(({ side, sign, swivel, roll }) => ({
      id: side,
      x: scaled(sign, at.frame),
      z: at.pin,
      under: at.under,
      radius: scaled(0.5, quantity<Dimension>("casterDiameter")),
      width: quantity<Dimension>("casterWidth"),
      trail: quantity<Dimension>("casterTrail"),
      leg: quantity<Dimension>("casterLeg"),
      toward: -1,
      swivel,
      roll,
      finish: {
        tread: {
          color: "#22262b",
          density: MATERIAL_DENSITIES.rubber,
          surface: "rubber",
        },
        fork: { color: "#55595f", density: MATERIAL_DENSITIES.aluminium },
      },
    })),
  );
  const wheels = declareWheelchairWheels(
    at,
    rims,
    params.wheelSpokes ?? 24,
    params.wheelLocks === true,
  );
  const fittings: readonly IWheelchairFittings[] = [
    ...(params.wheelLocks === true ? [declareWheelLocks(at)] : []),
    ...(mounted ? [declareArmMounts()] : []),
  ];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "wheelchair",
    name: rims ? "wheelchair" : "transport wheelchair",
    draw: drawWheelchair(params, seed),
    runningGear: WHEELCHAIR_VEHICLE,
    parts: [
      ...parts,
      {
        id: "seat",
        ...CLOTH,
        shape: {
          type: "plate",
          width: seatWidth,
          thickness,
          // Its upper face passes the stated edge.
          from: at.seatAt("rear", thickness),
          to: at.seatAt("front", thickness),
          lies: "above",
        },
      },
      ...declareWheelchairFrame(at, mounted),
      ...wheels.parts,
      ...casters.parts,
      ...fittings.flatMap((fitting) => fitting.parts),
    ],
    repeats: wheels.repeats,
    connections: [
      ...connections,
      ...wheels.connections,
      ...casters.connections,
      ...fittings.flatMap((fitting) => fitting.connections),
    ],
    joints: touching([
      ...fittings.flatMap((fitting) => fitting.joints),
      ...wheels.joints,
      ...casters.joints,
      ...WHEELCHAIR_SIDES.flatMap(
        ({ side, sign, hinge }): Bind<IAutoMovieModelJoint<Affordance>>[] => [
          // Each footplate and its hanger swing out about the hanger's top.
          ...(params.swingAwayFootplates === true
            ? [
                {
                  id: hinge,
                  kind: "hinge" as const,
                  at: {
                    part: null,
                    offset: { x: scaled(sign, at.frame), y: seatHeight, z: seatDepth },
                    facing: {
                      out: { x: 0, y: sign, z: 0 },
                      along: { x: 0, y: 0, z: 1 },
                    },
                  },
                  travel: 90,
                  carries: [`hanger-${side}`, `footplate-${side}`],
                  rides: null,
                },
              ]
            : []),
          {
            id: `${side}Footplate`,
            kind: "pedal",
            at: { part: `footplate-${side}`, align: { y: "max" } },
            carries: [],
            width: at.halfSeat,
            depth: quantity<Dimension>("plateDepth"),
          },
        ],
      ),
    ]),
    sites: touching([
      {
        id: "seat",
        kind: "seat",
        at: { part: null, offset: { y: seatHeight, z: seatDepth } },
        materialPart: "seat",
        depth: seatDepth,
        width: seatWidth,
        back: backHeight,
        footrests: { left: "leftFootplate", right: "rightFootplate" },
      },
      ...WHEELCHAIR_SIDES.map(({ side }) => ({
        // Along the grip, which runs fore and aft.
        id: `${side}Handle` as const,
        kind: "handle" as const,
        symmetry: "round" as const,
        at: {
          part: `handle-${side}`,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: gripDiameter,
        length: quantity<Dimension>("gripLength"),
      })),
      ...WHEELCHAIR_SIDES.map(({ side }) => ({
        id: `${side}Arm` as const,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: `arm-${side}`,
          axes: "model" as const,
          offset: { y: scaled(0.5, armThickness) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: { part: `arm-${side}` },
        length: seatDepth,
      })),
      ...fittings.flatMap((fitting) => fitting.sites),
    ]),
    relations: WHEELCHAIR_SIDES.flatMap(
      ({ side }): Bind<IAutoMovieModelRelation<Affordance>>[] => [
        {
          // Whichever way the fork has turned.
          type: "apart",
          things: [`castor-${side}`, `fork-${side}-left`, `fork-${side}-right`],
          from: [
            `wheel-${side}`,
            `footplate-${side}`,
            `hanger-${side}`,
            ...(params.wheelLocks === true ? [`lock-shoe-${side}`, `lock-lever-${side}`] : []),
          ],
        },
        ...(mounted
          ? [
              {
                type: "apart" as const,
                things: [`arm-socket-${side}-rear`, `arm-socket-${side}-front`],
                from: [`wheel-${side}`],
              },
            ]
          : []),
      ],
    ),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
    },
  };
}
