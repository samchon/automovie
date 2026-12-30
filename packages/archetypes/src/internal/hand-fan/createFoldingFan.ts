import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../models/props/equipment/AutoMovieArchetypeHandFan";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { HAND_FAN_BUILDS } from "./HAND_FAN_BUILDS";
import { HAND_FAN_COLORS } from "./HAND_FAN_COLORS";
import { HAND_FAN_LIMITS } from "./HAND_FAN_LIMITS";
import { HAND_FAN_UNITS } from "./HAND_FAN_UNITS";

/**
 * A brisé fan: rigid blades stacked on a rivet, each turning about its foot and
 * wide enough at its tip to cover part of its neighbour when the fan is open.
 */
export function createFoldingFan(
  params: AutoMovieArchetypeHandFan.IFoldingParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { ribs, ...fixed } = params;
  const { rivet, shoulder, corner } = {
    ...HAND_FAN_BUILDS.folding,
    ...params.build,
  };
  const painted = { ...HAND_FAN_COLORS, ...params.colors };
  const radius = quantity("radius");
  const stickLength = quantity("stickLength");
  const thickness = quantity("thickness");
  const foot = scaled(0.5, quantity("ribWidth"));
  const tip = scaled(0.5, quantity("leafWidth"));
  const count = {
    name: "ribs", value: ribs, least: 2, most: MOST_COPIES,
    reason: "A folding fan opens between two guard ribs.",
  };
  const intervals = difference<never>(ribs, 1);
  const middle = { dimension: "{blade.middle}" } as const;
  const guard = "rib{blade.last}";
  const blade = (id: string, color: string): Node<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "extrusion",
      outer: [
        {
          center: { x: 0, y: 0 },
          radii: { x: foot, y: foot },
          from: 180,
          to: 360,
        },
        { x: foot, y: stickLength },
        { x: tip, y: scaled(shoulder, radius) },
        {
          center: { x: 0, y: scaled(shoulder, radius) },
          radii: { x: tip, y: scaled(difference<never>(1, shoulder), radius) },
          from: corner,
          to: difference<never>(180, corner),
        },
        { x: scaled(-1, tip), y: scaled(shoulder, radius) },
        { x: scaled(-1, foot), y: stickLength },
      ],
      depth: thickness,
    },
    color,
    surface: "wood",
  });
  /** The hinge of a blade about the rivet. */
  const turning = (part: string) => ({
    kind: "hinge",
    at: {
      part,
      axes: "model",
      facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
    },
    carries: [part],
    rides: null,
  } as const);
  const pin = (base: string | null, count: number): Node<IAutoMovieModelElement> => ({
    id: "rivet",
    shape: {
      type: "strut",
      radius: scaled(rivet, foot),
      from: { part: base, offset: { z: scaled(-1, thickness) } },
      to: { part: base, offset: { z: scaled(count, thickness) } },
    },
    color: painted.rivet,
    surface: "steel",
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "handFan",
    name: "folding fan",
    draw: {
      family: "handFan",
      units: HAND_FAN_UNITS,
      seed,
      fixed: { ribs, ...fixed },
      choices: { kind: { value: "folding", options: HAND_FAN_LIMITS } },
      laws: { stickLength: scaled(0.4, radius) },
      limits: {
        ...authoredLimits<Dimension>(HAND_FAN_UNITS, {
          stickLength: "A blade widens from a stick.",
        }),
        ribs: countLimit<Dimension>(count.least, count.reason, count.most),
      },
      constraints: [
        {
          terms: { radius: shoulder, stickLength: -1 },
          minimum: 0,
          reason: "A blade widens before its shoulder.",
        },
      ],
    },
    parts: [],
    stands: true,
    groups: [{
      index: "blade",
      count,
      empty: { parts: [pin(null, 0)] },
      atFirst: {
        parts: [pin("rib0", ribs), blade("rib0", painted.guard), blade(guard, painted.guard)],
        connections: [
          placeAt("rib0", {}),
          placeAt(guard, { z: scaled(intervals, thickness) }),
        ],
        joints: [{ id: "spread", ...turning(guard), travel: quantity("openAngle") }],
        groups: [{
          index: "inner",
          count,
          extra: -2,
          atFirst: {
            parts: [blade("rib", painted.blade)],
            repeats: [
              {
                parts: ["rib"],
                at: { part: null, offset: { z: thickness } },
                course: { type: "line", along: "z", align: "min" },
                count: difference<never>(ribs, 2),
                spacing: thickness,
                first: 1,
                separator: "",
                joints: [{ id: "rib", ...turning("rib") }],
                couplings: [
                  {
                    type: "formula",
                    id: "opening",
                    leader: { of: "spread" },
                    follower: { of: "rib" },
                    value: {
                      type: "*",
                      left: "leader",
                      right: { type: "/", left: { type: "+", left: "copy", right: 1 }, right: intervals },
                    },
                  },
                ],
              },
            ],
          },
        }],
        sites: touching([
          {
            // The free side of the first guard, which the others open away from.
            id: "grip",
            symmetry: "none",
            at: {
              part: "rib0",
              offset: {
                x: foot,
                y: scaled(0.5, stickLength),
                z: scaled(scaled<never>(0.5, intervals), thickness),
              },
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
            },
            aperture: scaled(ribs, thickness),
            length: stickLength,
          },
          {
            id: "tip",
            symmetry: "half",
            at: {
              part: guard,
              align: { y: "max" },
              axes: "model",
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
            },
            aperture: thickness,
            length: foot,
          },
          {
            id: "face",
            at: {
              part: "rib{blade.middle}",
              offset: {
                y: scaled(0.5, sum(stickLength, radius)),
                z: scaled<Scoped>(sum<Scoped>(difference<Scoped>(intervals, middle), 0.5), thickness),
              },
              axes: "model",
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
            },
            width: radius,
            depth: difference(radius, stickLength),
          },
        ]),
      },
    }],
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
type Scoped = Dimension | IAutoMovieCountedGroup.Index;
type Dimension = AutoMovieArchetypeHandFan.Dimension;
type Affordance = AutoMovieArchetypeHandFan.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
