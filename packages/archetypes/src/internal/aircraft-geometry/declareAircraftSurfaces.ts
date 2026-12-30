import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { stroked } from "../rig-ties/stroked";
import type { AircraftLength } from "./AircraftLength";
import type { IAircraftPieces } from "./IAircraftPieces";
import { declareAircraftSurface } from "./declareAircraftSurface";

type Dimension = AutoMovieArchetypeAircraft.Dimension;

const SIDES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/**
 * The wing with its flaps and ailerons, the tailplane with its elevator, and the
 * fin with its rudder, each turned by the control in the cabin that turns it.
 */
export function declareAircraftSurfaces(props: {
  build: AutoMovieArchetypeAircraft.IBuild;
  color: string;

  roof: AircraftLength;
  trail: AircraftLength;
  tail: AircraftLength;
  tailTop: AircraftLength;
  fin: AircraftLength;
}): IAircraftPieces {
  const { build, color, roof, trail, tail, tailTop, fin } = props;
  const { edge } = build;
  const thin = scaled<never>(0.5, edge);
  const { gap, flap, aileron, elevator, rudder } = build.surfaces;
  const length = quantity<Dimension>("length");
  const chord = quantity<Dimension>("chord");
  const share = (part: Dimension, whole: AircraftLength): AircraftLength => ({
    operator: "*",
    left: quantity<Dimension>(part),
    right: whole,
  });

  const half = scaled<Dimension>(0.5, quantity<Dimension>("span"));
  const thickness = share("wingThicknessRatio", chord);
  const notch = (
    ids: readonly [string, string],
    place: { from: number; to: number; chord: number },
    whole: { half: AircraftLength; chord: AircraftLength },
  ) => ({
    ids,
    from: scaled<Dimension>(place.from, whole.half),
    to: scaled<Dimension>(place.to, whole.half),
    chord: scaled<Dimension>(place.chord, whole.chord),
  });
  const flaps = notch(["left-flap", "right-flap"], flap, { half, chord });
  const ailerons = notch(["left-aileron", "right-aileron"], aileron, {
    half,
    chord,
  });
  const wing = declareAircraftSurface({
    id: "wing",
    color,
    half,
    chord,
    thickness,
    middle: sum<Dimension>(roof, scaled(0.5, thickness)),
    trail,
    gap,
    edge,
    notches: [flaps, ailerons],
  });

  const tailHalf = scaled<Dimension>(0.5, share("tailplaneSpanRatio", length));
  const tailChord = share("tailplaneChordRatio", length);
  const tailThickness = share("tailplaneThicknessRatio", tailChord);
  const elevators = notch(["left-elevator", "right-elevator"], elevator, {
    half: tailHalf,
    chord: tailChord,
  });
  const tailplane = declareAircraftSurface({
    id: "tailplane",
    color,
    half: tailHalf,
    chord: tailChord,
    thickness: tailThickness,
    middle: tailTop,
    trail: tail,
    gap,
    edge,
    notches: [elevators],
  });

  const finTip = share("finTipRatio", length);
  const rudderChord = scaled<Dimension>(rudder.chord, finTip);
  const finThickness = quantity<Dimension>("finThickness");
  const finNose = scaled<Dimension>(0.5, finThickness);
  const post = sum<Dimension>(rudderChord, gap);
  // The rudder stands on the tailplane's top with the same gap.
  const foot = sum<Dimension>(scaled(0.5, tailThickness), gap);
  const rudderHinge = {
    part: null,
    offset: {
      y: sum<Dimension>(tailTop, foot),
      z: sum<Dimension>(tail, difference<Dimension>(rudderChord, finNose)),
    },
  };
  return {
    parts: [
      ...wing.parts,
      ...tailplane.parts,
      {
        // Its leading edge sweeps back to its tip at the overall height.
        id: "fin",
        shape: {
          type: "convex",
          points: [0.5, -0.5].flatMap((side) => {
            const x = scaled<Dimension>(side, finThickness);
            return [
              { x, y: 0, z: post },
              { x, y: 0, z: share("finRootRatio", length) },
              { x, y: fin, z: finTip },
              { x, y: fin, z: post },
            ];
          }),
        },
        color,
      },
      {
        id: "rudder",
        color,
        shape: {
          type: "extrusion",
          outer: [
            {
              center: { x: 0, y: 0 },
              radii: { x: finNose, y: finNose },
              from: 180,
              to: 360,
            },
            { x: thin, y: difference<Dimension>(rudderChord, finNose) },
            { x: scaled<never>(-1, thin), y: difference<Dimension>(rudderChord, finNose) },
          ],
          depth: difference<Dimension>(fin, foot),
        },
      },
    ],
    fits: [
      { parts: ["fin", "tailplane"], depth: scaled(0.5, tailThickness) },
    ],
    connections: [
      ...wing.connections,
      ...tailplane.connections,
      {
        parent: { part: null, offset: { y: tailTop, z: tail } },
        child: { part: "fin" },
      },
      {
        parent: { ...rudderHinge, turn: { x: -90 } },
        child: { part: "rudder", align: { z: "min" } },
      },
    ],
    joints: [
      ...SIDES.map(({ side }) => ({
        id: `${side}Flap` as const,
        kind: "hinge" as const,
        at: {
          part: null,
          offset: wing.hinge(flaps),
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: flap.turn,
        carries: [`${side}-flap`],
        rides: null,
      })),
      ...SIDES.map(({ side, sign }) => ({
        id: `${side}Aileron` as const,
        kind: "hinge" as const,
        at: {
          part: null,
          offset: wing.hinge(ailerons),
          facing: {
            out: { x: sign, y: 0, z: 0 },
            along: { x: 0, y: 0, z: -1 },
          },
        },
        travel: aileron.turn,
        reverse: aileron.turn,
        carries: [`${side}-aileron`],
        rides: null,
      })),
      {
        id: "elevator",
        kind: "hinge",
        at: {
          part: null,
          offset: tailplane.hinge(elevators),
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: elevator.up,
        reverse: elevator.down,
        carries: ["left-elevator", "right-elevator"],
        rides: null,
      },
      {
        id: "rudder",
        kind: "hinge",
        at: {
          ...rudderHinge,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: rudder.turn,
        reverse: rudder.turn,
        carries: ["rudder"],
        rides: null,
      },
    ],
    couplings: [
      ...SIDES.flatMap(({ side }) => [
        stroked<Dimension>(`${side}Flap`, "flapLever"),
        stroked<Dimension>(`${side}Aileron`, "leftYoke"),
      ]),
      stroked<Dimension>("elevator", "leftColumn"),
      stroked<Dimension>("rudder", "leftPedal"),
    ],
    sites: [],
  };
}
