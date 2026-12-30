import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { geared } from "../rig-ties/geared";
import { FIELD_GUN_CARRIAGE } from "./FIELD_GUN_CARRIAGE";
import { FIELD_GUN_DRESS } from "./FIELD_GUN_DRESS";
import { FIELD_GUN_SHARES } from "./FIELD_GUN_SHARES";
import { FIELD_GUN_TUBE } from "./FIELD_GUN_TUBE";
import type { IFieldGunSizes } from "./IFieldGunSizes";
import { declareFieldGunTube } from "./declareFieldGunTube";
import { declareFieldGunWheel } from "./declareFieldGunWheel";
import { drawFieldGun } from "./drawFieldGun";

/**
 * A field gun on its carriage, the 6-pdr where the author states nothing else:
 * the tube between two cheeks, the stock sloping from the axle to the ground and
 * running on as the trail, the elevating screw under the base-ring and two
 * wheels on the axle.
 *
 * The tube, the wheels and the axle-tree carry their own weights. The
 * carriage's wood and irons share the rest of the gun's by volume.
 */
export function declareFieldGun(
  params: AutoMovieArchetypeCannon.IKindParams<"fieldGun">,
  draw: IAutoMovieModelDraw<Dimension>,
  colors: Readonly<Record<AutoMovieArchetypeCannon.Colored, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> {
  const { location, id, build: own } = params;
  const build: AutoMovieArchetypeCannon.IFieldGunBuild = {
    ...FIELD_GUN_SHARES,
    ...own,
    tube: { ...FIELD_GUN_SHARES.tube, ...own?.tube },
    carriage: { ...FIELD_GUN_SHARES.carriage, ...own?.carriage },
    screw: { ...FIELD_GUN_SHARES.screw, ...own?.screw },
    service: { ...FIELD_GUN_SHARES.service, ...own?.service },
  };
  const { tube, carriage, screw, service } = build;
  const sizes: IFieldGunSizes = {
    length: params.length ?? FIELD_GUN_TUBE.whole,
    bore: params.bore ?? FIELD_GUN_TUBE.bore,
    trunnionHeight: params.trunnionHeight ?? FIELD_GUN_CARRIAGE.trunnionHeight,
    wheelDiameter: params.wheelDiameter ?? FIELD_GUN_CARRIAGE.wheel,
    track: params.track ?? FIELD_GUN_CARRIAGE.track,
  };
  const { wood, iron } = colors;
  const times = scaled<Dimension>;
  const less = difference<Dimension>;
  const radius = times(0.5, sizes.wheelDiameter);
  const breech = times(0.5, tube.breech);
  const trunnion = times(0.5, tube.trunnion);
  const ring = less(tube.baseRing, tube.trunnionToFace);
  const width = carriage.plates;
  const depth = times(build.stockDepth, width);
  const handspike = times(build.handspike, service.handspike);
  const contact = {
    part: null,
    offset: { z: times(-1, carriage.trailContact) },
  } as const;
  const under = { part: "tube", offset: { y: times(-1, breech), z: times(-1, ring) } } as const;
  const head = { part: "screw", align: { y: "max" }, axes: "model" } as const;
  const trail = { part: "trail", align: { y: "max", z: "min" } } as const;
  // The vent's mouth on the bore, and its line leaning up and to the rear.
  const bored = {
    part: "tube",
    offset: {
      y: times(0.5, sizes.bore),
      z: sum(less(tube.trunnionToFace, tube.boreLength), times(0.25, sizes.bore)),
    },
  } as const;
  const lean = { x: less(tube.vent, 90) } as const;
  const orifice = {
    part: { path: ["tube", "breech"] },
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
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeCannon.Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "fieldGun",
    name: "fieldGun",
    draw,
    parts: [
      {
        id: "tube",
        shape: { type: "assembly", model: declareFieldGunTube(location, build, sizes, colors.tube) },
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
            offset: { y: times(0.5, carriage.arm) },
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
          depth: less(less(carriage.trailEnd, radius), carriage.trailContact),
        },
      },
      ...sides.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: side.cheek,
          color: wood,
          shape: {
            type: "box",
            width: tube.trunnionLength,
            height: less(sizes.trunnionHeight, radius),
            depth: sum(ring, times(2, trunnion)),
          },
        }),
      ),
      {
        id: "screw",
        color: iron,
        shape: {
          type: "strut",
          radius: times(0.5, screw.bar),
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
        mass: carriage.axleMass,
        shape: {
          type: "strut",
          radius: times(0.5, carriage.arm),
          from: {
            part: null,
            offset: { x: times(-0.5, carriage.axle), y: radius },
          },
          to: {
            part: null,
            offset: { x: times(0.5, carriage.axle), y: radius },
          },
        },
      },
      ...sides.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: side.wheel,
          shape: {
            type: "assembly",
            model: declareFieldGunWheel(location, side.side, build, sizes, wood, params.detail),
          },
        }),
      ),
    ],
    fits: [
      { parts: ["stock", "trail"], depth },
      {
        parts: ["axle", "cheek-left", "cheek-right", "stock"],
        depth: times(0.5, carriage.arm),
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: {
            y: sizes.trunnionHeight,
            z: times(-1, carriage.trunnionBehind),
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
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: {
            part: "tube",
            offset: { x: times(side.side, times(0.5, width)), z: trunnion },
          },
          child: {
            part: side.cheek,
            align: { x: side.inner, y: "max", z: "max" },
          },
        }),
      ),
      ...sides.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        > => ({
          parent: {
            part: "axle",
            axes: "model",
            offset: { x: times(side.side, times(0.5, sizes.track)) },
            // The wheel's axle runs along its X axis, the strut's along its Y.
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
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
        travel: { dimension: "recoil" },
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
        travel: carriage.elevation,
        reverse: carriage.depression,
        carries: ["tube"],
        rides: "recoil",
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
      },
      {
        id: "screw",
        kind: "hinge",
        at: { ...head, facing: { out: { x: 0, y: 1, z: 0 } } },
        carries: [],
        rides: "screwRise",
      },
      ...sides.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelJoint<AutoMovieArchetypeCannon.Affordance>,
          Dimension
        > => ({
          id: side.spin,
          // The axle has no stop. Running back into battery reverses the spin.
          kind: "hinge",
          endless: true,
          at: {
            part: side.wheel,
            facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          rollingRadius: radius,
          strength: FREE_AXLE,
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
          offset: { z: times(-1, service.lanyard) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        aperture: service.toggle.diameter,
        length: service.toggle.length,
        travel: service.wire,
        carries: [],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "mouth",
        at: {
          part: "tube",
          offset: { z: tube.trunnionToFace },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        depth: tube.boreLength,
      },
      {
        // It enters the bore a quarter of its diameter ahead of the bore's bottom and leans to the rear.
        id: "vent",
        // The orifice: where the vent's line leaves the breech.
        at: orifice,
        // The breech wall along the vent, from the bore to the outside.
        depth: { between: [bored, orifice] },
      },
      {
        id: "primer",
        at: { ...bored, turn: lean, reach: { y: service.tube } },
      },
      { id: "trail", at: trail, width },
      {
        id: "handspike",
        symmetry: "none",
        at: {
          ...trail,
          offset: { z: times(-0.5, handspike) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        aperture: depth,
        length: handspike,
      },
      {
        id: "limber",
        at: {
          part: "trail",
          align: { y: "min", z: "min" },
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
      },
      {
        id: "axle",
        at: {
          part: "axle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
      ...sides.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeCannon.Affordance>,
          Dimension
        > => ({
          id: side.rim,
          symmetry: "none",
          at: {
            part: side.wheel,
            offset: { y: radius },
            facing: {
              out: { x: side.side, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          aperture: carriage.tyre,
          length: carriage.tyre,
        }),
      ),
    ]),
    rig: {
      couplings: [
        geared<Dimension>("screwRise", "screw", { operator: "/", left: screw.pitch, right: 360 }),
        // The base-ring rests on the screw's head.
        {
          type: "linkage",
          id: "elevationRest",
          leader: { of: "screwRise" },
          follower: { of: "elevation" },
          point: under,
          against: head,
          along: { x: 0, y: 1, z: 0 },
        },
      ],
    },
    physics: {
      // The tube and the wheels are models with their own.
      mass: difference(
        { dimension: "mass" },
        sum<Dimension>(tube.mass, times(2, carriage.wheelMass)),
      ),
      material: "composite",
      acoustic: "metal",
    },
  };
  return dressModel(model, params.detail, FIELD_GUN_DRESS, () =>
    drawFieldGun(build, sizes),
  );
}

type Dimension = AutoMovieArchetypeCannon.Dimension;
