import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { scaled } from "../authored-measures/scaled";
import { stroked } from "../rig-ties/stroked";
import type { HelicopterLength } from "./HelicopterLength";

/**
 * The blades of one rotor, evenly round its hub, each of which turns about its
 * own length at a quarter of its chord and so takes a greater angle to the air.
 * All follow the collective by a fixed ratio. The cyclic is a stick that changes
 * no blade: what it does within one turn is too fast to see.
 *
 * @param props.part The id of a blade less its number, from 0.
 * @param props.at The hub, its `+Y` along the rotor's axis, turned so that `+Z` runs
 *   out along the first blade and `+X` toward its leading edge.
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
  at: Node<IAutoMovieModelAnchor>;
  rotor: AutoMovieArchetypeHelicopter.Affordance;
  lever: AutoMovieArchetypeHelicopter.Affordance;
  travel: number;
  reverse?: number;
}): {
  part: Node<IAutoMovieModelElement>;
  connection: Node<IAutoMovieModelConnection>;
  repeat: Node<IAutoMovieModelRepeat>;
} {
  const { part, joint, chord, thickness, trailing, thickest } = props;
  const back = scaled<Dimension>(difference<never>(PITCH_AXIS, 1), chord);
  return {
    part: {
      id: part,
      color: props.color,
      shape: {
        type: "extrusion",
        // A round nose from the thickest place on, then flat to the thin tail.
        outer: [
          {
            center: { x: scaled<Dimension>(difference<never>(PITCH_AXIS, thickest), chord), y: 0 },
            radii: { x: scaled<Dimension>(thickest, chord), y: scaled<Dimension>(0.5, thickness) },
            from: -90,
            to: 90,
          },
          { x: back, y: scaled<never>(0.5, trailing) },
          { x: back, y: scaled<never>(-0.5, trailing) },
        ],
        depth: props.radius,
      },
    },
    connection: { parent: { part: null }, child: { part, align: { z: "min" } } },
    repeat: {
      parts: [part],
      at: props.at,
      course: { type: "circle" },
      count: props.count,
      joints: [
        {
          id: joint,
          kind: "hinge",
          at: { part, facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } } },
          travel: props.travel,
          ...(props.reverse === undefined ? {} : { reverse: props.reverse }),
          carries: [part],
          rides: props.rotor,
        },
      ],
      couplings: [stroked<Dimension>(joint, props.lever)],
    },
  };
}
type Dimension = AutoMovieArchetypeHelicopter.Dimension;

/**
 * Where a blade turns, behind its leading edge, a share of its chord: at the place where
 * the air turns it least.
 *
 * @reference [NASA Glenn Research Center, Aerodynamic Center](https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/ac.html):
 *   a force at a quarter of the chord leaves the moment nearly constant with
 *   the angle of attack on most low-speed airfoils.
 */
const PITCH_AXIS: number = 0.25;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
