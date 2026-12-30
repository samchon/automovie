import { wheelLockRelease } from "./wheelLockRelease";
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
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { WHEELCHAIR_DRESS } from "../vehicle-detail/WHEELCHAIR_DRESS";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareCastors } from "../vehicle-structures/declareCastors";
import type { IWheelchairFittings } from "./IWheelchairFittings";
import { WHEELCHAIR_ARM_STATIONS } from "./WHEELCHAIR_ARM_STATIONS";
import { WHEELCHAIR_COLORS } from "./WHEELCHAIR_COLORS";
import { WHEELCHAIR_RIMS } from "./WHEELCHAIR_RIMS";
import { WHEELCHAIR_SIDES } from "./WHEELCHAIR_SIDES";
import { declareArmMounts } from "./declareArmMounts";
import { declareWheelLocks } from "./declareWheelLocks";
import { declareWheelchairFrame } from "./declareWheelchairFrame";
import { declareWheelchairWheels } from "./declareWheelchairWheels";
import { drawWheelchair } from "./drawWheelchair";
import { measureWheelchair } from "./measureWheelchair";
import { paintSlots } from "./paintSlots";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Affordance = AutoMovieArchetypeWheelchair.Affordance;
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

const CLOTH = {
  color: "cloth",
  density: MATERIAL_DENSITIES.foamRubber,
} as const;

/**
 * A chair on two spoked rear wheels and two casters that turn to follow it, with the
 * handrims, locks and loose armrests that its author gives it.
 *
 * Along the way of the chair every wheel rolls on its radius and each caster turns
 * its wheel behind the pin. A lock whose shoe bears on its tyre holds that wheel
 * where it stands.
 */
export function createWheelchairArchetype(
  params: AutoMovieArchetypeWheelchair.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const rims: boolean = params.handrims ?? WHEELCHAIR_RIMS[params.kind];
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
        color: "plastic",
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
          color: "rubber",
          density: MATERIAL_DENSITIES.rubber,
          surface: "rubber",
        },
        fork: { color: "frame", density: MATERIAL_DENSITIES.aluminium },
      },
    })),
  );
  const wheels = declareWheelchairWheels(
    at,
    rims,
    { wheel: params.wheelSpokes ?? 24, rim: params.rimStays ?? 6 },
    params.wheelLocks === true,
  );
  const fittings: readonly IWheelchairFittings[] = [
    ...(params.wheelLocks === true ? [declareWheelLocks(at)] : []),
    ...(mounted ? [declareArmMounts()] : []),
  ];
  const model: IAutoMovieModelDeclaration<Affordance, Dimension> = {
    type: "model",
    location: params.location,
    id: params.id ?? "wheelchair",
    name: rims ? "wheelchair" : "transport wheelchair",
    draw: drawWheelchair(params, rims, seed),
    parts: paintSlots([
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
    ], { ...WHEELCHAIR_COLORS, ...params.colors }),
    repeats: wheels.repeats,
    fits: [
      ...wheels.fits,
      ...casters.fits,
      ...fittings.flatMap((fitting) => fitting.fits),
      {
        // The tubes meet in their axes and run through the edges of the seat and the back.
        parts: [
          "seat", "back",
          ...WHEELCHAIR_SIDES.flatMap(({ side }) => [
            `post-${side}-rear`, `post-${side}-front`, `frame-${side}`, `handle-${side}`, `axle-${side}`,
            `rail-${side}-upper`, `rail-${side}-lower`, `brace-${side}`, `hanger-${side}`, `footplate-${side}`,
            ...(mounted ? [] : WHEELCHAIR_ARM_STATIONS.map(({ name }) => `arm-post-${side}-${name}`)),
          ]),
        ],
        depth: {
          operator: "max",
          left: scaled(0.5, quantity<Dimension>("frameTube")),
          right: scaled(0.5, gripDiameter),
        },
      },
      ...(mounted
        ? []
        : WHEELCHAIR_SIDES.map(({ side }) => ({
            parts: [`arm-${side}`, ...WHEELCHAIR_ARM_STATIONS.map(({ name }) => `arm-post-${side}-${name}`)],
            depth: scaled(0.5, armThickness),
          }))),
    ],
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
        ({ side, sign, hinge }): Bind<IAutoMovieModelJoint<Affordance>>[] =>
          // Each footplate and its hanger swing out about the hanger's top.
          params.swingAwayFootplates === true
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
            : [],
      ),
    ]),
    sites: touching([
      sitting({
        id: "seat",
        at: { part: null, offset: { y: seatHeight, z: seatDepth } },
        materialPart: "seat",
        depth: seatDepth,
        width: seatWidth,
      }),
      ...WHEELCHAIR_SIDES.map(({ side }) => ({
        // Along the grip, which runs fore and aft.
        id: `${side}Grip` as const,
        symmetry: "round" as const,
        at: {
          part: `handle-${side}`,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: gripDiameter,
        length: quantity<Dimension>("gripLength"),
      })),
      ...WHEELCHAIR_SIDES.map(({ side }) => ({
        id: `${side}Arm` as const,
        symmetry: "round" as const,
        at: {
          part: `arm-${side}`,
          axes: "model" as const,
          offset: { y: scaled(0.5, armThickness) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: { part: `arm-${side}` },
        length: seatDepth,
      })),
      ...WHEELCHAIR_SIDES.map(({ side }) => ({
        id: `${side}Footplate` as const,
        at: { part: `footplate-${side}`, align: { y: "max" as const } },
        width: at.halfSeat,
        depth: quantity<Dimension>("plateDepth"),
      })),
      ...fittings.flatMap((fitting) => fitting.sites),
    ]),
    rig: {
      symmetries: sidesAlike([
        ...["Spin", "Grip", "Footplate", "Arm", "CasterSwivel", "CasterSpin",
          ...(rims ? ["RimGrip"] : []),
          ...(params.wheelLocks ? ["WheelLock", "WheelLockGrip"] : []),
          ...(mounted ? ["ArmRelease"] : []),
        ].map((role) => [`left${role}`, `right${role}`] as const),
        ...(params.swingAwayFootplates ? [["footplateHingeLeft", "footplateHingeRight"] as const] : []),
      ], "x", [{ of: "leftCasterSwivel" }, { of: "rightCasterSwivel" }]),
      ...(params.wheelLocks === true ? {
        couplings: WHEELCHAIR_SIDES.map(({ side }) => ({
          type: "latch" as const,
          id: `${side}WheelBrake`,
          locked: { of: `${side}Spin` },
          by: { of: `${side}WheelLock` },
          free: {
            least: 0,
            most: wheelLockRelease<Dimension>(
              quantity<Dimension>("lockThrow"),
              quantity<Dimension>("lockReach"),
            ),
          },
        })),
      } : {}),
    },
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
  return dressModel(model, params.detail, WHEELCHAIR_DRESS);
}
