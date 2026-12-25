import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { scaled } from "../authored-measures/scaled";
import { stroked } from "../rig-ties/stroked";
import type { HelicopterLength } from "./HelicopterLength";
import type { IHelicopterPieces } from "./IHelicopterPieces";

/**
 * The blades of one rotor, evenly round its hub, each of which turns about its
 * own length at a quarter of its chord and so takes a greater angle to the air.
 * All follow the collective by a fixed ratio. The cyclic is a stick that changes
 * no blade: what it does within one turn is too fast to see.
 *
 * @param props.part The id of a blade less its number, from 0.
 * @param props.at The hub, turned for the blade at this angle so that `+Z` runs
 *   out along it and `+X` toward its leading edge.
 */
export function declareHelicopterBlades(props: {
  part: string;
  joint: "mainBlade" | "tailBlade";
  count: number;
  radius: HelicopterLength;
  chord: HelicopterLength;
  thickness: HelicopterLength;
  trailing: number;
  thickest: number;
  color: string;
  at: (angle: number) => Anchor;
  rotor: AutoMovieArchetypeHelicopter.Affordance;
  lever: AutoMovieArchetypeHelicopter.Affordance;
  travel: number;
  reverse?: number;
}): IHelicopterPieces {
  const { chord, thickness, trailing, thickest } = props;
  const numbers: number[] = Array.from({ length: props.count }, (_, k) => k);
  const back = scaled<Dimension>(PITCH_AXIS - 1, chord);
  return {
    parts: numbers.map((k) => ({
      id: `${props.part}-${k}`,
      color: props.color,
      shape: {
        type: "extrusion",
        // A round nose from the thickest place on, then flat to the thin tail.
        outer: [
          {
            center: { x: scaled<Dimension>(PITCH_AXIS - thickest, chord), y: 0 },
            radii: { x: scaled<Dimension>(thickest, chord), y: scaled<Dimension>(0.5, thickness) },
            from: -90,
            to: 90,
          },
          { x: back, y: 0.5 * trailing },
          { x: back, y: -0.5 * trailing },
        ],
        depth: props.radius,
      },
    })),
    connections: numbers.map((k) => ({
      parent: props.at((360 * k) / props.count),
      child: { part: `${props.part}-${k}`, align: { z: "min" } },
    })),
    joints: numbers.map((k) => ({
      id: `${props.joint}${k}` as const,
      kind: "hinge",
      at: {
        part: `${props.part}-${k}`,
        facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel: props.travel,
      ...(props.reverse === undefined ? {} : { reverse: props.reverse }),
      carries: [`${props.part}-${k}`],
      rides: props.rotor,
    })),
    couplings: numbers.map((k) => stroked<Dimension>(`${props.joint}${k}`, props.lever)),
    sites: [],
  };
}
type Dimension = AutoMovieArchetypeHelicopter.Dimension;

/**
 * Where a blade turns, behind its leading edge, a share of its chord: at the place where
 * the air turns it least.
 *
 * @reference NASA Glenn Research Center, "Aerodynamic Center":
 *   https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/ac.html, a force
 *   at a quarter of the chord leaves the moment nearly constant with the angle of attack
 *   on most low speed airfoils.
 */
const PITCH_AXIS: number = 0.25;

type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
