import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";
import { MEASURE } from "../authored-measures/MEASURE";
import { FIELD_GUN_CARRIAGE } from "../firearm-geometry/FIELD_GUN_CARRIAGE";
import { FIELD_GUN_DRESS } from "../firearm-geometry/FIELD_GUN_DRESS";
import { FIELD_GUN_FORMS } from "../firearm-geometry/FIELD_GUN_FORMS";
import { FIELD_GUN_SHARES } from "../firearm-geometry/FIELD_GUN_SHARES";
import { FIELD_GUN_TUBE } from "../firearm-geometry/FIELD_GUN_TUBE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { geared } from "../rig-ties/geared";
import { CANNON_COLORS } from "../stage-mechanisms/CANNON_COLORS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { spokeCount } from "../part-templates/mechanism/spokeCount";
import { declareCarriageWheel } from "./declareCarriageWheel";
import { fieldGunTube } from "./fieldGunTube";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, root, sine, cosine, arctangent } = MEASURE;

/** Radii of the trail handspike, an estimate, and of the lanyard's cord, 0.2 in across. */
const HANDSPIKE: number = 0.025;
const CORD: number = 0.00254;

/** How far the wheels' iron tires roll short of their edges, metres. */
const SHOULDER: number = 0.005;

/**
 * A field gun on the ground at the origin under its axle, its muzzle toward `+Z`.
 *
 * All of it but the lanyard rides `recoil`. The screw's head sinks by its turns, and the base
 * ring rests on it.
 *
 * @param recoil How far the reference gun runs back, metres.
 */
export function fieldGunPart(
  params: AutoMovieArchetypeCannon.IFieldGunPartParams,
  recoil: number,
): IAutoMoviePartAssembly {
  const own = params.build;
  const build: AutoMovieArchetypeCannon.IFieldGunBuild = {
    ...FIELD_GUN_SHARES,
    ...own,
    tube: { ...FIELD_GUN_SHARES.tube, ...own?.tube },
    carriage: { ...FIELD_GUN_SHARES.carriage, ...own?.carriage },
    screw: { ...FIELD_GUN_SHARES.screw, ...own?.screw },
    service: { ...FIELD_GUN_SHARES.service, ...own?.service },
  };
  const { tube, carriage, screw, service } = build;
  const { size, kg } = ownSizes(
    {
      length: FIELD_GUN_TUBE.whole,
      bore: FIELD_GUN_TUBE.bore,
      trunnionHeight: FIELD_GUN_CARRIAGE.trunnionHeight,
      wheelDiameter: FIELD_GUN_CARRIAGE.wheel,
      track: FIELD_GUN_CARRIAGE.track,
      mass: FIELD_GUN_TUBE.mass + FIELD_GUN_CARRIAGE.mass + 2 * FIELD_GUN_CARRIAGE.wheelMass,
    },
    params,
    [own, params.leftWheel, params.rightWheel],
  );
  const { wood, iron, tube: bronze } = { ...CANNON_COLORS.fieldGun, ...params.colors };
  const beam = { matter: "wood", color: wood, on: "recoil" } as const;
  const bar = { matter: "iron", color: iron } as const;
  const tubeKg = measured(own?.tube?.mass, tube.mass, [params.length, params.bore, own?.tube]);
  const axleKg = measured(own?.carriage?.axleMass, carriage.axleMass, [own?.carriage]);

  const radius: Measure = times(0.5, size.wheelDiameter);
  const breech: number = 0.5 * tube.breech;
  const pin: number = 0.5 * tube.trunnion;
  const ring: number = tube.baseRing - tube.trunnionToFace;
  const width: number = carriage.plates;
  const depth: number = build.stockDepth * width;
  const arm: number = 0.5 * carriage.arm;
  const trunnions: IObjectPart.Point = [0, size.trunnionHeight, -carriage.trunnionBehind];

  // The stock slopes from the ground to the axle's top, and stands square on that line.
  const contact: number = -carriage.trailContact;
  const rise: Measure = plus(radius, arm);
  const long: Measure = root(plus(contact * contact, times(rise, rise)));
  const slope: Measure = over(rise, -contact);
  const above = (way: Measure): Measure => times(0.5, times(depth, over(way, long)));

  const trailLength: Measure = less(carriage.trailEnd - carriage.trailContact, radius);
  const trailEnd: Measure = less(radius, carriage.trailEnd);
  const trailMiddle: Measure = less(contact, times(0.5, trailLength));

  const cheekHeight: Measure = less(size.trunnionHeight, radius);
  const cheekLength: number = ring + 2 * pin;

  // The screw stands on the stock straight under the base ring.
  const screwZ: number = -carriage.trunnionBehind - ring;
  const head: Measure = less(size.trunnionHeight, breech);
  const seat: Measure = plus(
    times(slope, screwZ - contact),
    times(depth, over(long, -contact)),
  );
  const screwLength: Measure = less(head, seat);
  /** How far the base ring's lower side sinks while the muzzle rises by an angle. */
  const sink = (degrees: number): Measure =>
    plus(times(ring, sine(degrees)), times(breech, less(cosine(degrees), 1)));
  const elevations = [-carriage.depression, carriage.elevation] as const;
  const turns = (degrees: number): Measure => times(360 / screw.pitch, sink(degrees));

  const handspike: number = build.handspike * service.handspike;
  /** The primer in the vent's mouth, from which the lanyard runs straight back. */
  const primer = {
    y: plus(size.trunnionHeight, breech),
    z: plus(
      -carriage.trunnionBehind + tube.trunnionToFace - tube.boreLength,
      less(
        times(0.25, size.bore),
        times(less(breech, times(0.5, size.bore)), over(cosine(tube.vent), sine(tube.vent))),
      ),
    ),
  };
  const toggle: Measure = less(primer.z, service.lanyard);

  const wheel = (): IAutoMoviePartAssembly =>
    declareCarriageWheel(
      {
        radius,
        bore: arm,
        width: carriage.tyre,
        nave: build.nave * arm,
        naveLength: build.naveLength * carriage.tyre,
        spoke: build.spoke * carriage.tyre,
        spokes: carriage.spokes,
        color: wood,
      },
      measured(own?.carriage?.wheelMass, carriage.wheelMass, [
        params.wheelDiameter,
        own?.carriage,
        own?.nave,
        own?.naveLength,
        own?.spoke,
      ]),
    );
  const wheels = [
    { name: "left", side: 1, part: params.leftWheel },
    { name: "right", side: -1, part: params.rightWheel },
  ] as const;
  const axle = (side: number): IObjectPart.IPlaced => ({
    at: [times(0.5 * side, size.track), radius, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  return declareObjectPart({
    counts: wheels.some(({ part }) => part === undefined) ? { spokes: spokeCount(carriage.spokes) } : {},
    ...(kg !== undefined ? { kg } : {}),
    pieces: dressPieces(
      {
        stock: {
          ...boxPiece([width, depth, long], {
            ...beam,
            at: [
              0,
              plus(times(0.5, rise), above(-contact)),
              less(0.5 * contact, above(rise)),
            ],
            turn: tilted("x", times(-1, arctangent(slope))),
          }),
          drawing: FIELD_GUN_FORMS.stock,
        },
        trail: boxPiece([width, depth, trailLength], {
          ...beam,
          at: [0, 0.5 * depth, trailMiddle],
        }),
        ...Object.fromEntries(
          wheels.map(({ name, side }): [string, IObjectPart.IPiece] => [
            `cheek-${name}`,
            boxPiece([tube.trunnionLength, cheekHeight, cheekLength], {
              ...beam,
              at: [
                0.5 * side * (width + tube.trunnionLength),
                plus(radius, times(0.5, cheekHeight)),
                pin - carriage.trunnionBehind - 0.5 * cheekLength,
              ],
            }),
          ]),
        ),
        axle: rodPiece(arm, carriage.axle, {
          ...bar,
          ...(axleKg !== undefined ? { kg: axleKg } : {}),
          on: "recoil",
          at: [0, radius, 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
        screw: rodPiece(0.5 * screw.bar, screwLength, {
          ...bar,
          on: "screwRise",
          at: [0, less(head, times(0.5, screwLength)), screwZ],
        }),
        ...(params.served === false
          ? {}
          : {
              handspike: rodPiece(HANDSPIKE, handspike, {
                ...beam,
                drawn: true,
                at: [0, depth, less(trailEnd, 0.5 * handspike)],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
              }),
              cord: rodPiece(CORD, service.lanyard, {
                matter: "fabric",
                drawn: true,
                on: "lanyard",
                at: [0, primer.y, less(primer.z, 0.5 * service.lanyard)],
                turn: OBJECT_TURNS.Y_TO_POS_Z,
              }),
              toggle: rodPiece(0.5 * service.toggle.diameter, service.toggle.length, {
                matter: "wood",
                drawn: true,
                on: "lanyard",
                at: [0, primer.y, toggle],
                turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
              }),
            }),
      },
      FIELD_GUN_DRESS,
    ),
    moves: {
      recoil: {
        type: "slide",
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, params.recoil ?? recoil],
      },
      elevation: {
        type: "hinge",
        on: "recoil",
        at: trunnions,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: elevations,
        drive: "follower",
      },
      screwRise: {
        type: "slide",
        on: "recoil",
        at: [0, head, screwZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [sink(elevations[0]), sink(elevations[1])],
        drive: "follower",
      },
      screw: {
        type: "hinge",
        on: "screwRise",
        at: [0, head, screwZ],
        range: [turns(elevations[0]), turns(elevations[1])],
      },
      ...Object.fromEntries(
        wheels.map(({ name, side }): [string, IObjectPart.IMove] => [
          `${name}Spin`,
          { type: "hinge", on: "recoil", ...axle(side), range: "endless" },
        ]),
      ),
      ...(params.served === false
        ? {}
        : {
            lanyard: {
              type: "slide",
              at: [0, primer.y, toggle],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              range: [0, service.wire],
            } as const,
          }),
    },
    components: {
      tube: {
        part: fieldGunTube(
          tube,
          { length: size.length, bore: size.bore, cascabel: build.cascabel },
          bronze,
          tubeKg,
          measured(own?.tube?.preponderance, tube.preponderance, [own?.tube]),
        ),
        at: trunnions,
        on: "elevation",
        sites: { mouth: "mouth", vent: "vent", primer: "primer" },
      },
      ...Object.fromEntries(
        wheels.map(({ name, side, part }): [string, IObjectPart.IComponent] => [
          `${name}WheelBody`,
          {
            part: part ?? wheel(),
            ...axle(side),
            on: `${name}Spin`,
            sites: { [`${name}Wheel`]: "rim" },
          },
        ]),
      ),
    },
    sites: {
      trail: {
        matter: "wood",
        on: "recoil",
        at: [0, depth, trailMiddle],
        surface: { type: "rectangle", width, depth: trailLength },
      },
      limber: {
        matter: "wood",
        on: "recoil",
        at: [0, 0, trailMiddle],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
      },
      axle: bodyGrip([0, radius, 0], "x+z", width, arm, { matter: "iron", on: "recoil" }),
      screw: bodyGrip(
        [0, less(head, screw.bar), screwZ],
        "y-z",
        2 * screw.bar,
        0.5 * screw.bar,
        { matter: "iron", on: "screw" },
      ),
      ...Object.fromEntries(
        wheels.map(({ name, side }): [string, IObjectPart.ISite] => [
          `${name}Spin`,
          {
            matter: "iron",
            on: `${name}Spin`,
            at: [0.5 * side * carriage.axle, radius, 0],
            turn: side > 0 ? OBJECT_TURNS.Y_TO_POS_X : OBJECT_TURNS.Y_TO_NEG_X,
            surface: { type: "round", radius: arm },
          },
        ]),
      ),
      ...(params.served === false
        ? {}
        : {
            handspike: bodyGrip(
              [0, depth, less(trailEnd, 0.5 * handspike)],
              "z+y",
              handspike,
              HANDSPIKE,
              { matter: "wood", on: "recoil" },
            ),
            lanyard: bodyGrip(
              [0, primer.y, toggle],
              "x-z",
              service.toggle.length,
              0.5 * service.toggle.diameter,
              { matter: "wood", on: "lanyard" },
            ),
          }),
    },
    bands: Object.fromEntries(
      wheels.map(({ name }): [string, IObjectPart.IBand] => [
        `${name}Road`,
        {
          on: `${name}Spin`,
          radius,
          interval: [SHOULDER - 0.5 * carriage.tyre, 0.5 * carriage.tyre - SHOULDER],
          matter: "iron",
        },
      ]),
    ),
    rig: {
      couplings: [
        geared("screwRise", "screw", screw.pitch / 360),
        {
          // The base ring rests on the screw's head.
          type: "linkage",
          id: "elevationRest",
          leader: { of: "screwRise" },
          follower: { of: "elevation" },
          point: {
            part: "elevationFrame",
            contact: "component:tube",
            offset: { y: -breech, z: -ring },
          },
          against: { part: "screwRiseFrame", contact: "joint:screw" },
          along: { x: 0, y: 1, z: 0 },
        },
      ],
    },
  });
}

/** A mass that its author states, or the one read of a thing while nothing changes the thing. */
function measured(
  stated: number | undefined,
  read: number,
  changes: readonly unknown[],
): number | undefined {
  return stated ?? (changes.every((change) => change === undefined) ? read : undefined);
}
