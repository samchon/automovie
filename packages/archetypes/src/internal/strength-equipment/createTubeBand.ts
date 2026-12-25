import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLine,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeResistanceBand } from "../../models/gym/AutoMovieArchetypeResistanceBand";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RESISTANCE_BAND_UNITS } from "./RESISTANCE_BAND_UNITS";
import { declareSwivel } from "./declareSwivel";
import { STRENGTH_COLORS } from "./STRENGTH_COLORS";

/**
 * An elastic tube held at its middle, with a handle on a strap at either end.
 *
 * Each half turns about the middle and draws out from it on its own.
 */
export function createTubeBand(
  params: AutoMovieArchetypeResistanceBand.ITubeParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const colors = { ...STRENGTH_COLORS.resistanceBand, ...params.colors };
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const strap = quantity<Dimension>("strap");
  const handleLength = quantity<Dimension>("handleLength");
  const handleDiameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, diameter);
  /** The level of the tube and of both handles, on the floor by the thicker. */
  const level = {
    operator: "max",
    left: radius,
    right: scaled(0.5, handleDiameter),
  } as const;
  const reach = sum(scaled(0.5, length), strap);
  const halves = [
    {
      name: "left",
      side: 1,
      grip: "leftGrip",
      stretch: "leftStretch",
      swing: "leftSwing",
      aim: "leftAim",
      twist: "leftTwist",
    },
    {
      name: "right",
      side: -1,
      grip: "rightGrip",
      stretch: "rightStretch",
      swing: "rightSwing",
      aim: "rightAim",
      twist: "rightTwist",
    },
  ] as const;

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "resistanceBand",
    name: "resistance tube with handles",
    draw: {
      family: "resistanceBand",
      units: RESISTANCE_BAND_UNITS,
      seed,
      fixed: {
        length: params.length, stretch: params.stretch, mass: params.mass, pull: params.pull,
        diameter: params.diameter, strap: params.strap,
        handleLength: params.handleLength, handleDiameter: params.handleDiameter,
        strapDiameter: params.strapDiameter,
      },
      limits: {
        ...authoredLimits<Dimension>(RESISTANCE_BAND_UNITS, {
          length: "The tube has two ends.",
          stretch: "The tube gives.",
          mass: "The tube and its handles are weighed.",
          diameter: "The tube has a wall.",
          strap: "A handle hangs clear of the tube.",
          handleLength: "A hand closes on the handle.",
          handleDiameter: "A hand closes round the handle.",
          strapDiameter: "The handle hangs on two straps.",
        }),
        pull: {
          minimum: 0, maximum: null, unit: "N",
          source: "The tube draws back while it is longer than at rest.",
        },
      },
      laws: { strapDiameter: scaled(0.5, handleDiameter) },
    },
    parts: halves.map(({ name, side }): Node<IAutoMovieModelElement> => ({
      id: `handle-${name}`,
      color: colors.handles,
      shape: {
        type: "strut",
        radius: scaled(0.5, handleDiameter),
        from: { part: null, offset: { x: scaled(side, reach), y: level, z: scaled(-0.5, handleLength) } },
        to: { part: null, offset: { x: scaled(side, reach), y: level, z: scaled(0.5, handleLength) } },
      },
    })),
    joints: halves.flatMap((
      { name, side, stretch, swing, aim, twist },
    ): Node<IAutoMovieModelJoint<Affordance>>[] => [
      ...declareSwivel<Affordance>({ swing, aim, twist }, { x: 0, y: 0, z: side }, { x: side, y: 0, z: 0 }, null).map(
        ({ facing, ...hinge }): Node<IAutoMovieModelJoint<Affordance>> => ({
          ...hinge, kind: "hinge", at: { part: null, offset: { y: level }, facing }, carries: [],
        }),
      ),
      {
        id: stretch,
        kind: "slider",
        at: {
          part: null,
          offset: { x: scaled(side, reach), y: level },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: side, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("stretch"),
        carries: [`handle-${name}`],
        rides: twist,
      },
    ]),
    ...(params.pull !== undefined && {
      // At twice the band's length each half is drawn out by its own.
      rig: {
        coordinates: halves.map(({ stretch }) => ({
          coordinate: { of: stretch },
          stiffness: {
            operator: "/",
            left: quantity<Dimension>("pull"),
            right: scaled(0.5, length),
          } as const,
        })),
      },
    }),
    // A half draws out as a cord that keeps its thickness.
    lines: halves.flatMap(({ name, side }): Node<IAutoMovieModelLine>[] => [
      {
        id: `tube-${name}`,
        color: colors.band,
        radius,
        from: { part: null, offset: { y: level } },
        to: { part: `handle-${name}`, axes: "model", offset: { x: scaled(-side, strap) } },
      },
      ...(["min", "max"] as const).map((end): Node<IAutoMovieModelLine> => ({
        id: `strap-${name}-${end}`,
        color: colors.handles,
        radius: scaled(0.5, quantity<Dimension>("strapDiameter")),
        from: { part: `handle-${name}`, axes: "model", offset: { x: scaled(-side, strap) } },
        to: { part: `handle-${name}`, align: { y: end } },
      })),
    ]),
    sites: touching([
      {
        id: "tread",
        at: { part: null, offset: { y: sum(level, radius) } },
        width: scaled(0.5, length),
        depth: diameter,
      },
      ...halves.map((
        { name, side, grip },
      ): Node<IAutoMovieModelSite<Affordance>> => ({
        id: grip,
        symmetry: "round",
        at: {
          part: `handle-${name}`, axes: "model",
          facing: { out: { x: side, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      })),
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "rubber" },
  };
}
type Affordance = AutoMovieArchetypeResistanceBand.Affordance;
type Dimension = AutoMovieArchetypeResistanceBand.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
