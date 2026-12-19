import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { combine } from "../model-laws/combine";
import { FIELD_GUN_CARRIAGE } from "./FIELD_GUN_CARRIAGE";
import { FIELD_GUN_ESTIMATES } from "./FIELD_GUN_ESTIMATES";
import { FIELD_GUN_SCREW } from "./FIELD_GUN_SCREW";
import { FIELD_GUN_SERVICE } from "./FIELD_GUN_SERVICE";
import { FIELD_GUN_TUBE } from "./FIELD_GUN_TUBE";
import { FIELD_GUN_VENT } from "./FIELD_GUN_VENT";
import { declareFieldGunTube } from "./declareFieldGunTube";
import { declareFieldGunWheel } from "./declareFieldGunWheel";

/**
 * The 6-pdr field gun on its carriage: the tube between two cheeks, the stock
 * sloping from the axle to the ground and running on as the trail, the
 * elevating screw under the base-ring and two wheels on the axle.
 *
 * The tube, the wheels and the axle-tree carry their read weights. The
 * carriage's wood and irons share the rest by volume.
 */
export function declareFieldGun(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCannon.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCannon.Affordance,
  AutoMovieArchetypeCannon.Dimension
> {
  const { recoil } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCannon.Dimension, number>
  >;
  const wood: string = "#6b5a3e";
  const iron: string = "#3f4246";
  const radius: number = combine([0.5, FIELD_GUN_CARRIAGE.wheel]);
  const breech: number = combine([0.5, FIELD_GUN_TUBE.breech]);
  const trunnion: number = combine([0.5, FIELD_GUN_TUBE.trunnion]);
  const ring: number = combine(
    [1, FIELD_GUN_TUBE.baseRing],
    [-1, FIELD_GUN_TUBE.trunnionToFace],
  );
  const width: number = FIELD_GUN_CARRIAGE.plates;
  const depth: number = combine([FIELD_GUN_ESTIMATES.stockDepth, width]);
  const handspike: number = combine([
    FIELD_GUN_ESTIMATES.handspike,
    FIELD_GUN_SERVICE.handspike,
  ]);
  /** Half of `measure` out to one side. */
  const sided = (side: number, measure: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { side: 1, measure: 1 } }] },
      { side, measure },
    );
  const contact = {
    part: null,
    offset: { z: -FIELD_GUN_CARRIAGE.trailContact },
  } as const;
  const under = { part: "tube", offset: { y: -breech, z: -ring } } as const;
  const head = { part: "screw", align: { y: "max" }, axes: "model" } as const;
  const trail = { part: "trail", align: { y: "max", z: "min" } } as const;
  // The vent's mouth on the bore, and its line leaning up and to the rear.
  const bored = {
    part: "tube",
    offset: {
      y: combine([0.5, FIELD_GUN_TUBE.bore]),
      z: combine(
        [1, FIELD_GUN_TUBE.trunnionToFace],
        [-1, FIELD_GUN_TUBE.boreLength],
        [0.25, FIELD_GUN_TUBE.bore],
      ),
    },
  } as const;
  const lean = { x: combine([1, FIELD_GUN_VENT], [-1, 90]) } as const;
  const orifice = {
    part: "tube/breech",
    axes: "model",
    cast: {
      from: bored,
      toward: { to: { ...bored, turn: lean, reach: { y: 1 } } },
      stop: "exit",
    },
    turn: lean,
  } as const;
  const sides = [
    {
      cheek: "cheek-left",
      wheel: "wheel-left",
      spin: "leftSpin",
      rim: "leftWheel",
      side: 1,
      inner: "min",
    },
    {
      cheek: "cheek-right",
      wheel: "wheel-right",
      spin: "rightSpin",
      rim: "rightWheel",
      side: -1,
      inner: "max",
    },
  ] as const;
  return {
    id,
    name: "fieldGun",
    dimensions,
    parts: [
      {
        id: "tube",
        shape: { type: "assembly", model: declareFieldGunTube(dimensions) },
      },
      {
        id: "stock",
        color: wood,
        shape: {
          type: "plate",
          width,
          thickness: depth,
          lies: "above",
          from: contact,
          to: {
            part: "axle",
            axes: "model",
            offset: { y: combine([0.5, FIELD_GUN_CARRIAGE.arm]) },
          },
        },
      },
      {
        id: "trail",
        color: wood,
        shape: {
          type: "box",
          width,
          height: depth,
          depth: combine(
            [1, FIELD_GUN_CARRIAGE.trailEnd],
            [-1, radius],
            [-1, FIELD_GUN_CARRIAGE.trailContact],
          ),
        },
      },
      ...sides.map(
        (side): IAutoMovieModelElement => ({
          id: side.cheek,
          color: wood,
          shape: {
            type: "box",
            width: FIELD_GUN_TUBE.trunnionLength,
            height: combine(
              [1, FIELD_GUN_CARRIAGE.trunnionHeight],
              [-1, radius],
            ),
            depth: combine([1, ring], [2, trunnion]),
          },
        }),
      ),
      {
        id: "screw",
        color: iron,
        shape: {
          type: "strut",
          radius: combine([0.5, FIELD_GUN_SCREW.bar]),
          // It stands on the stock, straight under the base-ring.
          from: {
            part: "stock",
            cast: { from: under, toward: { x: 0, y: -1, z: 0 } },
          },
          to: under,
        },
      },
      {
        id: "axle",
        color: iron,
        mass: FIELD_GUN_CARRIAGE.axleMass,
        shape: {
          type: "strut",
          radius: combine([0.5, FIELD_GUN_CARRIAGE.arm]),
          from: {
            part: null,
            offset: { x: sided(-1, FIELD_GUN_CARRIAGE.axle), y: radius },
          },
          to: {
            part: null,
            offset: { x: sided(1, FIELD_GUN_CARRIAGE.axle), y: radius },
          },
        },
      },
      ...sides.map(
        (side): IAutoMovieModelElement => ({
          id: side.wheel,
          shape: {
            type: "assembly",
            model: declareFieldGunWheel(dimensions, side.side),
          },
        }),
      ),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            y: FIELD_GUN_CARRIAGE.trunnionHeight,
            z: -FIELD_GUN_CARRIAGE.trunnionBehind,
          },
        },
        child: { part: "tube" },
      },
      {
        parent: contact,
        child: { part: "trail", align: { y: "min", z: "max" } },
      },
      // Each cheek rises from the axle's height to the trunnion it bears.
      ...sides.map(
        (side): IAutoMovieModelConnection => ({
          parent: {
            part: "tube",
            offset: { x: sided(side.side, width), z: trunnion },
          },
          child: {
            part: side.cheek,
            align: { x: side.inner, y: "max", z: "max" },
          },
        }),
      ),
      ...sides.map(
        (side): IAutoMovieModelConnection => ({
          parent: {
            part: "axle",
            axes: "model",
            offset: { x: sided(side.side, FIELD_GUN_CARRIAGE.track) },
          },
          child: { part: side.wheel },
        }),
      ),
    ],
    joints: [
      {
        id: "recoil",
        kind: "slider",
        at: {
          part: "axle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: recoil,
        carries: ["stock", "trail", "cheek-left", "cheek-right", "axle"],
        rides: null,
      },
      {
        id: "elevation",
        kind: "hinge",
        at: {
          part: "tube",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: FIELD_GUN_CARRIAGE.elevation,
        reverse: FIELD_GUN_CARRIAGE.depression,
        carries: ["tube"],
        rides: "recoil",
        // The base-ring rests on the screw's head.
        follows: {
          type: "level",
          id: "screwRise",
          point: under,
          against: head,
          step: 1,
          reversible: true,
        },
      },
      {
        id: "screwRise",
        kind: "slider",
        at: {
          ...head,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
        },
        carries: ["screw"],
        rides: "recoil",
        follows: {
          type: "ratio",
          id: "screw",
          ratio: combine([1 / 360, FIELD_GUN_SCREW.pitch]),
          reversible: true,
        },
      },
      {
        id: "screw",
        kind: "knob",
        at: { ...head, facing: { out: { x: 0, y: 1, z: 0 } } },
        carries: [],
        rides: "screwRise",
      },
      ...sides.map(
        (
          side,
        ): IAutoMovieModelJoint<AutoMovieArchetypeCannon.Affordance> => ({
          id: side.spin,
          kind: "knob",
          at: {
            part: side.wheel,
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          travel: 360,
          carries: [side.wheel],
          rides: "recoil",
        }),
      ),
      {
        // It hangs slack from the primer, so it stays where it lies when the gun recoils.
        id: "lanyard",
        kind: "slider",
        at: {
          part: "tube",
          contact: "primer",
          axes: "model",
          offset: { z: -FIELD_GUN_SERVICE.lanyard },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: FIELD_GUN_SERVICE.toggle.diameter,
        length: FIELD_GUN_SERVICE.toggle.length,
        travel: FIELD_GUN_SERVICE.wire,
        carries: [],
        rides: null,
      },
    ],
    sites: [
      {
        id: "muzzle",
        kind: "socket",
        direction: "along",
        at: {
          part: "tube",
          offset: { z: FIELD_GUN_TUBE.trunnionToFace },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        depth: FIELD_GUN_TUBE.boreLength,
      },
      {
        // It enters the bore a quarter of its diameter ahead of the bore's bottom and leans to the rear.
        id: "vent",
        kind: "socket",
        direction: "along",
        // The orifice: where the vent's line leaves the breech.
        at: orifice,
        // The breech wall along the vent, from the bore to the outside.
        depth: { between: [bored, orifice] },
      },
      {
        id: "primer",
        kind: "socket",
        direction: "along",
        at: { ...bored, turn: lean, reach: { y: FIELD_GUN_SERVICE.tube } },
      },
      { id: "trail", kind: "surface", at: trail, width },
      {
        id: "handspike",
        kind: "handle",
        symmetry: "none",
        at: {
          ...trail,
          offset: { z: combine([-0.5, handspike]) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: depth,
        length: handspike,
      },
      {
        id: "limber",
        kind: "socket",
        at: {
          part: "trail",
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "axle",
        kind: "socket",
        at: {
          part: "axle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
      ...sides.map(
        (side): IAutoMovieModelSite<AutoMovieArchetypeCannon.Affordance> => ({
          id: side.rim,
          kind: "handle",
          symmetry: "none",
          at: {
            part: side.wheel,
            offset: { y: radius },
            facing: {
              out: { x: side.side, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          grip: "power",
          aperture: FIELD_GUN_CARRIAGE.tyre,
          length: FIELD_GUN_CARRIAGE.tyre,
        }),
      ),
    ],
    physics: {
      mass: FIELD_GUN_CARRIAGE.mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}
